import { useState } from "react";
import { createMediaJob, inspectMediaUrl, pollJobUntilDone } from "../lib/apiClient";
import type { StageState } from "../lib/fileHelpers";
import type { MediaInspectResponse } from "../types";

export function useMediaJob(onJobCompleted: (entry: { label: string; mode: string }) => void) {
  const [mediaInfo, setMediaInfo] = useState<MediaInspectResponse | null>(null);
  const [mediaFormat, setMediaFormat] = useState<"mp4" | "mp3">("mp4");
  const [stage, setStage] = useState<StageState>({ kind: "empty" });

  function reset() {
    setMediaInfo(null);
    setStage({ kind: "empty" });
  }

  async function inspectUrl(rawUrl: string) {
    try {
      setMediaInfo(null);
      setStage({
        kind: "loading",
        title: "Memeriksa tautan Instagram",
        detail: "Memvalidasi URL melalui backend Rust...",
        progress: 30,
      });
      const info = await inspectMediaUrl(rawUrl);
      setMediaFormat("mp4");
      setMediaInfo(info);
      setStage({ kind: "empty" });
    } catch (err) {
      setMediaInfo(null);
      setStage({
        kind: "error",
        title: "Tautan tidak dapat diproses",
        detail: err instanceof Error ? err.message : "Terjadi kesalahan.",
      });
    }
  }

  async function submitDownload() {
    if (!mediaInfo) return;
    try {
      setStage({
        kind: "loading",
        title: "Mengirim ke antrean media",
        detail: "Menyiapkan stream di backend...",
        progress: 25,
      });
      const created = await createMediaJob(mediaInfo.normalizedUrl, mediaFormat);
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
      setMediaInfo(null);
      setStage({ kind: "success", job: done });
    } catch (err) {
      setMediaInfo(null);
      setStage({
        kind: "error",
        title: "Gagal memproses tautan",
        detail: err instanceof Error ? err.message : "Terjadi kesalahan.",
      });
    }
  }

  return {
    mediaInfo,
    mediaFormat,
    setMediaFormat,
    stage,
    reset,
    inspectUrl,
    submitDownload,
  };
}
