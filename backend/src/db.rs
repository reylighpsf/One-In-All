use std::{path::Path, str::FromStr, time::Duration};
use sqlx::{
    postgres::{PgConnectOptions, PgPoolOptions},
    PgPool, Row,
};
use uuid::Uuid;

use crate::{
    config::BackendConfig,
    models::{ExecutionEnv, JobKind, JobRecord, JobStatus, ToolCategory, ToolDefinition},
};

static MIGRATOR: sqlx::migrate::Migrator = sqlx::migrate!("../supabase/migrations");

#[derive(Debug, Clone)]
pub struct SupabaseDb {
    pool: PgPool,
}

#[derive(Debug, Clone)]
pub struct DatabaseConnectionSummary {
    pub db: Option<SupabaseDb>,
    pub mode: String,
    pub connected: bool,
    pub detail: Option<String>,
}

impl SupabaseDb {
    pub async fn connect_from_config(config: &BackendConfig) -> DatabaseConnectionSummary {
        let Some(database_url) = config.database_url.as_deref() else {
            return DatabaseConnectionSummary {
                db: None,
                mode: "memory-fallback".to_string(),
                connected: false,
                detail: Some("DATABASE_URL belum diatur; backend berjalan dengan penyimpanan memori.".to_string()),
            };
        };

        let mut options = match PgConnectOptions::from_str(database_url) {
            Ok(opts) => opts,
            Err(err) => {
                eprintln!("[supabase] Format DATABASE_URL tidak valid: {err}");
                return DatabaseConnectionSummary {
                    db: None,
                    mode: "memory-fallback".to_string(),
                    connected: false,
                    detail: Some(format!("Format DATABASE_URL tidak valid: {err}")),
                };
            }
        };

        // Supabase transaction pooler (port 6543) requires disabling prepared statement cache.
        if database_url.contains(":6543") {
            options = options.statement_cache_capacity(0);
        }

        let pool = match PgPoolOptions::new()
            .max_connections(5)
            .acquire_timeout(Duration::from_secs(5))
            .connect_with(options)
            .await
        {
            Ok(p) => p,
            Err(err) => {
                eprintln!("[supabase] Gagal terhubung ke Supabase Postgres: {err}");
                return DatabaseConnectionSummary {
                    db: None,
                    mode: "memory-fallback".to_string(),
                    connected: false,
                    detail: Some(format!("Gagal terhubung ke Supabase Postgres: {err}")),
                };
            }
        };

        if config.supabase_run_migrations {
            if let Err(err) = MIGRATOR.run(&pool).await {
                eprintln!("[supabase] Gagal menjalankan migrasi schema: {err}");
                return DatabaseConnectionSummary {
                    db: Some(Self { pool }),
                    mode: "supabase-postgres".to_string(),
                    connected: true,
                    detail: Some(format!("Terhubung, tetapi migrasi gagal: {err}")),
                };
            }
        }

        DatabaseConnectionSummary {
            db: Some(Self { pool }),
            mode: "supabase-postgres".to_string(),
            connected: true,
            detail: None,
        }
    }

    pub async fn ping(&self) -> bool {
        sqlx::query_scalar::<_, i32>("SELECT 1")
            .fetch_one(&self.pool)
            .await
            .is_ok()
    }

    pub async fn list_tools(&self) -> Result<Vec<ToolDefinition>, sqlx::Error> {
        let rows = sqlx::query(
            r#"
            SELECT id, initial, title, subtitle, description, category, execution, formats
            FROM public.tools
            ORDER BY sort_order ASC
            "#,
        )
        .fetch_all(&self.pool)
        .await?;

        let mut tools = Vec::with_capacity(rows.len());
        for row in rows {
            let category_raw: String = row.try_get("category")?;
            let execution_raw: String = row.try_get("execution")?;
            let formats_json: sqlx::types::Json<Vec<String>> = row.try_get("formats")?;

            let Some(category) = ToolCategory::parse_str(&category_raw) else {
                continue;
            };
            let Some(execution) = ExecutionEnv::parse_str(&execution_raw) else {
                continue;
            };

            tools.push(ToolDefinition {
                id: row.try_get("id")?,
                initial: row.try_get("initial")?,
                title: row.try_get("title")?,
                subtitle: row.try_get("subtitle")?,
                description: row.try_get("description")?,
                category,
                execution,
                formats: formats_json.0,
            });
        }

        Ok(tools)
    }

