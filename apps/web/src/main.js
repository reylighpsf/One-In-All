import { fetchToolsCatalog } from "./lib/api-client.js";
import { renderSidebarCards } from "./components/sidebar.js";
import { createWorkspaceController } from "./components/omnibox.js";

const FALLBACK_TOOLS = [
  { id: "omnibox", initial: "ALL", title: "Input Pintar", subtitle: "Deteksi URL & File", description: "Tempel tautan Instagram publik atau jatuhkan berkas PDF dan Word ke satu kotak kerja.", category: "workspace", execution: "browser", formats: [".pdf", ".docx", "URL IG"] },
  { id: "pdf-to-word", initial: "PW", title: "PDF ke Word", subtitle: "Server Worker", description: "Ubah berkas PDF menjadi dokumen Word (.docx) yang siap disunting ulang.", category: "documents", execution: "worker", formats: [".pdf -> .docx"] },
  { id: "word-to-pdf", initial: "WP", title: "Word ke PDF", subtitle: "Server Worker", description: "Ekspor dokumen Word (.docx) menjadi PDF siap cetak.", category: "documents", execution: "worker", formats: [".docx -> .pdf"] },
  { id: "pdf-merge-split", initial: "GP", title: "Gabung & Pisah PDF", subtitle: "Di Browser", description: "Gabungkan atau ambil halaman tertentu langsung di browser tanpa unggah ke server.", category: "documents", execution: "browser", formats: ["PDF"] },
  { id: "pdf-compress", initial: "KP", title: "Kompres PDF", subtitle: "Server Worker", description: "Perkecil ukuran berkas PDF agar lolos batas unggah.", category: "documents", execution: "worker", formats: ["PDF"] },
  { id: "ig-downloader", initial: "IG", title: "Video & Reels IG", subtitle: "Link Akun Publik", description: "Ambil video, Reels, atau audio MP3 dari tautan postingan Instagram publik.", category: "media", execution: "worker", formats: ["MP4", "MP3", "JPG"] },
  { id: "office-to-pdf", initial: "XL", title: "Excel / PPT ke PDF", subtitle: "Segera Hadir", description: "Ekspansi Tahap 2.", category: "planned", execution: "planned", formats: [".xlsx", ".pptx"] },
  { id: "social-expand", initial: "TK", title: "TikTok & X", subtitle: "Segera Hadir", description: "Ekspansi Tahap 2.", category: "planned", execution: "planned", formats: ["MP4", "MP3"] },
  { id: "ocr-extract", initial: "OCR", title: "Ekstrak Teks OCR", subtitle: "Segera Hadir", description: "Ekspansi Tahap 2.", category: "planned", execution: "planned", formats: [".png", ".jpg"] },
];

const root = document.documentElement;
const themeToggle = document.getElementById("theme-toggle");
const themeLabel = document.getElementById("theme-label");
const collapseBtn = document.getElementById("desktop-collapse-btn");
const collapseSymbol = document.getElementById("collapse-symbol");
const mobileMenuBtn = document.getElementById("mobile-menu-btn");
const mobileDrawerClose = document.getElementById("mobile-drawer-close");
const sidebar = document.getElementById("app-sidebar");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");
const sidebarGroups = document.getElementById("sidebar-groups");
const historyBody = document.getElementById("history-body");
const clearHistoryBtn = document.getElementById("clear-history-btn");

let toolsCatalog = FALLBACK_TOOLS;
let activeToolId = "omnibox";
const sessionHistory = [];

