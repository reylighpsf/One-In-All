import type { ComponentType } from "react";
import type { HistoryEntry, ToolDefinition } from "../types";
import { NotFoundPage } from "./NotFoundPage";
import { PageShell } from "./PageShell";
import { ALAT_DOKUMEN_PAGES } from "./alat-dokumen/routes";
import { RUANG_KERJA_PAGES } from "./ruang-kerja/routes";
import type { FeaturePageProps } from "./types";
import { UNDUH_MEDIA_PAGES } from "./unduh-media/routes";

const PAGE_REGISTRY: Record<string, ComponentType<FeaturePageProps>> = {
  ...RUANG_KERJA_PAGES,
  ...ALAT_DOKUMEN_PAGES,
  ...UNDUH_MEDIA_PAGES,
};

interface FeaturePageRouterProps {
  activeTool: ToolDefinition | null;
  requestedPath: string;
  initialSharedUrl?: string;
  history: HistoryEntry[];
  onClearHistory: () => void;
  onJobCompleted: (entry: { label: string; mode: string }) => void;
}

export function FeaturePageRouter({
  activeTool,
  requestedPath,
  initialSharedUrl,
  history,
  onClearHistory,
  onJobCompleted,
}: FeaturePageRouterProps) {
  if (!activeTool) {
    return <NotFoundPage requestedPath={requestedPath} />;
  }

  const ActivePage = PAGE_REGISTRY[activeTool.id];

  if (!ActivePage) {
    return (
      <PageShell tool={activeTool} history={history} onClearHistory={onClearHistory}>
        <section className="omnibox-card" aria-label="Fitur tahap berikutnya">
          <div className="state-box state-empty">
            <p className="state-heading">Tahap 2: Segera Hadir</p>
            <p className="state-desc">
              Alat ini dijadwalkan pada rilis berikutnya setelah modul Tahap 1 selesai.
            </p>
          </div>
        </section>
      </PageShell>
    );
  }

  return (
    <ActivePage
      tool={activeTool}
      initialSharedUrl={initialSharedUrl}
      history={history}
      onClearHistory={onClearHistory}
      onJobCompleted={onJobCompleted}
    />
  );
}
