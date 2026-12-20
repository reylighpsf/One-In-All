use std::{env, net::IpAddr, path::PathBuf};

pub const MAX_FREE_FILE_BYTES: usize = 25 * 1024 * 1024;
pub const DEFAULT_RETENTION_MINUTES: u64 = 20;

#[derive(Debug, Clone)]
pub struct BackendConfig {
    pub host: IpAddr,
    pub port: u16,
    pub max_file_bytes: usize,
    pub retention_minutes: u64,
    pub rate_limit_max_requests: usize,
    pub rate_limit_window_secs: u64,
    pub temp_storage_dir: PathBuf,
    pub gotenberg_url: String,
    pub ytdlp_bin: String,
}

impl BackendConfig {
    pub fn from_env() -> Self {
        let max_mb = env::var("MAX_FILE_SIZE_MB")
            .ok()
            .and_then(|v| v.parse::<usize>().ok())
            .filter(|&v| v > 0);

        Self {
            host: env::var("API_HOST")
                .ok()
                .and_then(|v| v.parse::<IpAddr>().ok())
                .unwrap_or(IpAddr::from([127, 0, 0, 1])),
            port: env::var("API_PORT").ok().and_then(|v| v.parse().ok()).unwrap_or(4000),
            max_file_bytes: max_mb.map(|mb| mb * 1024 * 1024).unwrap_or(MAX_FREE_FILE_BYTES),
            retention_minutes: env::var("RETENTION_MINUTES")
                .ok()
                .and_then(|v| v.parse().ok())
                .unwrap_or(DEFAULT_RETENTION_MINUTES),
            rate_limit_max_requests: env::var("RATE_LIMIT_MAX_REQUESTS")
                .ok()
                .and_then(|v| v.parse().ok())
                .unwrap_or(30),
            rate_limit_window_secs: env::var("RATE_LIMIT_WINDOW_MS")
                .ok()
                .and_then(|v| v.parse::<u64>().ok())
                .map(|ms| (ms / 1000).max(1))
                .unwrap_or(60),
            temp_storage_dir: PathBuf::from(
                env::var("TEMP_STORAGE_DIR").unwrap_or_else(|_| "./tmp-storage".to_string()),
            ),
            gotenberg_url: env::var("GOTENBERG_URL")
                .unwrap_or_else(|_| "http://127.0.0.1:3001".to_string()),
            ytdlp_bin: env::var("YTDLP_BIN").unwrap_or_else(|_| "yt-dlp".to_string()),
        }
    }
}
