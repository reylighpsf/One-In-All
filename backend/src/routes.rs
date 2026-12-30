use std::{convert::Infallible, net::SocketAddr, sync::Arc};
use axum::{
    extract::{ConnectInfo, FromRequestParts, Path, State},
    http::{header, request::Parts, StatusCode},
    response::{IntoResponse, Response},
    Json,
};
use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::{
    config::BackendConfig,
    db::SupabaseDb,
    models::{tool_catalog, JobKind, JobRecord, ToolDefinition},
    queue::{EnqueueRequest, JobQueue},
    rate_limit::IpRateLimiter,
    storage::TempStorage,
    validators::{validate_document_bytes, validate_instagram_url},
};

#[derive(Clone)]
pub struct AppState {
    pub config: BackendConfig,
    pub db: Option<SupabaseDb>,
    pub db_mode: String,
    pub limiter: Arc<IpRateLimiter>,
    pub queue: Arc<JobQueue>,
    pub storage: TempStorage,
}

#[derive(Serialize)]
struct ErrorBody {
    error: &'static str,
    message: String,
}

fn error_response(status: StatusCode, code: &'static str, message: impl Into<String>) -> Response {
    (
        status,
        Json(ErrorBody {
            error: code,
            message: message.into(),
        }),
    )
        .into_response()
}

pub struct ClientIp(pub String);

impl<S> FromRequestParts<S> for ClientIp
where
    S: Send + Sync,
{
    type Rejection = Infallible;

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        if let Some(xff) = parts
            .headers
            .get("x-forwarded-for")
            .and_then(|v| v.to_str().ok())
        {
            if let Some(first) = xff.split(',').next().map(str::trim).filter(|s| !s.is_empty()) {
                return Ok(Self(first.to_string()));
            }
        }
        if let Some(ci) = parts.extensions.get::<ConnectInfo<SocketAddr>>() {
            return Ok(Self(ci.0.ip().to_string()));
        }
        Ok(Self("local".to_string()))
    }
}

fn check_rate_limit(state: &AppState, client_ip: &ClientIp) -> Option<Response> {
    if !state.limiter.allow(&client_ip.0) {
        return Some(error_response(
            StatusCode::TOO_MANY_REQUESTS,
            "RATE_LIMITED",
            "Terlalu banyak permintaan. Coba beberapa saat lagi.",
        ));
    }
    None
}

pub async fn health(State(state): State<AppState>) -> impl IntoResponse {
    let db_connected = match &state.db {
        Some(db) => db.ping().await,
        None => false,
    };

    Json(serde_json::json!({
        "status": "ok",
        "service": "one-in-all-backend-rust",
        "database": {
            "provider": "supabase",
            "mode": state.db_mode,
            "connected": db_connected,
        }
    }))
}

#[derive(Serialize)]
pub struct ToolsResponse {
    pub tools: Vec<ToolDefinition>,
}

pub async fn list_tools(State(state): State<AppState>) -> impl IntoResponse {
    let tools = match &state.db {
        Some(db) => match db.list_tools().await {
            Ok(list) if !list.is_empty() => list,
            _ => tool_catalog(),
        },
        None => tool_catalog(),
    };

    Json(ToolsResponse { tools })
}

