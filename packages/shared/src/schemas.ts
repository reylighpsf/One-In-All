import { MAX_FREE_FILE_BYTES } from "./tools.ts";

export interface UrlValidationResult {
  valid: boolean;
  platform?: "instagram";
  normalizedUrl?: string;
  errorCode?: "INVALID_URL" | "UNSUPPORTED_PLATFORM" | "PRIVATE_MEDIA";
  message?: string;
}

export interface FileValidationResult {
  valid: boolean;
  detectedType?: "pdf" | "docx";
  errorCode?: "UNSUPPORTED_FORMAT" | "FILE_TOO_LARGE";
  message?: string;
}

/**
 * Validate a pasted social media URL for Stage 1 (public Instagram links only).
 */
export function validateInstagramUrl(rawInput: string): UrlValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      errorCode: "INVALID_URL",
      message: "Tautan belum diisi. Tempel URL postingan atau Reels Instagram publik.",
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      errorCode: "INVALID_URL",
      message: "Format tautan tidak valid. Pastikan URL diawali https://.",
    };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return {
      valid: false,
      errorCode: "INVALID_URL",
      message: "Protokol tautan harus http atau https.",
    };
  }

  const host = parsed.hostname.toLowerCase();
  const isInstagram =
    host === "instagram.com" ||
    host.endsWith(".instagram.com") ||
    host === "instagr.am" ||
    host.endsWith(".instagr.am");

  if (!isInstagram) {
    return {
      valid: false,
      errorCode: "UNSUPPORTED_PLATFORM",
      message: "Tahap 1 baru mendukung tautan Instagram publik.",
    };
  }

  if (parsed.pathname.toLowerCase().includes("private")) {
    return {
      valid: false,
      errorCode: "PRIVATE_MEDIA",
      message: "Media dari akun privat tidak dapat diambil. Gunakan tautan dari akun publik.",
    };
  }

  return {
    valid: true,
    platform: "instagram",
    normalizedUrl: parsed.toString(),
  };
}

/**
 * Check file size, extension, and magic-byte header for PDF (%PDF-) or DOCX (ZIP PK).
 */
export function validateDocumentBuffer(
  fileName: string,
  bytes: Uint8Array,
  maxBytes: number = MAX_FREE_FILE_BYTES
): FileValidationResult {
  if (bytes.byteLength === 0) {
    return {
      valid: false,
      errorCode: "UNSUPPORTED_FORMAT",
      message: "Berkas kosong dan tidak bisa diproses.",
    };
  }

  if (bytes.byteLength > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return {
      valid: false,
      errorCode: "FILE_TOO_LARGE",
      message: `Ukuran berkas melebihi batas ${maxMb} MB.`,
    };
  }

  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  const isPdfSignature =
    bytes.byteLength >= 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d; // -

  const isZipSignature =
    bytes.byteLength >= 4 &&
    bytes[0] === 0x50 && // P
    bytes[1] === 0x4b && // K
    bytes[2] === 0x03 &&
    bytes[3] === 0x04;

  if (ext === "pdf" && isPdfSignature) {
    return { valid: true, detectedType: "pdf" };
  }

  if (ext === "docx" && isZipSignature) {
    return { valid: true, detectedType: "docx" };
  }

  return {
    valid: false,
    errorCode: "UNSUPPORTED_FORMAT",
    message: "Format atau isi berkas tidak cocok. Gunakan berkas .pdf atau .docx yang valid.",
  };
}
