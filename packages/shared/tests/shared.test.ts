import test from "node:test";
import assert from "node:assert/strict";
import {
  TOOL_CATALOG,
  validateDocumentBuffer,
  validateInstagramUrl,
} from "../src/index.ts";

test("TOOL_CATALOG contains expected Stage 1 initials", () => {
  const initials = TOOL_CATALOG.map((t) => t.initial);
  for (const expected of ["ALL", "PW", "WP", "GP", "KP", "IG"]) {
    assert.ok(initials.includes(expected), `Missing initial ${expected}`);
  }
});

test("validateInstagramUrl accepts public reels and rejects non-IG or private links", () => {
  const ok = validateInstagramUrl("https://www.instagram.com/reel/ABC123/");
  assert.equal(ok.valid, true);
  assert.equal(ok.platform, "instagram");

  const nonIg = validateInstagramUrl("https://example.com/video/1");
  assert.equal(nonIg.valid, false);
  assert.equal(nonIg.errorCode, "UNSUPPORTED_PLATFORM");

  const priv = validateInstagramUrl("https://www.instagram.com/reel/private-test/");
  assert.equal(priv.valid, false);
  assert.equal(priv.errorCode, "PRIVATE_MEDIA");
});

test("validateDocumentBuffer verifies PDF and DOCX magic bytes", () => {
  const pdfBytes = new TextEncoder().encode("%PDF-1.7 sample");
  const pdfRes = validateDocumentBuffer("laporan.pdf", pdfBytes);
  assert.equal(pdfRes.valid, true);
  assert.equal(pdfRes.detectedType, "pdf");

  const fakePdf = new TextEncoder().encode("NOT_A_PDF");
  const fakeRes = validateDocumentBuffer("laporan.pdf", fakePdf);
  assert.equal(fakeRes.valid, false);
  assert.equal(fakeRes.errorCode, "UNSUPPORTED_FORMAT");

  const docxBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
  const docxRes = validateDocumentBuffer("naskah.docx", docxBytes);
  assert.equal(docxRes.valid, true);
  assert.equal(docxRes.detectedType, "docx");
});
