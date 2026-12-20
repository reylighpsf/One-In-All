use std::{
    collections::HashMap,
    sync::Mutex,
    time::{Duration, Instant},
};

pub struct IpRateLimiter {
    hits: Mutex<HashMap<String, Vec<Instant>>>,
    max_requests: usize,
    window: Duration,
}

impl IpRateLimiter {
    pub fn new(max_requests: usize, window_secs: u64) -> Self {
        Self {
            hits: Mutex::new(HashMap::new()),
            max_requests,
            window: Duration::from_secs(window_secs),
        }
    }

    pub fn allow(&self, ip_key: &str) -> bool {
        let now = Instant::now();
        let mut guard = self.hits.lock().expect("rate limiter mutex poisoned");
        let list = guard.entry(ip_key.to_string()).or_default();
        list.retain(|ts| now.duration_since(*ts) < self.window);

        if list.len() >= self.max_requests {
            return false;
        }
        list.push(now);
        true
    }
}
