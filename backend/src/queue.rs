use std::{collections::HashMap, path::PathBuf, sync::Arc, time::Duration};
use tokio::sync::RwLock;
use uuid::Uuid;

use crate::{
    db::SupabaseDb,
    models::{JobKind, JobRecord, JobStatus},
};

#[derive(Clone)]
pub struct StoredArtifactRef {
    pub file_path: PathBuf,
    pub file_name: String,
    pub mime: String,
}

#[derive(Default)]
pub struct JobQueue {
    jobs: RwLock<HashMap<String, JobRecord>>,
    artifacts: RwLock<HashMap<String, StoredArtifactRef>>,
    db: Option<SupabaseDb>,
}

pub struct EnqueueRequest {
    pub kind: JobKind,
    pub tool_id: String,
    pub input_label: String,
    pub output_file_name: String,
    pub output_mime: String,
    pub artifact_path: PathBuf,
    pub expires_in_minutes: u64,
}

impl JobQueue {
    pub fn with_db(db: Option<SupabaseDb>) -> Self {
        Self {
            jobs: RwLock::new(HashMap::new()),
            artifacts: RwLock::new(HashMap::new()),
            db,
        }
    }

    pub async fn enqueue(self: &Arc<Self>, req: EnqueueRequest) -> JobRecord {
        let id = Uuid::new_v4().to_string();
        let job = JobRecord {
            id: id.clone(),
            kind: req.kind,
            tool_id: req.tool_id,
            status: JobStatus::Queued,
            progress: 15,
            input_label: req.input_label,
            output_file_name: Some(req.output_file_name.clone()),
            output_mime: Some(req.output_mime.clone()),
            download_url: None,
            expires_in_minutes: Some(req.expires_in_minutes),
            error_message: None,
        };

        self.jobs.write().await.insert(id.clone(), job.clone());
        self.artifacts.write().await.insert(
            id.clone(),
            StoredArtifactRef {
                file_path: req.artifact_path.clone(),
                file_name: req.output_file_name,
                mime: req.output_mime,
            },
        );

        if let Some(db) = &self.db {
            if let Err(err) = db.insert_job(&job, &req.artifact_path).await {
                eprintln!("[supabase] Gagal menyimpan job {id}: {err}");
            }
        }

        let queue_ref = Arc::clone(self);
        tokio::spawn(async move {
            tokio::time::sleep(Duration::from_millis(80)).await;
            if let Some(j) = queue_ref.jobs.write().await.get_mut(&id) {
                j.status = JobStatus::Processing;
                j.progress = 65;
            }
            if let Some(db) = &queue_ref.db {
                let _ = db
                    .update_job_progress(&id, &JobStatus::Processing, 65, None, None)
                    .await;
            }

            tokio::time::sleep(Duration::from_millis(100)).await;
            let download_url = format!("/api/jobs/{id}/download");
            if let Some(j) = queue_ref.jobs.write().await.get_mut(&id) {
                j.status = JobStatus::Completed;
                j.progress = 100;
                j.download_url = Some(download_url.clone());
            }
            if let Some(db) = &queue_ref.db {
                let _ = db
                    .update_job_progress(&id, &JobStatus::Completed, 100, Some(&download_url), None)
                    .await;
            }
        });

        job
    }

    pub async fn get_job(&self, id: &str) -> Option<JobRecord> {
        if let Some(job) = self.jobs.read().await.get(id).cloned() {
            return Some(job);
        }

        if let Some(db) = &self.db {
            if let Ok(Some((job, _))) = db.get_job(id).await {
                return Some(job);
            }
        }

        None
    }

    pub async fn get_artifact(&self, id: &str) -> Option<StoredArtifactRef> {
        if let Some(artifact) = self.artifacts.read().await.get(id).cloned() {
            return Some(artifact);
        }

        if let Some(db) = &self.db {
            if let Ok(Some((job, Some(path_str)))) = db.get_job(id).await {
                return Some(StoredArtifactRef {
                    file_path: PathBuf::from(path_str),
                    file_name: job.output_file_name.unwrap_or_else(|| "output.bin".to_string()),
                    mime: job
                        .output_mime
                        .unwrap_or_else(|| "application/octet-stream".to_string()),
                });
            }
        }

        None
    }
}
