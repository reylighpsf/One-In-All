import type { ReactNode } from "react";
import type { HistoryEntry, ToolDefinition } from "../types";
import { PolicySection } from "../components/PolicySection";
import { SessionHistory } from "../components/SessionHistory";
import { ToolHeader } from "../components/workspace/ToolHeader";

interface PageShellProps {
  tool: ToolDefinition;
  history: HistoryEntry[];
  onClearHistory: () => void;
  children: ReactNode;
}

export function PageShell({
  tool,
  history,
  onClearHistory,
  children,
}: PageShellProps) {
  return (
    <>
      <ToolHeader tool={tool} />
      {children}
      <SessionHistory entries={history} onClear={onClearHistory} />
      <PolicySection />
    </>
  );
}
