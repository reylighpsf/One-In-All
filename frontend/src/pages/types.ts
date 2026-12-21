import type { HistoryEntry, ToolDefinition } from "../types";

export interface FeaturePageProps {
  tool: ToolDefinition;
  initialSharedUrl?: string;
  history: HistoryEntry[];
  onClearHistory: () => void;
  onJobCompleted: (entry: { label: string; mode: string }) => void;
}
