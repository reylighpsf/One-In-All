use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ExecutionEnv {
    Browser,
    Worker,
    Planned,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ToolCategory {
    Workspace,
    Documents,
    Media,
    Planned,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ToolDefinition {
    pub id: &'static str,
    pub initial: &'static str,
    pub title: &'static str,
    pub subtitle: &'static str,
    pub description: &'static str,
    pub category: ToolCategory,
    pub execution: ExecutionEnv,
    pub formats: &'static [&'static str],
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum JobKind {
    Document,
    Media,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum JobStatus {
    Queued,
    Processing,
    Completed,
    Failed,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct JobRecord {
    pub id: String,
    pub kind: JobKind,
    pub tool_id: String,
    pub status: JobStatus,
    pub progress: u8,
    pub input_label: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub output_file_name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub output_mime: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub download_url: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expires_in_minutes: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error_message: Option<String>,
}

pub fn tool_catalog() -> Vec<ToolDefinition> {
    vec![
        ToolDefinition {
            id: "omnibox",
            initial: "ALL",
            title: "Input Pintar",
            subtitle: "Deteksi URL & File",
            description: "Tempel tautan Instagram publik atau jatuhkan berkas PDF dan Word ke satu kotak input.",
            category: ToolCategory::Workspace,
            execution: ExecutionEnv::Browser,
            formats: &[".pdf", ".docx", "URL IG"],
        },
        ToolDefinition {
            id: "pdf-to-word",
            initial: "PW",
            title: "PDF ke Word",
            subtitle: "Server Worker",
            description: "Ubah berkas PDF menjadi dokumen Word (.docx) yang siap disunting ulang.",
            category: ToolCategory::Documents,
            execution: ExecutionEnv::Worker,
            formats: &[".pdf -> .docx"],
        },
        ToolDefinition {
            id: "word-to-pdf",
            initial: "WP",
            title: "Word ke PDF",
            subtitle: "Server Worker",
            description: "Ekspor dokumen Word (.docx) menjadi PDF siap cetak dengan tata letak terjaga.",
            category: ToolCategory::Documents,
            execution: ExecutionEnv::Worker,
            formats: &[".docx -> .pdf"],
        },
        ToolDefinition {
            id: "pdf-merge-split",
            initial: "GP",
            title: "Gabung & Pisah PDF",
            subtitle: "Di Browser",
            description: "Gabungkan atau ambil halaman tertentu langsung di browser tanpa unggah ke server.",
            category: ToolCategory::Documents,
            execution: ExecutionEnv::Browser,
            formats: &["PDF"],
        },
        ToolDefinition {
            id: "pdf-compress",
            initial: "KP",
            title: "Kompres PDF",
            subtitle: "Server Worker",
            description: "Perkecil ukuran berkas PDF agar lolos batas unggah formulir atau email.",
            category: ToolCategory::Documents,
            execution: ExecutionEnv::Worker,
            formats: &["PDF"],
        },
        ToolDefinition {
            id: "ig-downloader",
            initial: "IG",
            title: "Video & Reels IG",
            subtitle: "Link Akun Publik",
            description: "Ambil video, Reels, atau audio MP3 dari tautan postingan Instagram publik.",
            category: ToolCategory::Media,
            execution: ExecutionEnv::Worker,
            formats: &["MP4", "MP3", "JPG"],
        },
        ToolDefinition {
            id: "office-to-pdf",
            initial: "XL",
            title: "Excel / PPT ke PDF",
            subtitle: "Segera Hadir",
            description: "Konversi spreadsheet dan presentasi ke PDF pada rilis Tahap 2.",
            category: ToolCategory::Planned,
            execution: ExecutionEnv::Planned,
            formats: &[".xlsx", ".pptx"],
        },
        ToolDefinition {
            id: "social-expand",
            initial: "TK",
            title: "TikTok & X",
            subtitle: "Segera Hadir",
            description: "Ekspansi extractor media modular untuk platform video publik tambahan.",
            category: ToolCategory::Planned,
            execution: ExecutionEnv::Planned,
            formats: &["MP4", "MP3"],
        },
        ToolDefinition {
            id: "ocr-extract",
            initial: "OCR",
            title: "Ekstrak Teks OCR",
            subtitle: "Segera Hadir",
            description: "Pengenalan teks dari gambar dan hasil scan dokumen pada rilis Tahap 2.",
            category: ToolCategory::Planned,
            execution: ExecutionEnv::Planned,
            formats: &[".png", ".jpg", ".pdf"],
        },
    ]
}
