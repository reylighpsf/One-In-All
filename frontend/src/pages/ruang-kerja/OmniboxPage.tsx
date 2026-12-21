import { useEffect, useState, type FormEvent } from "react";
import { DocumentReadyCard } from "../../components/workspace/DocumentReadyCard";
import { FileDropzone } from "../../components/workspace/FileDropzone";
import { MediaReadyCard, MediaUrlForm } from "../../components/workspace/MediaUrlPanel";
import { StageFeedback } from "../../components/workspace/StageFeedback";
import { useDocumentJob } from "../../hooks/useDocumentJob";
import { useMediaJob } from "../../hooks/useMediaJob";
import { PageShell } from "../PageShell";
import type { FeaturePageProps } from "../types";

export function OmniboxPage({
  tool,
  initialSharedUrl,
  history,
  onClearHistory,
  onJobCompleted,
}: FeaturePageProps) {
  const [urlInput, setUrlInput] = useState(initialSharedUrl ?? "");
  const [activeFlow, setActiveFlow] = useState<"media" | "doc">("media");

  const media = useMediaJob(onJobCompleted);
  const doc = useDocumentJob({
    allowedExtensions: ["pdf", "docx"],
    defaultToolId: "pdf-to-word",
    onJobCompleted,
  });

  useEffect(() => {
    if (initialSharedUrl && initialSharedUrl.startsWith("http")) {
      setActiveFlow("media");
      void media.inspectUrl(initialSharedUrl);
    }
    // Run once on initial mount when launched via PWA share target
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleUrlSubmit(event: FormEvent) {
    event.preventDefault();
    doc.reset();
    setActiveFlow("media");
    void media.inspectUrl(urlInput);
  }

  function handlePickFile(file: File | undefined) {
    media.reset();
    setActiveFlow("doc");
    void doc.selectFile(file);
  }

  function runSimulation(sim: "ig-public" | "ig-private" | "doc-pdf" | "doc-docx") {
    if (sim === "ig-public" || sim === "ig-private") {
      doc.reset();
      setActiveFlow("media");
      const sample =
        sim === "ig-public"
          ? "https://www.instagram.com/reel/ContohPublik123/"
          : "https://www.instagram.com/reel/private-account-sample/";
      setUrlInput(sample);
      void media.inspectUrl(sample);
      return;
    }

    media.reset();
    setActiveFlow("doc");
    doc.loadSimulatedFile(sim === "doc-pdf" ? "pdf" : "docx");
  }

  const activeStage = activeFlow === "doc" ? doc.stage : media.stage;

  return (
    <PageShell tool={tool} history={history} onClearHistory={onClearHistory}>
      <section className="omnibox-card" aria-label="Halaman Input Pintar">
        <MediaUrlForm
          urlInput={urlInput}
          onChangeUrl={setUrlInput}
          onSubmit={handleUrlSubmit}
        />

        <FileDropzone
          accept=".pdf,.docx"
          title="Jatuhkan berkas ke sini, atau pilih dari perangkat"
          metaText="Mendukung .pdf dan .docx (Batas awal 25 MB [Kebijakan Awal])"
          onSelectFile={handlePickFile}
        />

        <div className="sim-bar" aria-label="Uji alur antarmuka">
          <span className="sim-caption">Uji alur atau panggil API Rust:</span>
          <div className="sim-buttons">
            <button type="button" className="btn-chip" onClick={() => runSimulation("ig-public")}>
              Simulasi Link Reels
            </button>
            <button type="button" className="btn-chip" onClick={() => runSimulation("ig-private")}>
              Simulasi Link Privat (Error)
            </button>
            <button type="button" className="btn-chip" onClick={() => runSimulation("doc-pdf")}>
              Simulasi File PDF
            </button>
            <button type="button" className="btn-chip" onClick={() => runSimulation("doc-docx")}>
              Simulasi File Word
            </button>
          </div>
        </div>

        {activeFlow === "media" && media.mediaInfo ? (
          <MediaReadyCard
            info={media.mediaInfo}
            selectedFormat={media.mediaFormat}
            onChangeFormat={media.setMediaFormat}
            onConfirm={() => void media.submitDownload()}
            onCancel={media.reset}
          />
        ) : activeFlow === "doc" && doc.readyDoc ? (
          <DocumentReadyCard
            doc={doc.readyDoc}
            choices={
              doc.readyDoc.detectedExt === "docx"
                ? [{ id: "word-to-pdf", label: "Ekspor ke PDF (.pdf)" }]
                : [
                    { id: "pdf-to-word", label: "Ubah ke Word (.docx)" },
                    { id: "pdf-compress", label: "Kompres Ukuran PDF" },
                  ]
            }
            selectedToolId={doc.selectedToolId}
            onSelectToolId={doc.setSelectedToolId}
            onConfirm={() => void doc.submitConversion()}
            onCancel={doc.reset}
          />
        ) : (
          <StageFeedback
            stage={activeStage}
            emptyTitle="Siap menerima tautan atau berkas"
            emptyDescription="Tempel tautan Instagram publik atau pilih berkas PDF/Word untuk diproses otomatis."
            onReset={() => {
              media.reset();
              doc.reset();
            }}
          />
        )}
      </section>
    </PageShell>
  );
}
