pub mod config;
pub mod db;
pub mod models;
pub mod processors;
pub mod queue;
pub mod rate_limit;
pub mod routes;
pub mod storage;
pub mod validators;

use std::sync::Arc;
use axum::{
    extract::DefaultBodyLimit,
    routing::{get, post},
    Router,
};
use tower_http::cors::{Any, CorsLayer};

use crate::{
    config::BackendConfig,
    db::SupabaseDb,
    queue::JobQueue,
    rate_limit::IpRateLimiter,
    routes::AppState,
    storage::TempStorage,
};

pub fn build_router(config: BackendConfig) -> Router {
    build_router_with_db(config, None, "memory-fallback".to_string())
}

pub fn build_router_with_db(
    config: BackendConfig,
    db: Option<SupabaseDb>,
    db_mode: String,
) -> Router {
    let body_limit = ((config.max_file_bytes as f64) * 1.5) as usize;
    let state = AppState {
        limiter: Arc::new(IpRateLimiter::new(
            config.rate_limit_max_requests,
            config.rate_limit_window_secs,
        )),
        queue: Arc::new(JobQueue::with_db(db.clone())),
        storage: TempStorage::new(config.temp_storage_dir.clone(), config.retention_minutes),
        db,
        db_mode,
        config,
    };

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    Router::new()
        .route("/api/health", get(routes::health))
        .route("/api/tools", get(routes::list_tools))
        .route("/api/media/inspect", post(routes::inspect_media))
        .route("/api/media/jobs", post(routes::create_media_job))
        .route("/api/documents/jobs", post(routes::create_document_job))
        .route("/api/jobs/{id}", get(routes::get_job_status))
        .route("/api/jobs/{id}/download", get(routes::download_job_artifact))
        .layer(DefaultBodyLimit::max(body_limit))
        .layer(cors)
        .with_state(state)
}
