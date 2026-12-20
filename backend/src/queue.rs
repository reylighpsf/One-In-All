use std::{collections::HashMap, path::PathBuf, sync::Arc, time::Duration};
use tokio::sync::RwLock;
use uuid::Uuid;

use crate::models::{JobKind, JobRecord, JobStatus};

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
                file_path: req.artifact_path,
                file_name: req.output_file_name,
                mime: req.output_mime,
            },
        );

        let queue_ref = Arc::clone(self);
        tokio::spawn(async move {
            tokio::time::sleep(Duration::from_millis(80)).await;
            if let Some(j) = queue_ref.jobs.write().await.get_mut(&id) {
                j.status = JobStatus::Processing;
                j.progress = 65;
            }
            tokio::time::sleep(Duration::from_millis(100)).await;
            if let Some(j) = queue_ref.jobs.write().await.get_mut(&id) {
                j.status = JobStatus::Completed;
                j.progress = 100;
                j.download_url = Some(format!("/api/jobs/{id}/download"));
            }
        });

        job
    }

    pub async fn get_job(&self, id: &str) -> Option<JobRecord> {
        self.jobs.read().await.get(id).cloned()
    }

    pub async fn get_artifact(&self, id: &str) -> Option<StoredArtifactRef> {
        self.artifacts.read().await.get(id).cloned()
    }
}
