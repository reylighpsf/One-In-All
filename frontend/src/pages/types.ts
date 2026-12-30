import type { HistoryEntry, ToolDefinition } from "../types";

export type BackendStatus = "checking" | "online" | "offline";

export interface FeaturePageProps {
  tool: ToolDefinition;
  tools: ToolDefinition[];
  backendStatus: BackendStatus;
  initialSharedUrl?: string;
  history: HistoryEntry[];
  onClearHistory: () => void;
  onJobCompleted: (entry: { label: string; mode: string }) => void;
  onLaunchMediaUrl?: (url: string) => void;
  onConsumeSharedUrl?: () => void;
}
