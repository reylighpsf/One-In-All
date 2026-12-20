export type ExecutionEnv = "browser" | "worker" | "planned";
export type ToolCategory = "workspace" | "documents" | "media" | "planned";

export interface ToolDefinition {
  id: string;
  initial: string;
  title: string;
  subtitle: string;
  description: string;
  category: ToolCategory;
  execution: ExecutionEnv;
  formats: string[];
}

export interface JobRecord {
  id: string;
  kind: "document" | "media";
  toolId: string;
  status: "queued" | "processing" | "completed" | "failed";
  progress: number;
  inputLabel: string;
  outputFileName?: string;
  outputMime?: string;
  downloadUrl?: string;
  expiresInMinutes?: number;
  errorMessage?: string;
}

export interface MediaInspectResponse {
  platform: string;
  normalizedUrl: string;
  formats: Array<{ id: "mp4" | "mp3"; label: string }>;
  notice: string;
}

export interface HistoryEntry {
  id: string;
  label: string;
  mode: string;
  time: string;
}
