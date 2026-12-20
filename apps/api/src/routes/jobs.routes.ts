import type { ServerResponse } from "node:http";
import { TOOL_CATALOG } from "../../../../packages/shared/src/index.ts";
import type { JobQueueService } from "../services/queue.service.ts";
import type { TempStorageService } from "../services/storage.service.ts";
import { sendJson } from "../utils/http.ts";

export function handleHealth(res: ServerResponse): void {
  sendJson(res, 200, { status: "ok", service: "one-in-all-api" });
}

export function handleToolsList(res: ServerResponse): void {
  sendJson(res, 200, { tools: TOOL_CATALOG });
}

export function handleJobStatus(res: ServerResponse, jobId: string, queue: JobQueueService): void {
  const job = queue.getJob(jobId);
  if (!job) {
    sendJson(res, 404, { error: "JOB_NOT_FOUND", message: "Antrean tugas tidak ditemukan." });
    return;
  }
  sendJson(res, 200, { job });
}

export async function handleJobDownload(
  res: ServerResponse,
  jobId: string,
  queue: JobQueueService,
  storage: TempStorageService
): Promise<void> {
  const job = queue.getJob(jobId);
  const artifact = queue.getArtifact(jobId);
  if (!job || !artifact) {
    sendJson(res, 404, { error: "ARTIFACT_NOT_FOUND", message: "Berkas hasil tidak ditemukan atau sudah kedaluwarsa." });
    return;
  }

  try {
    const fileBuf = await storage.readArtifact(artifact.filePath);
    res.writeHead(200, {
      "Content-Type": artifact.mime,
      "Content-Disposition": `attachment; filename="${artifact.fileName}"`,
      "Content-Length": String(fileBuf.byteLength),
    });
    res.end(fileBuf);
  } catch {
    sendJson(res, 410, { error: "ARTIFACT_EXPIRED", message: "Berkas sementara sudah dihapus otomatis." });
  }
}
