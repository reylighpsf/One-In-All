import type { IncomingMessage, ServerResponse } from "node:http";
import { validateInstagramUrl } from "../../../../packages/shared/src/index.ts";
import type { ApiConfig } from "../config.ts";
import type { JobQueueService } from "../services/queue.service.ts";
import type { TempStorageService } from "../services/storage.service.ts";
import { readJsonBody, sendJson } from "../utils/http.ts";

interface MediaInspectPayload {
  url?: string;
}

interface MediaJobPayload {
  url?: string;
  format?: "mp4" | "mp3";
}

export async function handleMediaInspect(req: IncomingMessage, res: ServerResponse): Promise<void> {
  let body: MediaInspectPayload;
  try {
    body = await readJsonBody<MediaInspectPayload>(req, 64 * 1024);
  } catch (err) {
    sendJson(res, 400, { error: "INVALID_JSON", message: (err as Error).message });
    return;
  }

  const validation = validateInstagramUrl(body.url || "");
  if (!validation.valid || !validation.normalizedUrl) {
    sendJson(res, 400, { error: validation.errorCode, message: validation.message });
    return;
  }

  sendJson(res, 200, {
    platform: validation.platform,
    normalizedUrl: validation.normalizedUrl,
    formats: [
      { id: "mp4", label: "Video MP4 (Kualitas Asli)" },
      { id: "mp3", label: "Audio MP3 Saja" },
    ],
    notice: "Hanya mendukung konten akun publik. Hak cipta tetap milik kreator asli.",
  });
}

export async function handleMediaJobCreate(
  req: IncomingMessage,
  res: ServerResponse,
  config: ApiConfig,
  queue: JobQueueService,
  storage: TempStorageService
): Promise<void> {
  let body: MediaJobPayload;
  try {
    body = await readJsonBody<MediaJobPayload>(req, 64 * 1024);
  } catch (err) {
    sendJson(res, 400, { error: "INVALID_JSON", message: (err as Error).message });
    return;
  }

  const validation = validateInstagramUrl(body.url || "");
  if (!validation.valid || !validation.normalizedUrl) {
    sendJson(res, 400, { error: validation.errorCode, message: validation.message });
    return;
  }

  const format = body.format === "mp3" ? "mp3" : "mp4";
  const outName = `ig-media-${Date.now()}.${format}`;
  const outMime = format === "mp3" ? "audio/mpeg" : "video/mp4";
  const placeholderBytes = new TextEncoder().encode(
    `Placeholder ${format.toUpperCase()} stream metadata for ${validation.normalizedUrl}\n`
  );
  const saved = await storage.saveArtifact(`media-${Date.now()}`, outName, placeholderBytes);

  const job = queue.enqueue({
    kind: "media",
    toolId: "ig-downloader",
    inputLabel: validation.normalizedUrl,
    outputFileName: outName,
    outputMime: outMime,
    artifactPath: saved.filePath,
    expiresAt: saved.expiresAtIso,
  });

  sendJson(res, 202, {
    job,
    retentionMinutes: config.retentionMinutes,
  });
}
