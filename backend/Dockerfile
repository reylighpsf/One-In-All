FROM rust:1-slim AS builder
WORKDIR /app
COPY backend/Cargo.toml backend/Cargo.lock ./backend/
COPY backend/src ./backend/src
COPY supabase/migrations ./supabase/migrations
RUN cd backend && cargo build --release

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates python3 python3-pip ffmpeg ghostscript \
  && pip3 install --no-cache-dir --break-system-packages yt-dlp pdf2docx \
  && rm -rf /var/lib/apt/lists/*

RUN useradd -m -u 10001 appuser && mkdir -p /app/tmp-storage && chown -R appuser:appuser /app/tmp-storage
WORKDIR /app
COPY --from=builder /app/backend/target/release/one-in-all-backend /usr/local/bin/one-in-all-backend

USER appuser
EXPOSE 4000
CMD ["one-in-all-backend"]
