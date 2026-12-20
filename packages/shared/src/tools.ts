export type ExecutionEnv = "browser" | "worker" | "planned";

export type ToolCategory = "workspace" | "documents" | "media" | "planned";

export interface ToolDefinition {
  id: string;
  initial: string;
  title: string;
  subtitle: string;
  description: string;
  category: ToolCategory;
  execution: ExecutionEnv;
  formats: string[];
  acceptedExtensions?: string[];
}

export const MAX_FREE_FILE_BYTES = 25 * 1024 * 1024;
export const DEFAULT_RETENTION_MINUTES = 20;

export const TOOL_CATALOG: ToolDefinition[] = [
  {
    id: "omnibox",
    initial: "ALL",
    title: "Input Pintar",
    subtitle: "Deteksi URL & File",
    description: "Tempel tautan Instagram publik atau jatuhkan berkas PDF/Word ke satu kotak input.",
    category: "workspace",
    execution: "browser",
    formats: [".pdf", ".docx", "URL IG"],
    acceptedExtensions: ["pdf", "docx"],
  },
  {
    id: "pdf-to-word",
    initial: "PW",
    title: "PDF ke Word",
    subtitle: "Server Worker",
    description: "Ubah berkas PDF menjadi dokumen Word (.docx) yang siap disunting ulang.",
    category: "documents",
    execution: "worker",
    formats: [".pdf -> .docx"],
    acceptedExtensions: ["pdf"],
  },
  {
    id: "word-to-pdf",
    initial: "WP",
    title: "Word ke PDF",
    subtitle: "Server Worker",
    description: "Ekspor dokumen Word (.docx) menjadi PDF siap cetak dengan tata letak terjaga.",
    category: "documents",
    execution: "worker",
    formats: [".docx -> .pdf"],
    acceptedExtensions: ["docx"],
  },
  {
    id: "pdf-merge-split",
    initial: "GP",
    title: "Gabung & Pisah PDF",
    subtitle: "Di Browser",
    description: "Gabungkan atau ambil halaman tertentu langsung di browser tanpa unggah ke server.",
    category: "documents",
    execution: "browser",
    formats: ["PDF"],
    acceptedExtensions: ["pdf"],
  },
  {
    id: "pdf-compress",
    initial: "KP",
    title: "Kompres PDF",
    subtitle: "Server Worker",
    description: "Perkecil ukuran berkas PDF agar lolos batas unggah formulir atau email.",
    category: "documents",
    execution: "worker",
    formats: ["PDF"],
    acceptedExtensions: ["pdf"],
  },
  {
    id: "ig-downloader",
    initial: "IG",
    title: "Video & Reels IG",
    subtitle: "Link Akun Publik",
    description: "Ambil video, Reels, atau audio MP3 dari tautan postingan Instagram publik.",
    category: "media",
    execution: "worker",
    formats: ["MP4", "MP3", "JPG"],
  },
  {
    id: "office-to-pdf",
    initial: "XL",
    title: "Excel / PPT ke PDF",
    subtitle: "Segera Hadir",
    description: "Konversi spreadsheet dan presentasi ke PDF pada rilis Tahap 2.",
    category: "planned",
    execution: "planned",
    formats: [".xlsx", ".pptx"],
  },
  {
    id: "social-expand",
    initial: "TK",
    title: "TikTok & X",
    subtitle: "Segera Hadir",
    description: "Ekspansi extractor media modular untuk platform video publik tambahan.",
    category: "planned",
    execution: "planned",
    formats: ["MP4", "MP3"],
  },
  {
    id: "ocr-extract",
    initial: "OCR",
    title: "Ekstrak Teks OCR",
    subtitle: "Segera Hadir",
    description: "Pengenalan teks dari gambar dan hasil scan dokumen pada rilis Tahap 2.",
    category: "planned",
    execution: "planned",
    formats: [".png", ".jpg", ".pdf"],
  },
];
