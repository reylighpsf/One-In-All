import type { JobRecord, MediaInspectResponse, ToolDefinition } from "../types";

export async function fetchToolsCatalog(): Promise<ToolDefinition[]> {
  const res = await fetch("/api/tools");
  if (!res.ok) throw new Error("Gagal memuat katalog alat.");
  const data = (await res.json()) as { tools?: ToolDefinition[] };
  return data.tools ?? [];
}

export async function inspectMediaUrl(url: string): Promise<MediaInspectResponse> {
  const res = await fetch("/api/media/inspect", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  const data = (await res.json()) as Partial<MediaInspectResponse> & { message?: string };
  if (!res.ok) {
    throw new Error(data.message || "Gagal memeriksa tautan.");
  }
  return data as MediaInspectResponse;
}

export async function createMediaJob(url: string, format: "mp4" | "mp3"): Promise<JobRecord> {
  const res = await fetch("/api/media/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, format }),
  });
  const data = (await res.json()) as { job?: JobRecord; message?: string };
  if (!res.ok || !data.job) {
    throw new Error(data.message || "Gagal membuat antrean media.");
  }
  return data.job;
}

export async function createDocumentJob(
  toolId: string,
  fileName: string,
  contentBase64: string
): Promise<JobRecord> {
  const res = await fetch("/api/documents/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ toolId, fileName, contentBase64 }),
  });
  const data = (await res.json()) as { job?: JobRecord; message?: string };
  if (!res.ok || !data.job) {
    throw new Error(data.message || "Gagal mengirim berkas dokumen.");
  }
  return data.job;
}

export async function pollJobUntilDone(
  jobId: string,
  onProgress: (job: JobRecord) => void
): Promise<JobRecord> {
  for (let attempt = 0; attempt < 25; attempt++) {
    const res = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`);
    const data = (await res.json()) as { job?: JobRecord; message?: string };
    if (!res.ok || !data.job) {
      throw new Error(data.message || "Gagal memeriksa status antrean.");
    }
    onProgress(data.job);
    if (data.job.status === "completed") return data.job;
    if (data.job.status === "failed") {
      throw new Error(data.job.errorMessage || "Pemrosesan gagal.");
    }
    await new Promise((resolve) => setTimeout(resolve, 90));
  }
  throw new Error("Waktu tunggu pemrosesan habis.");
}