function applyTheme(theme) {
  root.setAttribute("data-theme", theme);
  const isDark = theme === "dark";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.setAttribute("aria-label", isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap");
  themeLabel.textContent = isDark ? "Mode Terang" : "Mode Gelap";
  try {
    localStorage.setItem("oneinall-theme", theme);
  } catch (_) {
    // Ignore storage block
  }
}

themeToggle.addEventListener("click", () => {
  applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
});

collapseBtn.addEventListener("click", () => {
  const collapsed = sidebar.classList.toggle("is-collapsed");
  collapseBtn.setAttribute("aria-expanded", String(!collapsed));
  collapseSymbol.textContent = collapsed ? ">>" : "<<";
});

function setMobileDrawer(open) {
  sidebar.classList.toggle("is-drawer-open", open);
  sidebarBackdrop.hidden = !open;
  mobileMenuBtn.setAttribute("aria-expanded", String(open));
  if (open) {
    mobileDrawerClose.focus();
  }
}

mobileMenuBtn.addEventListener("click", () => {
  const isOpen = mobileMenuBtn.getAttribute("aria-expanded") === "true";
  setMobileDrawer(!isOpen);
});

mobileDrawerClose.addEventListener("click", () => {
  setMobileDrawer(false);
  mobileMenuBtn.focus();
});

sidebarBackdrop.addEventListener("click", () => {
  setMobileDrawer(false);
  mobileMenuBtn.focus();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobileMenuBtn.getAttribute("aria-expanded") === "true") {
    setMobileDrawer(false);
    mobileMenuBtn.focus();
  }
});

function renderHistory() {
  if (sessionHistory.length === 0) {
    clearHistoryBtn.hidden = true;
    historyBody.className = "history-empty";
    historyBody.innerHTML = "<p>Belum ada berkas atau media yang diproses di sesi ini. Hasil sementara hanya tersimpan di browser Anda.</p>";
    return;
  }
  clearHistoryBtn.hidden = false;
  historyBody.className = "";
  historyBody.innerHTML = `<ul class="history-list">${sessionHistory
    .map(
      (item) => `<li class="history-item"><span><strong>${item.label}</strong> (${item.mode})</span><span class="mono">${item.time}</span></li>`
    )
    .join("")}</ul>`;
}

clearHistoryBtn.addEventListener("click", () => {
  sessionHistory.length = 0;
  renderHistory();
});

const workspace = createWorkspaceController({
  onComplete: (entry) => {
    sessionHistory.unshift({
      ...entry,
      time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
    });
    renderHistory();
  },
});

function selectTool(toolId) {
  const found = toolsCatalog.find((t) => t.id === toolId) || toolsCatalog[0];
  activeToolId = found.id;

  document.getElementById("active-tool-initial").textContent = found.initial;
  const envBadge = document.getElementById("active-tool-env");
  envBadge.textContent = found.subtitle;
  envBadge.className = `tag-env ${found.execution === "browser" ? "tag-local" : "tag-worker"}`;
  document.getElementById("active-tool-formats").textContent = found.formats.join(" · ");
  document.getElementById("active-tool-title").textContent = found.title;
  document.getElementById("active-tool-desc").textContent = found.description;

  renderSidebarCards(sidebarGroups, toolsCatalog, activeToolId, (nextId) => {
    selectTool(nextId);
    if (mobileMenuBtn.getAttribute("aria-expanded") === "true") {
      setMobileDrawer(false);
    }
  });

  workspace.setToolContext(found);
}

document.querySelectorAll("[data-jump-tool]").forEach((btn) => {
  btn.addEventListener("click", () => selectTool(btn.dataset.jumpTool));
});

document.querySelectorAll("[data-sim]").forEach((btn) => {
  btn.addEventListener("click", () => workspace.runSimulation(btn.dataset.sim));
});

async function bootstrap() {
  try {
    const saved = localStorage.getItem("oneinall-theme");
    if (saved === "dark" || saved === "light") applyTheme(saved);
  } catch (_) {
    // Keep light default
  }

  try {
    const data = await fetchToolsCatalog();
    if (Array.isArray(data.tools) && data.tools.length > 0) {
      toolsCatalog = data.tools;
    }
  } catch (_) {
    // Use fallback catalog if API not reachable
  }

  const params = new URLSearchParams(window.location.search);
  const sharedUrl = params.get("url") || params.get("text");
  const initialTool = params.get("tool") || (sharedUrl ? "ig-downloader" : "omnibox");
  selectTool(initialTool);

  if (sharedUrl && sharedUrl.startsWith("http")) {
    document.getElementById("url-input").value = sharedUrl;
    void workspace.inspectUrl(sharedUrl);
  }
}

void bootstrap();
