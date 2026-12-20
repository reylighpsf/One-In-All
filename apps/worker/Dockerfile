FROM node:24-alpine

RUN apk add --no-cache python3 py3-pip ffmpeg \
  && pip3 install --no-cache-dir --break-system-packages yt-dlp pdf2docx

WORKDIR /app
COPY . .

RUN adduser -D workeruser && mkdir -p /app/tmp-storage && chown -R workeruser:workeruser /app/tmp-storage
USER workeruser

CMD ["node", "apps/worker/src/worker.ts"]