#[derive(Deserialize)]
pub struct MediaInspectPayload {
    pub url: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct MediaFormatOption {
    id: &'static str,
    label: &'static str,
}

pub async fn inspect_media(
    State(state): State<AppState>,
    client_ip: ClientIp,
    Json(payload): Json<MediaInspectPayload>,
) -> Response {
    if let Some(resp) = check_rate_limit(&state, &client_ip) {
        return resp;
    }

    let raw_url = payload.url.unwrap_or_default();
    match validate_instagram_url(&raw_url) {
        Ok(normalized) => Json(serde_json::json!({
            "platform": "instagram",
            "normalizedUrl": normalized,
            "formats": [
                MediaFormatOption { id: "mp4", label: "Video MP4 (Kualitas Asli)" },
                MediaFormatOption { id: "mp3", label: "Audio MP3 Saja" },
            ],
            "notice": "Hanya mendukung konten akun publik. Hak cipta tetap milik kreator asli."
        }))
        .into_response(),
        Err(err) => error_response(StatusCode::BAD_REQUEST, err.code, err.message),
    }
}

#[derive(Deserialize)]
pub struct MediaJobPayload {
    pub url: Option<String>,
    pub format: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct JobEnvelope {
    job: JobRecord,
}

pub async fn create_media_job(
    State(state): State<AppState>,
    client_ip: ClientIp,
    Json(payload): Json<MediaJobPayload>,
) -> Response {
    if let Some(resp) = check_rate_limit(&state, &client_ip) {
        return resp;
    }

    let raw_url = payload.url.unwrap_or_default();
    let normalized = match validate_instagram_url(&raw_url) {
        Ok(u) => u,
        Err(err) => return error_response(StatusCode::BAD_REQUEST, err.code, err.message),
    };

    let format = if payload.format.as_deref() == Some("mp3") {
        "mp3"
    } else {
        "mp4"
    };
    let out_name = format!("ig-media-{}.{format}", Uuid::new_v4().simple());
    let out_mime = if format == "mp3" {
        "audio/mpeg"
    } else {
        "video/mp4"
    };
    let placeholder = format!(
        "Placeholder {} stream metadata for {normalized}\n",
        format.to_ascii_uppercase()
    );

    let folder = format!("media-{}", Uuid::new_v4().simple());
    let saved_path = match state
        .storage
        .save_artifact(&folder, &out_name, placeholder.as_bytes())
        .await
    {
        Ok(p) => p,
        Err(_) => {
            return error_response(
                StatusCode::INTERNAL_SERVER_ERROR,
                "STORAGE_ERROR",
                "Gagal menyimpan berkas sementara.",
            )
        }
    };

    let job = state
        .queue
        .enqueue(EnqueueRequest {
            kind: JobKind::Media,
            tool_id: "ig-downloader".to_string(),
            input_label: normalized,
            output_file_name: out_name,
            output_mime: out_mime.to_string(),
            artifact_path: saved_path,
            expires_in_minutes: state.storage.retention_minutes(),
        })
        .await;

    (StatusCode::ACCEPTED, Json(JobEnvelope { job })).into_response()
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DocumentJobPayload {
    pub tool_id: Option<String>,
    pub file_name: Option<String>,
    pub content_base64: Option<String>,
}

pub async fn create_document_job(
    State(state): State<AppState>,
    client_ip: ClientIp,
    Json(payload): Json<DocumentJobPayload>,
) -> Response {
    if let Some(resp) = check_rate_limit(&state, &client_ip) {
        return resp;
    }

    let tool_id = payload.tool_id.unwrap_or_else(|| "pdf-to-word".to_string());
    let (ext, mime) = match tool_id.as_str() {
        "pdf-to-word" => (
            "docx",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ),
        "word-to-pdf" | "pdf-compress" => ("pdf", "application/pdf"),
        _ => {
            return error_response(
                StatusCode::BAD_REQUEST,
                "UNSUPPORTED_TOOL",
                format!("Alat {tool_id} tidak dikenali."),
            )
        }
    };

    let file_name = payload.file_name.unwrap_or_default();
    let content_b64 = payload.content_base64.unwrap_or_default();
    let bytes = match BASE64.decode(content_b64.as_bytes()) {
        Ok(b) => b,
        Err(_) => {
            return error_response(
                StatusCode::BAD_REQUEST,
                "UNSUPPORTED_FORMAT",
                "Konten berkas tidak dapat dibaca.",
            )
        }
    };

    if let Err(err) = validate_document_bytes(&file_name, &bytes, state.config.max_file_bytes) {
        return error_response(StatusCode::BAD_REQUEST, err.code, err.message);
    }

    let base_name = file_name
        .rsplit_once('.')
        .map(|(stem, _)| stem)
        .unwrap_or(&file_name);
    let out_name = if tool_id == "pdf-compress" {
        format!("{base_name}-terkompres.{ext}")
    } else {
        format!("{base_name}.{ext}")
    };

    let folder = format!("doc-{}", Uuid::new_v4().simple());
    let saved_path = match state.storage.save_artifact(&folder, &out_name, &bytes).await {
        Ok(p) => p,
        Err(_) => {
            return error_response(
                StatusCode::INTERNAL_SERVER_ERROR,
                "STORAGE_ERROR",
                "Gagal menyimpan berkas sementara.",
            )
        }
    };

    let job = state
        .queue
        .enqueue(EnqueueRequest {
            kind: JobKind::Document,
            tool_id,
            input_label: file_name,
            output_file_name: out_name,
            output_mime: mime.to_string(),
            artifact_path: saved_path,
            expires_in_minutes: state.storage.retention_minutes(),
        })
        .await;

    (StatusCode::ACCEPTED, Json(JobEnvelope { job })).into_response()
}

pub async fn get_job_status(State(state): State<AppState>, Path(id): Path<String>) -> Response {
    match state.queue.get_job(&id).await {
        Some(job) => Json(JobEnvelope { job }).into_response(),
        None => error_response(
            StatusCode::NOT_FOUND,
            "JOB_NOT_FOUND",
            "Antrean tugas tidak ditemukan.",
        ),
    }
}

pub async fn download_job_artifact(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Response {
    let Some(artifact) = state.queue.get_artifact(&id).await else {
        return error_response(
            StatusCode::NOT_FOUND,
            "ARTIFACT_NOT_FOUND",
            "Berkas hasil tidak ditemukan atau sudah kedaluwarsa.",
        );
    };

    match state.storage.read_artifact(&artifact.file_path).await {
        Ok(bytes) => {
            let disposition = format!("attachment; filename=\"{}\"", artifact.file_name);
            (
                StatusCode::OK,
                [
                    (header::CONTENT_TYPE, artifact.mime),
                    (header::CONTENT_DISPOSITION, disposition),
                ],
                bytes,
            )
                .into_response()
        }
        Err(_) => error_response(
            StatusCode::GONE,
            "ARTIFACT_EXPIRED",
            "Berkas sementara sudah dihapus otomatis.",
        ),
    }
}
