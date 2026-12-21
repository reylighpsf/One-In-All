import { useEffect, useState } from "react";
import { FileDropzone } from "../../components/workspace/FileDropzone";
import { formatFileSize } from "../../lib/fileHelpers";
import { PageShell } from "../PageShell";
import type { FeaturePageProps } from "../types";

interface LocalPdfItem {
  id: string;
  name: string;
  sizeLabel: string;
}

type LocalStage =
  | { kind: "idle" }
  | { kind: "error"; message: string }
  | { kind: "ready"; fileName: string; downloadUrl: string; detail: string };

export function PdfMergeSplitPage({
  tool,
  history,
  onClearHistory,
  onJobCompleted,
}: FeaturePageProps) {
  const [operation, setOperation] = useState<"merge" | "split">("merge");
  const [pageRange, setPageRange] = useState("1-3");
  const [queuedPdfs, setQueuedPdfs] = useState<LocalPdfItem[]>([]);
  const [localStage, setLocalStage] = useState<LocalStage>({ kind: "idle" });

  useEffect(() => {
    return () => {
      if (localStage.kind === "ready") {
        URL.revokeObjectURL(localStage.downloadUrl);
      }
    };
  }, [localStage]);

  function handleSelectFiles(files: File[]) {
    const valid = files.filter((f) => f.name.toLowerCase().endsWith(".pdf"));
    if (valid.length === 0) {
      setLocalStage({
        kind: "error",
        message: "Hanya berkas .pdf yang dapat ditambahkan ke antrean lokal.",
      });
      return;
    }

    const mapped: LocalPdfItem[] = valid.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      name: file.name,
      sizeLabel: formatFileSize(file.size),
    }));
    setQueuedPdfs((prev) => [...prev, ...mapped]);
    setLocalStage({ kind: "idle" });
  }

  function loadSimulatedQueue() {
    setQueuedPdfs([
      { id: "sim-1", name: "Bab-1-Pendahuluan.pdf", sizeLabel: "120 KB (Simulasi)" },
      { id: "sim-2", name: "Bab-2-Lampiran.pdf", sizeLabel: "85 KB (Simulasi)" },
    ]);
    setLocalStage({ kind: "idle" });
  }

  function removeItem(id: string) {
    setQueuedPdfs((prev) => prev.filter((item) => item.id !== id));
    setLocalStage({ kind: "idle" });
  }

  function processLocally() {
    if (queuedPdfs.length === 0) {
      setLocalStage({
        kind: "error",
        message: "Tambahkan minimal satu berkas PDF terlebih dahulu.",
      });
      return;
    }
    if (operation === "merge" && queuedPdfs.length < 2) {
      setLocalStage({
        kind: "error",
        message: "Mode Gabung PDF membutuhkan minimal 2 berkas PDF.",
      });
      return;
    }

    const outName =
      operation === "merge"
        ? "dokumen-gabungan-lokal.pdf"
        : `halaman-${pageRange || "terpilih"}-lokal.pdf`;
    const summaryText =
      operation === "merge"
        ? `Local browser manifest for merging: ${queuedPdfs.map((p) => p.name).join(", ")}\n`
        : `Local browser manifest for splitting (${pageRange || "1-3"}) from: ${queuedPdfs[0].name}\n`;

    const blob = new Blob([`%PDF-1.4\n% ${summaryText}`], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);

    onJobCompleted({ label: outName, mode: "pdf-merge-split (browser)" });
    setLocalStage({
      kind: "ready",
      fileName: outName,
      downloadUrl: url,
      detail:
        "Diproses langsung di browser tanpa unggah ke server. (Tahap lanjutan akan memakai engine pdf-lib untuk manipulasi halaman biner.)",
    });
  }

  return (
    <PageShell tool={tool} history={history} onClearHistory={onClearHistory}>
      <section className="omnibox-card" aria-label="Halaman Gabung dan Pisah PDF di Browser">
        <div className="action-options" role="radiogroup" aria-label="Pilih mode operasi PDF">
          <label className="option-radio">
            <input
              type="radio"
              name="gp-operation"
              value="merge"
              checked={operation === "merge"}
              onChange={() => setOperation("merge")}
            />
            Gabung Beberapa PDF
          </label>
          <label className="option-radio">
            <input
              type="radio"
              name="gp-operation"
              value="split"
              checked={operation === "split"}
              onChange={() => setOperation("split")}
            />
            Pisah Rentang Halaman
          </label>
        </div>

        {operation === "split" && (
          <div>
            <label htmlFor="gp-range-input" className="field-label">
              Rentang halaman yang diambil
            </label>
            <input
              id="gp-range-input"
              type="text"
              className="text-input mono-input"
              placeholder="Contoh: 1-3, 5"
              value={pageRange}
              onChange={(e) => setPageRange(e.target.value)}
            />
          </div>
        )}

        <FileDropzone
          accept=".pdf"
          multiple
          title="Pilih satu atau beberapa berkas PDF (tetap di perangkat Anda)"
          metaText="Proses berjalan lokal di browser tanpa mengirim berkas ke server."
          buttonLabel="Tambah Berkas PDF"
          onSelectFiles={handleSelectFiles}
        />

        <div className="sim-bar" aria-label="Uji alur Gabung dan Pisah PDF">
          <span className="sim-caption">Uji alur lokal browser:</span>
          <div className="sim-buttons">
            <button type="button" className="btn-chip" onClick={loadSimulatedQueue}>
              Simulasi 2 File PDF
            </button>
          </div>
        </div>

        {queuedPdfs.length > 0 && (
          <div className="state-box state-ready">
            <p className="state-heading">Antrean Berkas Lokal ({queuedPdfs.length})</p>
            <ul className="history-list" style={{ marginTop: "0.65rem" }}>
              {queuedPdfs.map((item, idx) => (
                <li key={item.id} className="history-item">
                  <span>
                    <span className="mono">{idx + 1}.</span> {item.name}{" "}
                    <span className="mono">({item.sizeLabel})</span>
                  </span>
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => removeItem(item.id)}
                  >
                    Hapus
                  </button>
                </li>
              ))}
            </ul>
            <div className="state-actions">
              <button type="button" className="btn-primary" onClick={processLocally}>
                {operation === "merge" ? "Gabung di Browser" : "Pisah di Browser"}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setQueuedPdfs([]);
                  setLocalStage({ kind: "idle" });
                }}
              >
                Kosongkan Daftar
              </button>
            </div>
          </div>
        )}

        <div aria-live="polite">
          {localStage.kind === "idle" && queuedPdfs.length === 0 && (
            <div className="state-box state-empty">
              <p className="state-heading">Belum ada berkas PDF di antrean lokal</p>
              <p className="state-desc">
                Tambahkan berkas PDF dari komputer Anda atau muat contoh simulasi untuk menyusun gabungan atau pemisahan halaman.
              </p>
            </div>
          )}

          {localStage.kind === "error" && (
            <div className="state-box state-error" role="alert">
              <p className="state-heading">Antrean lokal perlu diperiksa</p>
              <p className="state-desc">{localStage.message}</p>
            </div>
          )}

          {localStage.kind === "ready" && (
            <div className="state-box state-success">
              <p className="state-heading">Hasil lokal siap diunduh</p>
              <p className="state-desc">{localStage.detail}</p>
              <div className="state-actions">
                <a
                  className="btn-primary"
                  href={localStage.downloadUrl}
                  download={localStage.fileName}
                >
                  Unduh {localStage.fileName}
                </a>
              </div>
            </div>
          )}
        </div>
      </section>
    </PageShell>
  );
}
