import { validateDocumentBuffer, type FileValidationResult } from "../../../../packages/shared/src/index.ts";

/**
 * Validate base64-encoded or raw uploaded document bytes against size, extension, and magic bytes.
 */
export function validateUploadedDocument(
  fileName: string,
  base64Content: string,
  maxBytes: number
): { result: FileValidationResult; bytes?: Uint8Array } {
  let decoded: Buffer;
  try {
    decoded = Buffer.from(base64Content, "base64");
  } catch {
    return {
      result: {
        valid: false,
        errorCode: "UNSUPPORTED_FORMAT",
        message: "Konten berkas tidak dapat dibaca.",
      },
    };
  }

  const bytes = new Uint8Array(decoded.buffer, decoded.byteOffset, decoded.byteLength);
  return {
    result: validateDocumentBuffer(fileName, bytes, maxBytes),
    bytes,
  };
}
