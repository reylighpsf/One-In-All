import { useState } from "react";
import { DocumentReadyCard } from "../../components/workspace/DocumentReadyCard";
import { FileDropzone } from "../../components/workspace/FileDropzone";
import { StageFeedback } from "../../components/workspace/StageFeedback";
import { useDocumentJob } from "../../hooks/useDocumentJob";
import { PageShell } from "../PageShell";
import type { FeaturePageProps } from "../types";

export function PdfToWordPage({
  tool,
  history,
  onClearHistory,
  onJobCompleted,
}: FeaturePageProps) {
  const [layoutMode, setLayoutMode] = useState<"preserve-layout" | "editable-flow">(
    "preserve-layout"
  );

  const doc = useDocumentJob({
    allowedExtensions: ["pdf"],
    defaultToolId: "pdf-to-word",
    onJobCompleted,
  });

  return (
    <PageShell tool={tool} history={history} onClearHistory={onClearHistory}>
      <section className="omnibox-card" aria-label="Halaman PDF ke Word">
        <FileDropzone
          accept=".pdf"
          title="Jatuhkan berkas PDF ke sini, atau pilih dari perangkat"
          metaText="Khusus format .pdf (Batas awal 25 MB [Kebijakan Awal], terhapus otomatis setelah 20 menit)"
          buttonLabel="Pilih Berkas PDF"
          onSelectFile={(file) => void doc.selectFile(file)}
        />

        <div className="action-options" role="radiogroup" aria-label="Preferensi hasil konversi Word">
          <label className="option-radio">
            <input
              type="radio"
              name="pw-layout-mode"
              value="preserve-layout"
              checked={layoutMode === "preserve-layout"}
              onChange={() => setLayoutMode("preserve-layout")}
            />
            Pertahankan Tata Letak Tabel
          </label>
          <label className="option-radio">
            <input
              type="radio"
              name="pw-layout-mode"
              value="editable-flow"
              checked={layoutMode === "editable-flow"}
              onChange={() => setLayoutMode("editable-flow")}
            />
            Prioritaskan Teks Mudah Diedit
          </label>
        </div>

        <div className="sim-bar" aria-label="Uji alur PDF ke Word">
          <span className="sim-caption">Uji alur atau panggil API Rust:</span>
          <div className="sim-buttons">
            <button
              type="button"
              className="btn-chip"
              onClick={() => doc.loadSimulatedFile("pdf")}
            >
              Simulasi File PDF
            </button>
          </div>
        </div>

        {doc.readyDoc ? (
          <DocumentReadyCard
            doc={doc.readyDoc}
            choices={[{ id: "pdf-to-word", label: "Ubah ke Word (.docx)" }]}
            selectedToolId="pdf-to-word"
            actionLabel="Konversi Sekarang"
            onConfirm={() => void doc.submitConversion("pdf-to-word")}
            onCancel={doc.reset}
          />
        ) : (
          <StageFeedback
            stage={doc.stage}
            emptyTitle="Siap menerima berkas PDF"
            emptyDescription="Unggah dokumen .pdf untuk diubah menjadi berkas Word (.docx)."
            onReset={doc.reset}
          />
        )}
      </section>
    </PageShell>
  );
}
