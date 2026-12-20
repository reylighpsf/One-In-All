export type JobKind = "document" | "media";

export type JobStatus = "queued" | "processing" | "completed" | "failed";

export type JobErrorCode =
  | "INVALID_URL"
  | "UNSUPPORTED_PLATFORM"
  | "PRIVATE_MEDIA"
  | "UNSUPPORTED_FORMAT"
  | "FILE_TOO_LARGE"
  | "RATE_LIMITED"
  | "WORKER_ERROR";

export interface JobRecord {
  id: string;
  kind: JobKind;
  toolId: string;
  status: JobStatus;
  progress: number;
  inputLabel: string;
  outputFileName?: string;
  outputMime?: string;
  downloadUrl?: string;
  expiresAt?: string;
  errorCode?: JobErrorCode;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}
