import http from "node:http";
import { pathToFileURL } from "node:url";
import { loadConfig, type ApiConfig } from "./config.ts";
import { IpRateLimiter } from "./middlewares/rate-limit.ts";
import { handleDocumentJobCreate } from "./routes/documents.routes.ts";
import { handleHealth, handleJobDownload, handleJobStatus, handleToolsList } from "./routes/jobs.routes.ts";
import { handleMediaInspect, handleMediaJobCreate } from "./routes/media.routes.ts";
import { JobQueueService } from "./services/queue.service.ts";
import { TempStorageService } from "./services/storage.service.ts";
import { sendJson } from "./utils/http.ts";

export function createApiServer(customConfig?: Partial<ApiConfig>): http.Server {
  const config = { ...loadConfig(), ...customConfig };
  const limiter = new IpRateLimiter(config.rateLimitMaxRequests, config.rateLimitWindowMs);
  const queue = new JobQueueService();
  const storage = new TempStorageService(config.tempStorageDir, config.retentionMinutes);

  return http.createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const clientIp = req.socket.remoteAddress || "unknown";
    const rate = limiter.allow(clientIp);
    if (!rate.allowed) {
      sendJson(res, 429, { error: "RATE_LIMITED", message: "Terlalu banyak permintaan. Coba beberapa saat lagi." });
      return;
    }

    const url = new URL(req.url || "/", "http://127.0.0.1");
    const pathname = url.pathname;

    if (req.method === "GET" && pathname === "/api/health") {
      handleHealth(res);
      return;
    }
    if (req.method === "GET" && pathname === "/api/tools") {
      handleToolsList(res);
      return;
    }
    if (req.method === "POST" && pathname === "/api/media/inspect") {
      await handleMediaInspect(req, res);
      return;
    }
    if (req.method === "POST" && pathname === "/api/media/jobs") {
      await handleMediaJobCreate(req, res, config, queue, storage);
      return;
    }
    if (req.method === "POST" && pathname === "/api/documents/jobs") {
      await handleDocumentJobCreate(req, res, config, queue, storage);
      return;
    }

    const downloadMatch = pathname.match(/^\/api\/jobs\/([^/]+)\/download$/);
    if (req.method === "GET" && downloadMatch) {
      await handleJobDownload(res, downloadMatch[1], queue, storage);
      return;
    }

    const statusMatch = pathname.match(/^\/api\/jobs\/([^/]+)$/);
    if (req.method === "GET" && statusMatch) {
      handleJobStatus(res, statusMatch[1], queue);
      return;
    }

    sendJson(res, 404, { error: "NOT_FOUND", message: "Endpoint tidak ditemukan." });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = loadConfig();
  const server = createApiServer(config);
  server.listen(config.port, "127.0.0.1", () => {
    console.log(`One-In-All API running at http://127.0.0.1:${config.port}`);
  });
}
