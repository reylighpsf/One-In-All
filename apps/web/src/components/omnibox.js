import {
  createDocumentJob,
  createMediaJob,
  inspectMediaUrl,
  pollJobUntilDone,
} from "../lib/api-client.js";

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function createWorkspaceController({ onComplete }) {
  const linkForm = document.getElementById("link-form");
  const urlInput = document.getElementById("url-input");
  const dropzone = document.getElementById("dropzone");
  const fileInput = document.getElementById("file-input");
  const pickFileBtn = document.getElementById("pick-file-btn");
  const stage = document.getElementById("workspace-stage");

  let activeTool = null;

  function renderEmpty() {
    stage.innerHTML = `
      <div class="state-box state-empty">
        <p class="state-heading">Siap menerima tautan atau berkas</p>
        <p class="state-desc">
          Pilih alat dari kartu menu di samping, tempel tautan Instagram publik, atau pilih berkas PDF/Word.
        </p>
      </div>
    `;
  }

  function renderLoading(title, detail, progressPct) {
    stage.innerHTML = `
      <div class="state-box state-loading">
        <p class="state-heading">${escapeHtml(title)}</p>
        <p class="state-desc">${escapeHtml(detail)}</p>
        <div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progressPct}">
          <div class="progress-fill" style="width: ${progressPct}%"></div>
        </div>
      </div>
    `;
  }

  function renderError(title, detail) {
    stage.innerHTML = `
      <div class="state-box state-error" role="alert">
        <p class="state-heading">${escapeHtml(title)}</p>
        <p class="state-desc">${escapeHtml(detail)}</p>
        <div class="state-actions">
          <button type="button" class="btn-secondary" id="stage-reset-btn">Atur Ulang</button>
        </div>
      </div>
    `;
    document.getElementById("stage-reset-btn").addEventListener("click", renderEmpty);
  }

  function renderSuccess(job) {
    onComplete({ label: job.outputFileName, mode: job.toolId });
    stage.innerHTML = `
      <div class="state-box state-success">
        <p class="state-heading">Pemrosesan selesai</p>
        <p class="state-desc">
          Berkas <span class="mono">${escapeHtml(job.outputFileName)}</span> siap diunduh dan akan terhapus otomatis dari server.
        </p>
        <div class="state-actions">
          <a class="btn-primary" href="${escapeHtml(job.downloadUrl || "#")}" download="${escapeHtml(job.outputFileName)}" style="text-decoration:none;">
            Unduh ${escapeHtml(job.outputFileName)}
          </a>
          <button type="button" class="btn-secondary" id="stage-again-btn">Proses Item Lain</button>
        </div>
      </div>
    `;
    document.getElementById("stage-again-btn").addEventListener("click", renderEmpty);
  }

  function renderMediaReady(info) {
    stage.innerHTML = `
      <div class="state-box state-ready">
        <div class="result-grid">
          <div class="media-preview-box">
            <span>[Pratinjau Media]</span>
            <span class="mono">Instagram Publik</span>
          </div>
          <div style="flex:1; min-width:0;">
            <p class="state-heading">Tautan terdeteksi dan siap diproses</p>
            <p class="state-desc mono">${escapeHtml(info.normalizedUrl)}</p>
            <p class="state-desc" style="margin-top:0.35rem;">${escapeHtml(info.notice)}</p>
            <div class="action-options" role="radiogroup" aria-label="Pilih format media">
              <label class="option-radio">
                <input type="radio" name="media-format" value="mp4" checked> Video MP4 (Kualitas Asli)
              </label>
              <label class="option-radio">
                <input type="radio" name="media-format" value="mp3"> Audio MP3 Saja
              </label>
            </div>
            <div class="state-actions">
              <button type="button" class="btn-primary" id="run-media-btn">Siapkan Unduhan</button>
              <button type="button" class="btn-secondary" id="cancel-media-btn">Batal</button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById("cancel-media-btn").addEventListener("click", renderEmpty);
    document.getElementById("run-media-btn").addEventListener("click", async () => {
      const format = document.querySelector('input[name="media-format"]:checked').value;
      try {
        renderLoading("Mengirim ke antrean media", "Menyiapkan stream di worker...", 25);
        const created = await createMediaJob(info.normalizedUrl, format);
        const done = await pollJobUntilDone(created.id, (j) => {
          renderLoading("Memproses media", `Status: ${j.status} (${j.progress}%)`, j.progress);
        });
        renderSuccess(done);
      } catch (err) {
        renderError("Gagal memproses tautan", err.message);
      }
    });
  }

  function renderDocumentReady(fileName, sizeLabel, contentBase64, detectedExt) {
    const defaultTool =
      activeTool && ["pdf-to-word", "word-to-pdf", "pdf-compress", "pdf-merge-split"].includes(activeTool.id)
        ? activeTool.id
        : detectedExt === "docx"
          ? "word-to-pdf"
          : "pdf-to-word";

    const choices =
      detectedExt === "docx"
        ? [{ id: "word-to-pdf", label: "Ekspor ke PDF (.pdf)" }]
        : [
            { id: "pdf-to-word", label: "Ubah ke Word (.docx)" },
            { id: "pdf-compress", label: "Kompres Ukuran PDF" },
          ];

    const radioHtml = choices
      .map(
        (c) => `
          <label class="option-radio">
            <input type="radio" name="doc-tool" value="${c.id}" ${c.id === defaultTool || choices.length === 1 ? "checked" : ""}>
            ${escapeHtml(c.label)}
          </label>
        `
      )
      .join("");

    stage.innerHTML = `
      <div class="state-box state-ready">
        <p class="state-heading">Berkas siap diproses: ${escapeHtml(fileName)}</p>
        <p class="state-desc">Ukuran: <span class="mono">${escapeHtml(sizeLabel)}</span></p>
        <div class="action-options" role="radiogroup" aria-label="Pilih aksi dokumen">${radioHtml}</div>
        <div class="state-actions">
          <button type="button" class="btn-primary" id="run-doc-btn">Konversi Sekarang</button>
          <button type="button" class="btn-secondary" id="cancel-doc-btn">Pilih Ulang</button>
        </div>
      </div>
    `;

    document.getElementById("cancel-doc-btn").addEventListener("click", renderEmpty);
    document.getElementById("run-doc-btn").addEventListener("click", async () => {
      const toolId = document.querySelector('input[name="doc-tool"]:checked').value;
      try {
        renderLoading("Mengunggah dan mengantrekan berkas", "Validasi magic bytes di API...", 25);
        const created = await createDocumentJob(toolId, fileName, contentBase64);
        const done = await pollJobUntilDone(created.id, (j) => {
          renderLoading("Mengonversi dokumen", `Status: ${j.status} (${j.progress}%)`, j.progress);
        });
        renderSuccess(done);
      } catch (err) {
        renderError("Gagal mengonversi dokumen", err.message);
      }
    });
  }

  async function inspectUrl(rawUrl) {
    try {
      renderLoading("Memeriksa tautan Instagram", "Memvalidasi URL melalui API...", 30);
      const info = await inspectMediaUrl(rawUrl);
      renderMediaReady(info);
    } catch (err) {
      renderError("Tautan tidak dapat diproses", err.message);
    }
  }

  linkForm.addEventListener("submit", (event) => {
    event.preventDefault();
    void inspectUrl(urlInput.value);
  });

  pickFileBtn.addEventListener("click", () => fileInput.click());

  async function processLocalFile(file) {
    if (!file) return;
    const ext = file.name.toLowerCase().split(".").pop() || "";
    if (ext !== "pdf" && ext !== "docx") {
      renderError("Format belum didukung", "Pilih berkas .pdf atau .docx yang valid.");
      return;
    }
    const buf = await file.arrayBuffer();
    const sizeLabel =
      file.size < 1024 * 1024
        ? `${(file.size / 1024).toFixed(1)} KB`
        : `${(file.size / (1024 * 1024)).toFixed(2)} MB`;
    renderDocumentReady(file.name, sizeLabel, arrayBufferToBase64(buf), ext);
  }

  fileInput.addEventListener("change", (event) => {
    const file = event.target.files && event.target.files[0];
    void processLocalFile(file);
    fileInput.value = "";
  });

  dropzone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropzone.classList.add("is-dragover");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
  dropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropzone.classList.remove("is-dragover");
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    void processLocalFile(file);
  });

  function runSimulation(simType) {
    if (simType === "ig-public") {
      urlInput.value = "https://www.instagram.com/reel/ContohPublik123/";
      void inspectUrl(urlInput.value);
    } else if (simType === "ig-private") {
      urlInput.value = "https://www.instagram.com/reel/private-account-sample/";
      void inspectUrl(urlInput.value);
    } else if (simType === "doc-pdf") {
      const sampleBytes = new TextEncoder().encode("%PDF-1.7 Sample document content\n");
      renderDocumentReady("Laporan-Proyek-Contoh.pdf", "34 B (Simulasi)", arrayBufferToBase64(sampleBytes.buffer), "pdf");
    } else if (simType === "doc-docx") {
      const sampleZip = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]);
      renderDocumentReady("Draf-Proposal-Contoh.docx", "8 B (Simulasi)", arrayBufferToBase64(sampleZip.buffer), "docx");
    }
  }

  function setToolContext(tool) {
    activeTool = tool;
    const isMediaOnly = tool.id === "ig-downloader";
    const isDocOnly = tool.category === "documents";

    linkForm.classList.toggle("hidden", isDocOnly);
    dropzone.classList.toggle("hidden", isMediaOnly);
    renderEmpty();
  }

  return { setToolContext, runSimulation, inspectUrl };
}
