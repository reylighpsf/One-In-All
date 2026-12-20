import path from "node:path";
import { DEFAULT_RETENTION_MINUTES, MAX_FREE_FILE_BYTES } from "../../../packages/shared/src/index.ts";

export interface ApiConfig {
  port: number;
  maxFileBytes: number;
  retentionMinutes: number;
  rateLimitMaxRequests: number;
  rateLimitWindowMs: number;
  tempStorageDir: string;
  gotenbergUrl: string;
}

export function loadConfig(): ApiConfig {
  const maxMb = Number(process.env.MAX_FILE_SIZE_MB);
  return {
    port: Number(process.env.API_PORT) || 4000,
    maxFileBytes: Number.isFinite(maxMb) && maxMb > 0 ? maxMb * 1024 * 1024 : MAX_FREE_FILE_BYTES,
    retentionMinutes: Number(process.env.RETENTION_MINUTES) || DEFAULT_RETENTION_MINUTES,
    rateLimitMaxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 30,
    rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
    tempStorageDir: path.resolve(process.env.TEMP_STORAGE_DIR || "./tmp-storage"),
    gotenbergUrl: process.env.GOTENBERG_URL || "http://127.0.0.1:3001",
  };
}
