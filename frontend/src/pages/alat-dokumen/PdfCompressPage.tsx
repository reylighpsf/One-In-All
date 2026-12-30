import { useState } from "react";
import { DocumentReadyCard } from "../../components/workspace/DocumentReadyCard";
import { FileDropzone } from "../../components/workspace/FileDropzone";
import { StageFeedback } from "../../components/workspace/StageFeedback";
import { useDocumentJob } from "../../hooks/useDocumentJob";
import { PageShell } from "../PageShell";
import type { FeaturePageProps } from "../types";

export function PdfCompressPage({
  tool,
  history,
  onClearHistory,
  onJobCompleted,
}: FeaturePageProps) {
  const [qualityPreset, setQualityPreset] = useState<"balanced" | "maximum">("balanced");

  const doc = useDocumentJob({
    allowedExtensions: ["pdf"],
    defaultToolId: "pdf-compress",
    onJobCompleted,
  });

  return (
    <PageShell tool={tool} history={history} onClearHistory={onClearHistory}>
      <section className="omnibox-card" aria-label="Halaman Kompres PDF">
        <FileDropzone
          accept=".pdf"
          title="Jatuhkan berkas PDF untuk dikompres"
          metaText="Khusus format .pdf (Batas awal 25 MB [Kebijakan Awal])"
          buttonLabel="Pilih Berkas PDF"
          onSelectFile={(file) => void doc.selectFile(file)}
        />

        <div className="action-options" role="radiogroup" aria-label="Pilih tingkat kompresi">
          <label className="option-radio">
            <input
              type="radio"
              name="kp-preset"
              value="balanced"
              checked={qualityPreset === "balanced"}
              onChange={() => setQualityPreset("balanced")}
            />
            Seimbang (Teks &amp; Gambar Jelas)
          </label>
          <label className="option-radio">
            <input
              type="radio"
              name="kp-preset"
              value="maximum"
              checked={qualityPreset === "maximum"}
              onChange={() => setQualityPreset("maximum")}
            />
            Ukuran Terkecil
          </label>
        </div>

        <div className="sim-bar" aria-label="Uji alur Kompres PDF">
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
            choices={[{ id: "pdf-compress", label: "Kompres Ukuran PDF" }]}
            selectedToolId="pdf-compress"
            actionLabel="Kompres Sekarang"
            onConfirm={() => void doc.submitConversion("pdf-compress")}
            onCancel={doc.reset}
          />
        ) : (
          <StageFeedback
            stage={doc.stage}
            emptyTitle="Siap menerima berkas PDF"
            emptyDescription="Unggah berkas .pdf untuk mengecilkan ukuran lampiran."
            onReset={doc.reset}
          />
        )}
      </section>
    </PageShell>
  );
}
