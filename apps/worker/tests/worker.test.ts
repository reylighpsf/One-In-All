import test from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { mkdir, utimes, rm, readdir } from "node:fs/promises";
import { buildDocConversionPlan } from "../src/processors/doc-converter.ts";
import { buildMediaDownloadCommand, classifyMediaError } from "../src/processors/media-downloader.ts";
import { purgeExpiredArtifacts } from "../src/jobs/cleanup.cron.ts";

test("buildDocConversionPlan maps word-to-pdf to Gotenberg and pdf-to-word to pdf2docx", () => {
  const wp = buildDocConversionPlan({
    toolId: "word-to-pdf",
    inputPath: "/tmp/in.docx",
    outputPath: "/tmp/out.pdf",
    gotenbergUrl: "http://gotenberg:3000",
  });
  assert.equal(wp.mode, "gotenberg-http");
  assert.equal(wp.endpoint, "http://gotenberg:3000/forms/libreoffice/convert");

  const pw = buildDocConversionPlan({
    toolId: "pdf-to-word",
    inputPath: "/tmp/in.pdf",
    outputPath: "/tmp/out.docx",
    gotenbergUrl: "http://gotenberg:3000",
  });
  assert.equal(pw.mode, "cli");
  assert.equal(pw.command, "python3");
});

test("buildMediaDownloadCommand and classifyMediaError handle mp4/mp3 and private errors", () => {
  const mp3 = buildMediaDownloadCommand({
    url: "https://www.instagram.com/reel/ABC/",
    format: "mp3",
    outputTemplate: "/tmp/out.%(ext)s",
  });
  assert.ok(mp3.args.includes("--audio-format"));
  assert.ok(mp3.args.includes("mp3"));

  const err = classifyMediaError("ERROR: Instagram: Login required to view private post");
  assert.equal(err.code, "PRIVATE_MEDIA");
});

test("purgeExpiredArtifacts removes only directories older than retention window", async () => {
  const baseDir = path.join(os.tmpdir(), `oneinall-worker-test-${Date.now()}`);
  const oldDir = path.join(baseDir, "job-old");
  const freshDir = path.join(baseDir, "job-fresh");
  await mkdir(oldDir, { recursive: true });
  await mkdir(freshDir, { recursive: true });

  const oldDate = new Date(Date.now() - 40 * 60_000);
  await utimes(oldDir, oldDate, oldDate);

  try {
    const removed = await purgeExpiredArtifacts(baseDir, 20);
    assert.equal(removed, 1);
    const remaining = await readdir(baseDir);
    assert.deepEqual(remaining, ["job-fresh"]);
  } finally {
    await rm(baseDir, { recursive: true, force: true });
  }
});
