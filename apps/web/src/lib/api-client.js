export async function fetchToolsCatalog() {
  const res = await fetch("/api/tools");
  if (!res.ok) throw new Error("Gagal memuat katalog alat.");
  return res.json();
}

export async function inspectMediaUrl(url) {
  const res = await fetch("/api/media/inspect", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Gagal memeriksa tautan.");
  }
  return data;
}

export async function createMediaJob(url, format) {
  const res = await fetch("/api/media/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, format }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal membuat antrean media.");
  return data.job;
}

export async function createDocumentJob(toolId, fileName, contentBase64) {
  const res = await fetch("/api/documents/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ toolId, fileName, contentBase64 }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Gagal mengirim berkas dokumen.");
  return data.job;
}

export async function pollJobUntilDone(jobId, onProgress) {
  for (let attempt = 0; attempt < 25; attempt++) {
    const res = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Gagal memeriksa status antrean.");
    const job = data.job;
    if (onProgress) onProgress(job);
    if (job.status === "completed") return job;
    if (job.status === "failed") throw new Error(job.errorMessage || "Pemrosesan gagal.");
    await new Promise((r) => setTimeout(r, 90));
  }
  throw new Error("Waktu tunggu pemrosesan habis.");
}
