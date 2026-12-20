import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const SRC_DIR = path.join(__dirname, "src");

const MIME_MAP: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

async function proxyToApi(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  apiBaseUrl: string
): Promise<void> {
  const targetUrl = `${apiBaseUrl.replace(/\/$/, "")}${req.url}`;
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
  const bodyBuf = Buffer.concat(chunks);

  try {
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers: {
        "Content-Type": req.headers["content-type"] || "application/json",
      },
      body: req.method === "GET" || req.method === "HEAD" ? undefined : bodyBuf,
    });
    const respBuf = Buffer.from(await upstream.arrayBuffer());
    const headers: Record<string, string> = {
      "Content-Type": upstream.headers.get("content-type") || "application/json",
      "Content-Length": String(respBuf.byteLength),
    };
    const disp = upstream.headers.get("content-disposition");
    if (disp) headers["Content-Disposition"] = disp;
    res.writeHead(upstream.status, headers);
    res.end(respBuf);
  } catch {
    const errBody = JSON.stringify({
      error: "API_UNAVAILABLE",
      message: "Backend API belum berjalan. Jalankan `npm run dev:api` terlebih dahulu.",
    });
    res.writeHead(502, { "Content-Type": "application/json; charset=utf-8" });
    res.end(errBody);
  }
}

export function createWebServer(apiBaseUrl: string = process.env.API_BASE_URL || "http://127.0.0.1:4000"): http.Server {
  return http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
    const pathname = reqUrl.pathname;

    if (pathname.startsWith("/api/")) {
      await proxyToApi(req, res, apiBaseUrl);
      return;
    }

    let filePath: string;
    if (pathname === "/" || pathname === "/index.html") {
      filePath = path.join(PUBLIC_DIR, "index.html");
    } else if (pathname.startsWith("/src/")) {
      filePath = path.join(SRC_DIR, pathname.slice("/src/".length));
    } else {
      filePath = path.join(PUBLIC_DIR, pathname.replace(/^\/+/, ""));
    }

    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(PUBLIC_DIR) && !resolved.startsWith(SRC_DIR)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    try {
      const content = await readFile(resolved);
      const ext = path.extname(resolved).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME_MAP[ext] || "application/octet-stream" });
      res.end(content);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.WEB_PORT) || 3000;
  const apiBase = process.env.API_BASE_URL || "http://127.0.0.1:4000";
  const server = createWebServer(apiBase);
  server.listen(port, "127.0.0.1", () => {
    console.log(`One-In-All Web running at http://127.0.0.1:${port} (API proxy -> ${apiBase})`);
  });
}