    pub async fn insert_job(&self, job: &JobRecord, artifact_path: &Path) -> Result<(), sqlx::Error> {
        let Ok(uuid) = Uuid::parse_str(&job.id) else {
            return Ok(());
        };
        let retention_mins = job.expires_in_minutes.unwrap_or(20) as i32;
        let artifact_str = artifact_path.to_string_lossy().to_string();

        sqlx::query(
            r#"
            INSERT INTO public.jobs (
                id, kind, tool_id, status, progress, input_label,
                output_file_name, output_mime, download_url, artifact_path,
                expires_in_minutes, expires_at, error_message
            )
            VALUES (
                $1, $2, $3, $4, $5, $6,
                $7, $8, $9, $10,
                $11, NOW() + ($11 * INTERVAL '1 minute'), $12
            )
            "#,
        )
        .bind(uuid)
        .bind(job.kind.as_str())
        .bind(&job.tool_id)
        .bind(job.status.as_str())
        .bind(i16::from(job.progress))
        .bind(&job.input_label)
        .bind(&job.output_file_name)
        .bind(&job.output_mime)
        .bind(&job.download_url)
        .bind(artifact_str)
        .bind(retention_mins)
        .bind(&job.error_message)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    pub async fn update_job_progress(
        &self,
        id: &str,
        status: &JobStatus,
        progress: u8,
        download_url: Option<&str>,
        error_message: Option<&str>,
    ) -> Result<(), sqlx::Error> {
        let Ok(uuid) = Uuid::parse_str(id) else {
            return Ok(());
        };

        sqlx::query(
            r#"
            UPDATE public.jobs
            SET status = $2,
                progress = $3,
                download_url = COALESCE($4, download_url),
                error_message = COALESCE($5, error_message)
            WHERE id = $1
            "#,
        )
        .bind(uuid)
        .bind(status.as_str())
        .bind(i16::from(progress))
        .bind(download_url)
        .bind(error_message)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    pub async fn get_job(&self, id: &str) -> Result<Option<(JobRecord, Option<String>)>, sqlx::Error> {
        let Ok(uuid) = Uuid::parse_str(id) else {
            return Ok(None);
        };

        let row = sqlx::query(
            r#"
            SELECT id, kind, tool_id, status, progress, input_label,
                   output_file_name, output_mime, download_url, artifact_path,
                   expires_in_minutes, error_message
            FROM public.jobs
            WHERE id = $1
            "#,
        )
        .bind(uuid)
        .fetch_optional(&self.pool)
        .await?;

        let Some(row) = row else {
            return Ok(None);
        };

        let kind_raw: String = row.try_get("kind")?;
        let status_raw: String = row.try_get("status")?;
        let progress_raw: i16 = row.try_get("progress")?;
        let expires_raw: Option<i32> = row.try_get("expires_in_minutes")?;

        let Some(kind) = JobKind::parse_str(&kind_raw) else {
            return Ok(None);
        };
        let Some(status) = JobStatus::parse_str(&status_raw) else {
            return Ok(None);
        };

        let job = JobRecord {
            id: row.try_get::<Uuid, _>("id")?.to_string(),
            kind,
            tool_id: row.try_get("tool_id")?,
            status,
            progress: progress_raw.clamp(0, 100) as u8,
            input_label: row.try_get("input_label")?,
            output_file_name: row.try_get("output_file_name")?,
            output_mime: row.try_get("output_mime")?,
            download_url: row.try_get("download_url")?,
            expires_in_minutes: expires_raw.map(|v| v.max(0) as u64),
            error_message: row.try_get("error_message")?,
        };
        let artifact_path: Option<String> = row.try_get("artifact_path")?;

        Ok(Some((job, artifact_path)))
    }

    pub async fn purge_expired_jobs(&self) -> Result<u64, sqlx::Error> {
        let deleted: i64 = sqlx::query_scalar("SELECT public.purge_expired_jobs()")
            .fetch_one(&self.pool)
            .await?;
        Ok(deleted.max(0) as u64)
    }
}
