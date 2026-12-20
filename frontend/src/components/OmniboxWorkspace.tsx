import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import {
  createDocumentJob,
  createMediaJob,
  inspectMediaUrl,
  pollJobUntilDone,
} from "../lib/apiClient";
import type { JobRecord, MediaInspectResponse, ToolDefinition } from "../types";

type StageState =
  | { kind: "empty" }
  | { kind: "loading"; title: string; detail: string; progress: number }
  | { kind: "error"; title: string; detail: string }
  | { kind: "media-ready"; info: MediaInspectResponse }
  | {
      kind: "doc-ready";
      fileName: string;
      sizeLabel: string;
      contentBase64: string;
      detectedExt: "pdf" | "docx";
    }
  | { kind: "success"; job: JobRecord };

interface OmniboxWorkspaceProps {
  activeTool: ToolDefinition;
  initialSharedUrl?: string;
  onJobCompleted: (entry: { label: string; mode: string }) => void;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function OmniboxWorkspace({
  activeTool,
  initialSharedUrl,
  onJobCompleted,
}: OmniboxWorkspaceProps) {
  const [urlInput, setUrlInput] = useState(initialSharedUrl ?? "");
  const [mediaFormat, setMediaFormat] = useState<"mp4" | "mp3">("mp4");
  const [selectedDocTool, setSelectedDocTool] = useState("pdf-to-word");
  const [isDragOver, setIsDragOver] = useState(false);
  const [stage, setStage] = useState<StageState>({ kind: "empty" });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isMediaOnly = activeTool.id === "ig-downloader";
  const isDocOnly = activeTool.category === "documents";

  useEffect(() => {
    setStage({ kind: "empty" });
  }, [activeTool.id]);

  useEffect(() => {
    if (initialSharedUrl && initialSharedUrl.startsWith("http")) {
      void runInspectUrl(initialSharedUrl);
    }
    // Run once on initial mount when launched via PWA share target
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runInspectUrl(rawUrl: string) {
    try {
      setStage({
        kind: "loading",
        title: "Memeriksa tautan Instagram",
        detail: "Memvalidasi URL melalui backend Rust...",
        progress: 30,
      });
      const info = await inspectMediaUrl(rawUrl);
      setMediaFormat("mp4");
      setStage({ kind: "media-ready", info });
    } catch (err) {
      setStage({
        kind: "error",
        title: "Tautan tidak dapat diproses",
        detail: err instanceof Error ? err.message : "Terjadi kesalahan.",
      });
    }
  }

  function handleUrlSubmit(event: FormEvent) {
    event.preventDefault();
    void runInspectUrl(urlInput);
  }

  async function handleStartMediaDownload(info: MediaInspectResponse) {
    try {
      setStage({
        kind: "loading",
        title: "Mengirim ke antrean media",
        detail: "Menyiapkan stream di backend...",
        progress: 25,
      });
      const created = await createMediaJob(info.normalizedUrl, mediaFormat);
      const done = await pollJobUntilDone(created.id, (j) => {
        setStage({
          kind: "loading",
          title: "Memproses media",
          detail: `Status: ${j.status} (${j.progress}%)`,
          progress: j.progress,
        });
      });
      onJobCompleted({
        label: done.outputFileName ?? "media-output",
        mode: done.toolId,
      });
      setStage({ kind: "success", job: done });
    } catch (err) {
      setStage({
        kind: "error",
        title: "Gagal memproses tautan",
        detail: err instanceof Error ? err.message : "Terjadi kesalahan.",
      });
    }
  }

  async function handleFileSelected(file: File | undefined) {
    if (!file) return;
    const ext = file.name.toLowerCase().split(".").pop() ?? "";
    if (ext !== "pdf" && ext !== "docx") {
      setStage({
        kind: "error",
        title: "Format belum didukung",
        detail: "Pilih berkas .pdf atau .docx yang valid.",
      });
      return;
    }

    const buf = await file.arrayBuffer();
    const sizeLabel =
      file.size < 1024 * 1024
        ? `${(file.size / 1024).toFixed(1)} KB`
        : `${(file.size / (1024 * 1024)).toFixed(2)} MB`;

    const defaultDocTool =
      ["pdf-to-word", "word-to-pdf", "pdf-compress"].includes(activeTool.id)
        ? activeTool.id
        : ext === "docx"
          ? "word-to-pdf"
          : "pdf-to-word";

    setSelectedDocTool(defaultDocTool);
    setStage({
      kind: "doc-ready",
      fileName: file.name,
      sizeLabel,
      contentBase64: arrayBufferToBase64(buf),
      detectedExt: ext,
    });
  }

  async function handleStartDocConversion(
    docState: Extract<StageState, { kind: "doc-ready" }>
  ) {
    try {
      setStage({
        kind: "loading",
        title: "Mengunggah dan mengantrekan berkas",
        detail: "Validasi magic bytes di backend Rust...",
        progress: 25,
      });
      const created = await createDocumentJob(
        selectedDocTool,
        docState.fileName,
        docState.contentBase64
      );
      const done = await pollJobUntilDone(created.id, (j) => {
        setStage({
          kind: "loading",
          title: "Mengonversi dokumen",
          detail: `Status: ${j.status} (${j.progress}%)`,
          progress: j.progress,
        });
      });
      onJobCompleted({
        label: done.outputFileName ?? docState.fileName,
        mode: done.toolId,
      });
      setStage({ kind: "success", job: done });
    } catch (err) {
      setStage({
        kind: "error",
        title: "Gagal mengonversi dokumen",
        detail: err instanceof Error ? err.message : "Terjadi kesalahan.",
      });
    }
  }

  function runSimulation(sim: "ig-public" | "ig-private" | "doc-pdf" | "doc-docx") {
    if (sim === "ig-public") {
      const sample = "https://www.instagram.com/reel/ContohPublik123/";
      setUrlInput(sample);
      void runInspectUrl(sample);
    } else if (sim === "ig-private") {
      const sample = "https://www.instagram.com/reel/private-account-sample/";
      setUrlInput(sample);
      void runInspectUrl(sample);
    } else if (sim === "doc-pdf") {
      const sampleBytes = new TextEncoder().encode("%PDF-1.7 Sample document content\n");
      setSelectedDocTool("pdf-to-word");
      setStage({
        kind: "doc-ready",
        fileName: "Laporan-Proyek-Contoh.pdf",
        sizeLabel: "34 B (Simulasi)",
        contentBase64: arrayBufferToBase64(sampleBytes.buffer),
        detectedExt: "pdf",
      });
    } else {
      const sampleZip = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]);
      setSelectedDocTool("word-to-pdf");
      setStage({
        kind: "doc-ready",
        fileName: "Draf-Proposal-Contoh.docx",
        sizeLabel: "8 B (Simulasi)",
        contentBase64: arrayBufferToBase64(sampleZip.buffer),
        detectedExt: "docx",
      });
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragOver(false);
    const file = event.dataTransfer.files?.[0];
    void handleFileSelected(file);
  }

  return (
    <>
      <div className="tool-head">
        <div className="tool-meta-row">
          <span className="badge-initial">{activeTool.initial}</span>
          <span
            className={`tag-env ${activeTool.execution === "browser" ? "tag-local" : "tag-worker"}`}
          >
            {activeTool.subtitle}
          </span>
          <span className="mono format-tag">{activeTool.formats.join(" · ")}</span>
        </div>
        <h1>{activeTool.title}</h1>
        <p>{activeTool.description}</p>
      </div>

      <section className="omnibox-card" aria-label="Area pemrosesan alat aktif">
        {!isDocOnly && (
          <form onSubmit={handleUrlSubmit}>
            <label htmlFor="url-input" className="field-label">
              Tempel tautan Instagram publik (Reels, Video, atau Post)
            </label>
            <div className="url-input-row">
              <input
                id="url-input"
                type="url"
                className="text-input mono-input"
                placeholder="https://www.instagram.com/reel/..."
                autoComplete="off"
                inputMode="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
              />
              <button type="submit" id="detect-url-btn" className="btn-primary">
                Deteksi Tautan
              </button>
            </div>
          </form>
        )}

        {!isMediaOnly && (
          <div
            className={`dropzone${isDragOver ? " is-dragover" : ""}`}
            tabIndex={0}
            role="region"
            aria-label="Area unggah berkas dokumen"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              id="file-input"
              type="file"
              className="sr-only"
              accept=".pdf,.docx"
              onChange={(e) => {
                void handleFileSelected(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <div className="dropzone-content">
              <div>
                <p className="dropzone-title">
                  Jatuhkan berkas ke sini, atau pilih dari perangkat
                </p>
                <p className="dropzone-meta">
                  Mendukung <span className="mono">.pdf</span> dan{" "}
                  <span className="mono">.docx</span> (Batas awal{" "}
                  <span className="mono">25 MB</span> [Kebijakan Awal])
                </p>
              </div>
              <button
                type="button"
                id="pick-file-btn"
                className="btn-secondary"
                onClick={() => fileInputRef.current?.click()}
              >
                Pilih Berkas
              </button>
            </div>
          </div>
        )}

        <div className="sim-bar" aria-label="Uji alur antarmuka">
          <span className="sim-caption">Uji alur atau panggil API Rust:</span>
          <div className="sim-buttons">
            <button
              type="button"
              className="btn-chip"
              onClick={() => runSimulation("ig-public")}
            >
              Simulasi Link Reels
            </button>
            <button
              type="button"
              className="btn-chip"
              onClick={() => runSimulation("ig-private")}
            >
              Simulasi Link Privat (Error)
            </button>
            <button
              type="button"
              className="btn-chip"
              onClick={() => runSimulation("doc-pdf")}
            >
              Simulasi File PDF
            </button>
            <button
              type="button"
              className="btn-chip"
              onClick={() => runSimulation("doc-docx")}
            >
              Simulasi File Word
            </button>
          </div>
        </div>

        <div aria-live="polite">
          {stage.kind === "empty" && (
            <div className="state-box state-empty">
              <p className="state-heading">Siap menerima tautan atau berkas</p>
              <p className="state-desc">
                Pilih alat dari kartu menu di samping, tempel tautan Instagram publik, atau pilih berkas PDF/Word.
              </p>
            </div>
          )}

          {stage.kind === "loading" && (
            <div className="state-box state-loading">
              <p className="state-heading">{stage.title}</p>
              <p className="state-desc">{stage.detail}</p>
              <div
                className="progress-track"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={stage.progress}
              >
                <div className="progress-fill" style={{ width: `${stage.progress}%` }} />
              </div>
            </div>
          )}

          {stage.kind === "error" && (
            <div className="state-box state-error" role="alert">
              <p className="state-heading">{stage.title}</p>
              <p className="state-desc">{stage.detail}</p>
              <div className="state-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setStage({ kind: "empty" })}
                >
                  Atur Ulang
                </button>
              </div>
            </div>
          )}

          {stage.kind === "media-ready" && (
            <div className="state-box state-ready">
              <div className="result-grid">
                <div className="media-preview-box">
                  <span>[Pratinjau Media]</span>
                  <span className="mono">Instagram Publik</span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p className="state-heading">Tautan terdeteksi dan siap diproses</p>
                  <p className="state-desc mono">{stage.info.normalizedUrl}</p>
                  <p className="state-desc" style={{ marginTop: "0.35rem" }}>
                    {stage.info.notice}
                  </p>
                  <div className="action-options" role="radiogroup" aria-label="Pilih format media">
                    {stage.info.formats.map((opt) => (
                      <label key={opt.id} className="option-radio">
                        <input
                          type="radio"
                          name="media-format"
                          value={opt.id}
                          checked={mediaFormat === opt.id}
                          onChange={() => setMediaFormat(opt.id)}
                        />
                        {opt.label}
                      </label>
                    ))}
                  </div>
                  <div className="state-actions">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => void handleStartMediaDownload(stage.info)}
                    >
                      Siapkan Unduhan
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setStage({ kind: "empty" })}
                    >
                      Batal
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {stage.kind === "doc-ready" && (
            <div className="state-box state-ready">
              <p className="state-heading">Berkas siap diproses: {stage.fileName}</p>
              <p className="state-desc">
                Ukuran: <span className="mono">{stage.sizeLabel}</span>
              </p>
              <div className="action-options" role="radiogroup" aria-label="Pilih aksi dokumen">
                {(stage.detectedExt === "docx"
                  ? [{ id: "word-to-pdf", label: "Ekspor ke PDF (.pdf)" }]
                  : [
                      { id: "pdf-to-word", label: "Ubah ke Word (.docx)" },
                      { id: "pdf-compress", label: "Kompres Ukuran PDF" },
                    ]
                ).map((choice) => (
                  <label key={choice.id} className="option-radio">
                    <input
                      type="radio"
                      name="doc-tool"
                      value={choice.id}
                      checked={selectedDocTool === choice.id}
                      onChange={() => setSelectedDocTool(choice.id)}
                    />
                    {choice.label}
                  </label>
                ))}
              </div>
              <div className="state-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => void handleStartDocConversion(stage)}
                >
                  Konversi Sekarang
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setStage({ kind: "empty" })}
                >
                  Pilih Ulang
                </button>
              </div>
            </div>
          )}

          {stage.kind === "success" && (
            <div className="state-box state-success">
              <p className="state-heading">Pemrosesan selesai</p>
              <p className="state-desc">
                Berkas <span className="mono">{stage.job.outputFileName}</span> siap diunduh dan akan terhapus otomatis dari server.
              </p>
              <div className="state-actions">
                <a
                  className="btn-primary"
                  href={stage.job.downloadUrl || "#"}
                  download={stage.job.outputFileName}
                >
                  Unduh {stage.job.outputFileName}
                </a>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setStage({ kind: "empty" })}
                >
                  Proses Item Lain
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
