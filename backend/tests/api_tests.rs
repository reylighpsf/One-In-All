use std::time::{Duration, SystemTime};
use axum::{
    body::Body,
    http::{Request, StatusCode},
};
use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use http_body_util::BodyExt;
use one_in_all_backend::{
    build_router,
    config::BackendConfig,
    storage::purge_expired_artifacts,
};
use tower::ServiceExt;

#[tokio::test]
async fn api_health_media_inspect_and_document_jobs() {
    let tmp_dir = std::env::temp_dir().join(format!("oneinall-rust-test-{}", uuid::Uuid::new_v4()));
    let mut cfg = BackendConfig::from_env();
    cfg.temp_storage_dir = tmp_dir.clone();
    cfg.database_url = None;
    let app = build_router(cfg);

    // 1. Health endpoint
    let resp = app
        .clone()
        .oneshot(Request::builder().uri("/api/health").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(resp.status(), StatusCode::OK);
    let health_bytes = resp.into_body().collect().await.unwrap().to_bytes();
    let health_json: serde_json::Value = serde_json::from_slice(&health_bytes).unwrap();
    assert_eq!(health_json["database"]["provider"].as_str().unwrap(), "supabase");
    assert_eq!(health_json["database"]["mode"].as_str().unwrap(), "memory-fallback");

    // 2. Media inspect valid & private
    let ok_media = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/media/inspect")
                .header("content-type", "application/json")
                .body(Body::from(r#"{"url":"https://www.instagram.com/reel/Publik123/"}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(ok_media.status(), StatusCode::OK);

    let priv_media = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/media/inspect")
                .header("content-type", "application/json")
                .body(Body::from(r#"{"url":"https://www.instagram.com/reel/private-x/"}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(priv_media.status(), StatusCode::BAD_REQUEST);

    // 3. Invalid magic bytes rejected
    let bad_b64 = BASE64.encode(b"NOT_A_PDF");
    let bad_doc = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/documents/jobs")
                .header("content-type", "application/json")
                .body(Body::from(format!(
                    r#"{{"toolId":"pdf-to-word","fileName":"palsu.pdf","contentBase64":"{bad_b64}"}}"#
                )))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(bad_doc.status(), StatusCode::BAD_REQUEST);

    // 4. Valid PDF accepted & completes
    let ok_b64 = BASE64.encode(b"%PDF-1.7 sample content");
    let valid_doc = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/documents/jobs")
                .header("content-type", "application/json")
                .body(Body::from(format!(
                    r#"{{"toolId":"pdf-to-word","fileName":"laporan.pdf","contentBase64":"{ok_b64}"}}"#
                )))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(valid_doc.status(), StatusCode::ACCEPTED);
    let body_bytes = valid_doc.into_body().collect().await.unwrap().to_bytes();
    let doc_json: serde_json::Value = serde_json::from_slice(&body_bytes).unwrap();
    let job_id = doc_json["job"]["id"].as_str().unwrap();
    assert_eq!(doc_json["job"]["outputFileName"].as_str().unwrap(), "laporan.docx");

    tokio::time::sleep(Duration::from_millis(230)).await;
    let status_resp = app
        .clone()
        .oneshot(
            Request::builder()
                .uri(format!("/api/jobs/{job_id}"))
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(status_resp.status(), StatusCode::OK);
    let status_bytes = status_resp.into_body().collect().await.unwrap().to_bytes();
    let status_json: serde_json::Value = serde_json::from_slice(&status_bytes).unwrap();
    assert_eq!(status_json["job"]["status"].as_str().unwrap(), "completed");

    // 5. Cleanup test
    let future_now = SystemTime::now() + Duration::from_secs(30 * 60);
    let removed = purge_expired_artifacts(&tmp_dir, 20, future_now).await;
    assert_eq!(removed, 1);
    let _ = tokio::fs::remove_dir_all(&tmp_dir).await;
}
