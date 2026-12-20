use std::net::SocketAddr;
use one_in_all_backend::{build_router, config::BackendConfig, storage::spawn_cleanup_loop};

#[tokio::main]
async fn main() {
    let config = BackendConfig::from_env();
    spawn_cleanup_loop(config.temp_storage_dir.clone(), config.retention_minutes);

    let addr = SocketAddr::new(config.host, config.port);
    let app = build_router(config);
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
