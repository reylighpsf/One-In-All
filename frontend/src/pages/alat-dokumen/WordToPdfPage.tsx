import { DocumentReadyCard } from "../../components/workspace/DocumentReadyCard";
import { FileDropzone } from "../../components/workspace/FileDropzone";
import { StageFeedback } from "../../components/workspace/StageFeedback";
import { useDocumentJob } from "../../hooks/useDocumentJob";
import { PageShell } from "../PageShell";
import type { FeaturePageProps } from "../types";

export function WordToPdfPage({
  tool,
  history,
  onClearHistory,
  onJobCompleted,
}: FeaturePageProps) {
  const doc = useDocumentJob({
    allowedExtensions: ["docx"],
    defaultToolId: "word-to-pdf",
    onJobCompleted,
  });

  return (
    <PageShell tool={tool} history={history} onClearHistory={onClearHistory}>
      <section className="omnibox-card" aria-label="Halaman Word ke PDF">
        <FileDropzone
          accept=".docx"
          title="Jatuhkan berkas Word (.docx) ke sini, atau pilih dari perangkat"
          metaText="Khusus format .docx (Batas awal 25 MB [Kebijakan Awal], diproses via Gotenberg worker)"
          buttonLabel="Pilih Berkas Word"
          onSelectFile={(file) => void doc.selectFile(file)}
        />

        <div className="sim-bar" aria-label="Uji alur Word ke PDF">
          <span className="sim-caption">Uji alur atau panggil API Rust:</span>
          <div className="sim-buttons">
            <button
              type="button"
              className="btn-chip"
              onClick={() => doc.loadSimulatedFile("docx")}
            >
              Simulasi File Word
            </button>
          </div>
        </div>

        {doc.readyDoc ? (
          <DocumentReadyCard
            doc={doc.readyDoc}
            choices={[{ id: "word-to-pdf", label: "Ekspor ke PDF (.pdf)" }]}
            selectedToolId="word-to-pdf"
            actionLabel="Ekspor ke PDF"
            onConfirm={() => void doc.submitConversion("word-to-pdf")}
            onCancel={doc.reset}
          />
        ) : (
          <StageFeedback
            stage={doc.stage}
            emptyTitle="Siap menerima berkas Word"
            emptyDescription="Unggah dokumen .docx untuk diekspor menjadi PDF siap cetak."
            onReset={doc.reset}
          />
        )}
      </section>
    </PageShell>
  );
}
