import { useMemo, useState, type FormEvent } from "react";
import { PolicySection } from "../../components/PolicySection";
import { SessionHistory } from "../../components/SessionHistory";
import { AppLink } from "../../lib/router";
import { getToolPath } from "../../routes";
import type { ToolDefinition } from "../../types";
import type { FeaturePageProps } from "../types";

type ExecutionFilter = "all" | "active" | "browser" | "worker" | "planned";

const FILTER_OPTIONS: Array<{ id: ExecutionFilter; label: string }> = [
  { id: "all", label: "Semua Modul" },
  { id: "active", label: "Aktif" },
  { id: "browser", label: "Di Browser" },
  { id: "worker", label: "Server Worker" },
  { id: "planned", label: "Tahap 2" },
];

const FLAGSHIP_DOC_IDS = new Set(["pdf-to-word", "word-to-pdf"]);

function getExecutionBadge(tool: ToolDefinition): {
  label: string;
  className: string;
} {
  if (tool.execution === "browser") {
    return { label: "Di Browser", className: "tag-env tag-local" };
  }
  if (tool.execution === "worker") {
    return { label: "Server Worker", className: "tag-env tag-worker" };
  }
  return { label: "Tahap 2 (Segera)", className: "tag-env tag-planned" };
}

export function DashboardPage({
  tools,
  history,
  onClearHistory,
  onLaunchMediaUrl,
}: FeaturePageProps) {
  const [quickMediaUrl, setQuickMediaUrl] = useState("");
  const [quickMediaError, setQuickMediaError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [executionFilter, setExecutionFilter] = useState<ExecutionFilter>("all");

  const catalogTools = useMemo(
    () => tools.filter((item) => item.id !== "omnibox"),
    [tools]
  );

  const docTools = useMemo(
    () => catalogTools.filter((item) => item.category === "documents"),
    [catalogTools]
  );

  const flagshipDocs = docTools.filter((item) => FLAGSHIP_DOC_IDS.has(item.id));
  const secondaryDocs = docTools.filter((item) => !FLAGSHIP_DOC_IDS.has(item.id));
  const mediaTool = catalogTools.find((item) => item.id === "ig-downloader");

  const activeCount = catalogTools.filter((item) => item.execution !== "planned").length;
  const plannedCount = catalogTools.filter((item) => item.execution === "planned").length;
  const filteredTools = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return catalogTools.filter((item) => {
      if (executionFilter === "active" && item.execution === "planned") return false;
      if (executionFilter === "browser" && item.execution !== "browser") return false;
      if (executionFilter === "worker" && item.execution !== "worker") return false;
      if (executionFilter === "planned" && item.execution !== "planned") return false;

      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        item.initial.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.formats.some((fmt) => fmt.toLowerCase().includes(query))
      );
    });
  }, [catalogTools, executionFilter, searchQuery]);

  function handleQuickMediaSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = quickMediaUrl.trim();
    if (!trimmed) {
      setQuickMediaError("Tempel tautan Instagram publik terlebih dahulu.");
      return;
    }
    if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
      setQuickMediaError("Tautan harus diawali http:// atau https://.");
      return;
    }
    setQuickMediaError(null);
    onLaunchMediaUrl?.(trimmed);
  }

  return (
    <>
      <section className="dash-hero" aria-label="Ringkasan Dashboard Utama">
        <div className="dash-hero-main">
          <div className="dash-hero-copy">
            <h1>Dashboard Utama</h1>
            <p>
              Pilih modul dokumen PDF/Word atau pengunduh media Instagram publik sesuai tempat pemrosesannya.
            </p>
          </div>
          <div className="dash-hero-actions">
            <AppLink to={getToolPath("pdf-to-word")} className="btn-primary">
              Buka PDF ke Word
            </AppLink>
            <AppLink to={getToolPath("ig-downloader")} className="btn-secondary">
              Unduh Video &amp; Reels IG
            </AppLink>
          </div>
        </div>
      </section>

      <section className="dash-pathways" aria-label="Jalur kerja utama">
        <div className="dash-docs-panel">
          <div className="dash-section-head">
            <div className="dash-section-copy">
              <h2>Alat Dokumen</h2>
            </div>
            <span className="mono format-tag dash-nowrap-tag">{docTools.length} modul</span>
          </div>

          <div className="dash-flagship-grid">
            {flagshipDocs.map((item) => {
              const badge = getExecutionBadge(item);
              return (
                <AppLink
                  key={item.id}
                  to={getToolPath(item.id)}
                  className="dash-flagship-card"
                >
                  <div className="dash-card-top">
                    <span className="badge-initial">{item.initial}</span>
                    <span className={badge.className}>{badge.label}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <div className="dash-card-foot">
                    <span className="mono format-tag">{item.formats.join(" · ")}</span>
                    <span className="dash-open-cue">Buka alat</span>
                  </div>
                </AppLink>
              );
            })}
          </div>

          <div className="dash-doc-list" aria-label="Utilitas PDF lanjutan">
            {secondaryDocs.map((item) => {
              const badge = getExecutionBadge(item);
              return (
                <AppLink
                  key={item.id}
                  to={getToolPath(item.id)}
                  className="dash-doc-row"
                >
                  <span
                    className={`menu-initial${item.execution === "browser" ? " is-local" : ""}`}
                  >
                    {item.initial}
                  </span>
                  <div className="dash-doc-row-text">
                    <div className="dash-doc-row-title">
                      <strong>{item.title}</strong>
                      <span className={badge.className}>{badge.label}</span>
                    </div>
                    <p>{item.description}</p>
                  </div>
                  <span className="mono format-tag dash-nowrap-tag">
                    {item.formats.join(" · ")}
                  </span>
                </AppLink>
              );
            })}
          </div>
        </div>

        {mediaTool && (
          <aside className="dash-media-panel" aria-label="Pengunduh Media Instagram">
            <div className="dash-section-head">
              <div className="dash-section-copy">
                <h2>{mediaTool.title}</h2>
                <p>{mediaTool.description}</p>
              </div>
              <span className="badge-initial dash-nowrap-tag">{mediaTool.initial}</span>
            </div>

            <div className="dash-media-meta">
              <span className="tag-env tag-worker">{mediaTool.subtitle}</span>
              <span className="mono format-tag">{mediaTool.formats.join(" · ")}</span>
            </div>

            <form className="dash-quick-ig" onSubmit={handleQuickMediaSubmit} noValidate>
              <label htmlFor="dash-ig-url" className="field-label">
                Lompat cepat ke halaman unduh dengan tautan IG
              </label>
              <input
                id="dash-ig-url"
                type="url"
                className="text-input mono-input"
                placeholder="https://www.instagram.com/reel/..."
                autoComplete="off"
                inputMode="url"
                value={quickMediaUrl}
                onChange={(event) => {
                  setQuickMediaUrl(event.target.value);
                  if (quickMediaError) setQuickMediaError(null);
                }}
              />
              {quickMediaError && (
                <p className="dash-inline-error" role="alert">
                  {quickMediaError}
                </p>
              )}
              <div className="dash-media-actions">
                <button type="submit" className="btn-primary">
                  Periksa di Pengunduh IG
                </button>
                <AppLink to={getToolPath("ig-downloader")} className="btn-secondary">
                  Buka Halaman IG
                </AppLink>
              </div>
            </form>
          </aside>
        )}
      </section>

      <section className="panel-box dash-directory" aria-label="Direktori semua modul">
        <div className="dash-dir-header">
          <div>
            <h2>Direktori Alat &amp; Peta Rilis</h2>
            <p>
              Filter berdasarkan lokasi proses atau cari format yang Anda butuhkan.
            </p>
          </div>
          <div className="dash-search-wrap">
            <label htmlFor="dash-search" className="sr-only">
              Cari alat atau format berkas
            </label>
            <input
              id="dash-search"
              type="search"
              className="text-input"
              placeholder="Cari nama alat atau format (.pdf, .docx, MP4)..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>
        </div>

        <div className="dash-filter-bar" role="group" aria-label="Filter modul berdasarkan mode">
          {FILTER_OPTIONS.map((option) => {
            const isSelected = executionFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                className={`btn-chip${isSelected ? " is-selected" : ""}`}
                aria-pressed={isSelected}
                onClick={() => setExecutionFilter(option.id)}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {filteredTools.length === 0 ? (
          <div className="state-box state-empty">
            <p className="state-heading">Tidak ada modul yang cocok</p>
            <p className="state-desc">
              Coba kata kunci lain seperti PDF, Word, atau Instagram, atau tampilkan semua modul.
            </p>
            <div className="state-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setSearchQuery("");
                  setExecutionFilter("all");
                }}
              >
                Reset Filter
              </button>
            </div>
          </div>
        ) : (
          <div className="dash-dir-grid">
            {filteredTools.map((item) => {
              const badge = getExecutionBadge(item);
              if (item.execution === "planned") {
                return (
                  <article key={item.id} className="dash-dir-card is-planned">
                    <div className="dash-card-top">
                      <span className="menu-initial">{item.initial}</span>
                      <span className={badge.className}>{badge.label}</span>
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                    <span className="mono format-tag">{item.formats.join(" · ")}</span>
                  </article>
                );
              }

              return (
                <AppLink
                  key={item.id}
                  to={getToolPath(item.id)}
                  className="dash-dir-card"
                >
                  <div className="dash-card-top">
                    <span
                      className={`menu-initial${item.execution === "browser" ? " is-local" : ""}`}
                    >
                      {item.initial}
                    </span>
                    <span className={badge.className}>{badge.label}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <div className="dash-card-foot">
                    <span className="mono format-tag">{item.formats.join(" · ")}</span>
                    <span className="dash-open-cue">Buka</span>
                  </div>
                </AppLink>
              );
            })}
          </div>
        )}
      </section>

      <SessionHistory entries={history} onClear={onClearHistory} />
      <PolicySection />
    </>
  );
}
