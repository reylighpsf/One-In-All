import type { IncomingMessage, ServerResponse } from "node:http";
import type { ApiConfig } from "../config.ts";
import { validateUploadedDocument } from "../middlewares/file-validator.ts";
import type { JobQueueService } from "../services/queue.service.ts";
import type { TempStorageService } from "../services/storage.service.ts";
import { readJsonBody, sendJson } from "../utils/http.ts";

interface DocumentJobPayload {
  toolId?: string;
  fileName?: string;
  contentBase64?: string;
}

const TOOL_OUTPUT_MAP: Record<string, { ext: string; mime: string }> = {
  "pdf-to-word": {
    ext: "docx",
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
  "word-to-pdf": {
    ext: "pdf",
    mime: "application/pdf",
  },
  "pdf-compress": {
    ext: "pdf",
    mime: "application/pdf",
  },
};

export async function handleDocumentJobCreate(
  req: IncomingMessage,
  res: ServerResponse,
  config: ApiConfig,
  queue: JobQueueService,
  storage: TempStorageService
): Promise<void> {
  let body: DocumentJobPayload;
  try {
    body = await readJsonBody<DocumentJobPayload>(req, config.maxFileBytes * 1.4);
  } catch (err) {
    sendJson(res, 400, { error: "INVALID_JSON", message: (err as Error).message });
    return;
  }

  const toolId = body.toolId || "pdf-to-word";
  const outputSpec = TOOL_OUTPUT_MAP[toolId];
  if (!outputSpec) {
    sendJson(res, 400, { error: "UNSUPPORTED_TOOL", message: `Alat ${toolId} tidak dikenali.` });
    return;
  }

  const fileName = body.fileName || "";
  const contentBase64 = body.contentBase64 || "";
  const { result, bytes } = validateUploadedDocument(fileName, contentBase64, config.maxFileBytes);
  if (!result.valid || !bytes) {
    sendJson(res, 400, { error: result.errorCode, message: result.message });
    return;
  }

  const baseName = fileName.replace(/\.[^.]+$/, "");
  const outName =
    toolId === "pdf-compress" ? `${baseName}-terkompres.${outputSpec.ext}` : `${baseName}.${outputSpec.ext}`;
  const tempKey = `doc-${Date.now()}`;
  const saved = await storage.saveArtifact(tempKey, outName, bytes);

  const job = queue.enqueue({
    kind: "document",
    toolId,
    inputLabel: fileName,
    outputFileName: outName,
    outputMime: outputSpec.mime,
    artifactPath: saved.filePath,
    expiresAt: saved.expiresAtIso,
  });

  sendJson(res, 202, { job });
}
