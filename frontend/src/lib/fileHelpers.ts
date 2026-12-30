import type { JobRecord } from "../types";

export type StageState =
  | { kind: "empty" }
  | { kind: "loading"; title: string; detail: string; progress: number }
  | { kind: "error"; title: string; detail: string }
  | { kind: "success"; job: JobRecord };

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
