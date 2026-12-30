use std::net::SocketAddr;
use one_in_all_backend::{
    build_router_with_db,
    config::BackendConfig,
    db::SupabaseDb,
    storage::spawn_cleanup_loop,
};

#[tokio::main]
async fn main() {
    let config = BackendConfig::from_env();
    let db_summary = SupabaseDb::connect_from_config(&config).await;
    if let Some(detail) = &db_summary.detail {
        println!("[database: {}] {detail}", db_summary.mode);
    } else {
        println!(
            "[database: {}] Supabase Postgres siap (migrasi terverifikasi).",
            db_summary.mode
        );
    }

    spawn_cleanup_loop(
        config.temp_storage_dir.clone(),
        config.retention_minutes,
        db_summary.db.clone(),
    );

    let addr = SocketAddr::new(config.host, config.port);
    let app = build_router_with_db(config, db_summary.db, db_summary.mode);
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("failed to bind backend port");

    println!("One-In-All Rust Backend running at http://{addr}");
    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    )
    .await
    .expect("axum server error");
}
