import { useEffect, useState, type FormEvent } from "react";
import { MediaReadyCard, MediaUrlForm } from "../../components/workspace/MediaUrlPanel";
import { StageFeedback } from "../../components/workspace/StageFeedback";
import { useMediaJob } from "../../hooks/useMediaJob";
import { PageShell } from "../PageShell";
import type { FeaturePageProps } from "../types";

export function IgDownloaderPage({
  tool,
  initialSharedUrl,
  history,
  onClearHistory,
  onJobCompleted,
  onConsumeSharedUrl,
}: FeaturePageProps) {
  const [urlInput, setUrlInput] = useState(initialSharedUrl ?? "");
  const media = useMediaJob(onJobCompleted);

  useEffect(() => {
    if (initialSharedUrl && initialSharedUrl.startsWith("http")) {
      setUrlInput(initialSharedUrl);
      void media.inspectUrl(initialSharedUrl);
      onConsumeSharedUrl?.();
    }
    // Trigger automatic inspection whenever a URL is handed off from dashboard or share target
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSharedUrl]);

  function handleUrlSubmit(event: FormEvent) {
    event.preventDefault();
    void media.inspectUrl(urlInput);
  }

  function runSimulation(type: "public" | "private") {
    const sample =
      type === "public"
        ? "https://www.instagram.com/reel/ContohPublik123/"
        : "https://www.instagram.com/reel/private-account-sample/";
    setUrlInput(sample);
    void media.inspectUrl(sample);
  }

  return (
    <PageShell tool={tool} history={history} onClearHistory={onClearHistory}>
      <section className="omnibox-card" aria-label="Halaman Pengunduh Video dan Reels Instagram">
        <MediaUrlForm
          urlInput={urlInput}
          onChangeUrl={setUrlInput}
          onSubmit={handleUrlSubmit}
        />

        <div className="sim-bar" aria-label="Uji alur Pengunduh Instagram">
          <span className="sim-caption">Uji alur atau panggil API Rust:</span>
          <div className="sim-buttons">
            <button type="button" className="btn-chip" onClick={() => runSimulation("public")}>
              Simulasi Link Reels
            </button>
            <button type="button" className="btn-chip" onClick={() => runSimulation("private")}>
              Simulasi Link Privat (Error)
            </button>
          </div>
        </div>

        {media.mediaInfo ? (
          <MediaReadyCard
            info={media.mediaInfo}
            selectedFormat={media.mediaFormat}
            onChangeFormat={media.setMediaFormat}
            onConfirm={() => void media.submitDownload()}
            onCancel={media.reset}
          />
        ) : (
          <StageFeedback
            stage={media.stage}
            emptyTitle="Siap menerima tautan Instagram publik"
            emptyDescription="Tempel URL Reels, Video, atau Post akun publik untuk memilih format MP4 atau MP3."
            onReset={media.reset}
          />
        )}
      </section>
    </PageShell>
  );
}
