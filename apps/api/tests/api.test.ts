import test from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { rm } from "node:fs/promises";
import { createApiServer } from "../src/server.ts";

test("API health, media inspect, and document job validation", async () => {
  const tmpDir = path.join(os.tmpdir(), `oneinall-api-test-${Date.now()}`);
  const server = createApiServer({ tempStorageDir: tmpDir });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { status: string };
    assert.equal(healthJson.status, "ok");

    const okMedia = await fetch(`${baseUrl}/api/media/inspect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://www.instagram.com/reel/Publik123/" }),
    });
    assert.equal(okMedia.status, 200);

    const badDoc = await fetch(`${baseUrl}/api/documents/jobs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        toolId: "pdf-to-word",
        fileName: "palsu.pdf",
        contentBase64: Buffer.from("NOT_PDF").toString("base64"),
      }),
    });
    assert.equal(badDoc.status, 400);

    const validDoc = await fetch(`${baseUrl}/api/documents/jobs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        toolId: "pdf-to-word",
        fileName: "laporan.pdf",
        contentBase64: Buffer.from("%PDF-1.7 sample").toString("base64"),
      }),
    });
    assert.equal(validDoc.status, 202);
    const docJson = (await validDoc.json()) as { job: { id: string; outputFileName: string } };
    assert.equal(docJson.job.outputFileName, "laporan.docx");

    await new Promise((r) => setTimeout(r, 230));
    const statusRes = await fetch(`${baseUrl}/api/jobs/${docJson.job.id}`);
    assert.equal(statusRes.status, 200);
    const statusJson = (await statusRes.json()) as { job: { status: string } };
    assert.equal(statusJson.job.status, "completed");
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await rm(tmpDir, { recursive: true, force: true });
  }
});
