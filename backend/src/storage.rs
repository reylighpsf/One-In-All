use std::{
    path::{Path, PathBuf},
    time::{Duration, SystemTime},
};
use tokio::fs;

#[derive(Clone)]
pub struct TempStorage {
    base_dir: PathBuf,
    retention_minutes: u64,
}

impl TempStorage {
    pub fn new(base_dir: PathBuf, retention_minutes: u64) -> Self {
        Self {
            base_dir,
            retention_minutes,
        }
    }

    pub fn base_dir(&self) -> &Path {
        &self.base_dir
    }

    pub fn retention_minutes(&self) -> u64 {
        self.retention_minutes
    }

    pub async fn save_artifact(
        &self,
        job_folder: &str,
        file_name: &str,
        bytes: &[u8],
    ) -> std::io::Result<PathBuf> {
        let safe_name: String = Path::new(file_name)
            .file_name()
            .and_then(|s| s.to_str())
            .unwrap_or("output.bin")
            .chars()
            .map(|c| {
                if c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-') {
                    c
                } else {
                    '_'
                }
            })
            .collect();

        let dir = self.base_dir.join(job_folder);
        fs::create_dir_all(&dir).await?;
        let target = dir.join(safe_name);
        fs::write(&target, bytes).await?;
        Ok(target)
    }

    pub async fn read_artifact(&self, path: &Path) -> std::io::Result<Vec<u8>> {
        fs::read(path).await
    }
}

/// Remove temporary job directories older than retention_minutes.
pub async fn purge_expired_artifacts(
    base_dir: &Path,
    retention_minutes: u64,
    now: SystemTime,
) -> usize {
    let Ok(mut entries) = fs::read_dir(base_dir).await else {
        return 0;
    };

    let max_age = Duration::from_secs(retention_minutes * 60);
    let mut removed = 0;

    while let Ok(Some(entry)) = entries.next_entry().await {
        let Ok(meta) = entry.metadata().await else {
            continue;
        };
        if !meta.is_dir() {
            continue;
        }
        let Ok(modified) = meta.modified() else {
            continue;
        };
        let Ok(age) = now.duration_since(modified) else {
            continue;
        };
        if age >= max_age && fs::remove_dir_all(entry.path()).await.is_ok() {
            removed += 1;
        }
    }

    removed
}

use crate::db::SupabaseDb;

pub fn spawn_cleanup_loop(base_dir: PathBuf, retention_minutes: u64, db: Option<SupabaseDb>) {
    tokio::spawn(async move {
        let mut ticker = tokio::time::interval(Duration::from_secs(60));
        loop {
            ticker.tick().await;
            let _ = purge_expired_artifacts(&base_dir, retention_minutes, SystemTime::now()).await;
            if let Some(ref db_conn) = db {
                let _ = db_conn.purge_expired_jobs().await;
            }
        }
    });
}
