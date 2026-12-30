import { useState } from "react";
import { createDocumentJob, pollJobUntilDone } from "../lib/apiClient";
import { arrayBufferToBase64, formatFileSize, type StageState } from "../lib/fileHelpers";

export interface ReadyDocument {
  fileName: string;
  sizeLabel: string;
  contentBase64: string;
  detectedExt: "pdf" | "docx";
}

interface UseDocumentJobOptions {
  allowedExtensions: Array<"pdf" | "docx">;
  defaultToolId: string;
  onJobCompleted: (entry: { label: string; mode: string }) => void;
}

export function useDocumentJob({
  allowedExtensions,
  defaultToolId,
  onJobCompleted,
}: UseDocumentJobOptions) {
  const [selectedToolId, setSelectedToolId] = useState(defaultToolId);
  const [readyDoc, setReadyDoc] = useState<ReadyDocument | null>(null);
  const [stage, setStage] = useState<StageState>({ kind: "empty" });

  function reset() {
    setReadyDoc(null);
    setStage({ kind: "empty" });
  }

  async function selectFile(file: File | undefined) {
    if (!file) return;
    const ext = file.name.toLowerCase().split(".").pop() ?? "";
    if (!allowedExtensions.includes(ext as "pdf" | "docx")) {
      const allowedText = allowedExtensions.map((e) => `.${e}`).join(" atau ");
      setReadyDoc(null);
      setStage({
        kind: "error",
        title: "Format belum didukung",
        detail: `Pilih berkas ${allowedText} yang valid.`,
      });
      return;
    }

    const buf = await file.arrayBuffer();
    const detectedExt = ext as "pdf" | "docx";
    const resolvedTool =
      allowedExtensions.length > 1
        ? detectedExt === "docx"
          ? "word-to-pdf"
          : "pdf-to-word"
        : defaultToolId;

    setSelectedToolId(resolvedTool);
    setStage({ kind: "empty" });
    setReadyDoc({
      fileName: file.name,
      sizeLabel: formatFileSize(file.size),
      contentBase64: arrayBufferToBase64(buf),
      detectedExt,
    });
  }

  async function submitConversion(toolIdOverride?: string) {
    if (!readyDoc) return;
    const targetTool = toolIdOverride ?? selectedToolId;
    try {
      setStage({
        kind: "loading",
        title: "Mengunggah dan mengantrekan berkas",
        detail: "Validasi magic bytes di backend Rust...",
        progress: 25,
      });
      const created = await createDocumentJob(
        targetTool,
        readyDoc.fileName,
        readyDoc.contentBase64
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
        label: done.outputFileName ?? readyDoc.fileName,
        mode: done.toolId,
      });
      setReadyDoc(null);
      setStage({ kind: "success", job: done });
    } catch (err) {
      setReadyDoc(null);
      setStage({
        kind: "error",
        title: "Gagal mengonversi dokumen",
        detail: err instanceof Error ? err.message : "Terjadi kesalahan.",
      });
    }
  }

  return {
    selectedToolId,
    setSelectedToolId,
    readyDoc,
    stage,
    reset,
    selectFile,
    submitConversion,
  };
}
