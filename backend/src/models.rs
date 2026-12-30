use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ExecutionEnv {
    Browser,
    Worker,
    Planned,
}

impl ExecutionEnv {
    pub fn parse_str(value: &str) -> Option<Self> {
        match value {
            "browser" => Some(Self::Browser),
            "worker" => Some(Self::Worker),
            "planned" => Some(Self::Planned),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ToolCategory {
    Workspace,
    Documents,
    Media,
    Planned,
}

impl ToolCategory {
    pub fn parse_str(value: &str) -> Option<Self> {
        match value {
            "workspace" => Some(Self::Workspace),
            "documents" => Some(Self::Documents),
            "media" => Some(Self::Media),
            "planned" => Some(Self::Planned),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ToolDefinition {
    pub id: String,
    pub initial: String,
    pub title: String,
    pub subtitle: String,
    pub description: String,
    pub category: ToolCategory,
    pub execution: ExecutionEnv,
    pub formats: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum JobKind {
    Document,
    Media,
}

impl JobKind {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Document => "document",
            Self::Media => "media",
        }
    }

    pub fn parse_str(value: &str) -> Option<Self> {
        match value {
            "document" => Some(Self::Document),
            "media" => Some(Self::Media),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum JobStatus {
    Queued,
    Processing,
    Completed,
    Failed,
}

impl JobStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Queued => "queued",
            Self::Processing => "processing",
            Self::Completed => "completed",
            Self::Failed => "failed",
        }
    }

    pub fn parse_str(value: &str) -> Option<Self> {
        match value {
            "queued" => Some(Self::Queued),
            "processing" => Some(Self::Processing),
            "completed" => Some(Self::Completed),
            "failed" => Some(Self::Failed),
            _ => None,
        }
    }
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

#[allow(clippy::too_many_arguments)]
fn def(
    id: &str,
    initial: &str,
    title: &str,
    subtitle: &str,
    description: &str,
    category: ToolCategory,
    execution: ExecutionEnv,
    formats: &[&str],
) -> ToolDefinition {
    ToolDefinition {
        id: id.to_string(),
        initial: initial.to_string(),
        title: title.to_string(),
        subtitle: subtitle.to_string(),
        description: description.to_string(),
        category,
        execution,
        formats: formats.iter().map(|s| (*s).to_string()).collect(),
    }
}

pub fn tool_catalog() -> Vec<ToolDefinition> {
    vec![
        def(
            "omnibox",
            "ALL",
            "Dashboard Utama",
            "Halaman Utama",
            "Ringkasan modul pengolah dokumen, pengunduh media Instagram publik, dan status sesi kerja.",
            ToolCategory::Workspace,
            ExecutionEnv::Browser,
            &[".pdf", ".docx", "URL IG"],
        ),
        def(
            "pdf-to-word",
            "PW",
            "PDF ke Word",
            "Server Worker",
            "Ubah berkas PDF menjadi dokumen Word (.docx) yang siap disunting ulang.",
            ToolCategory::Documents,
            ExecutionEnv::Worker,
            &[".pdf -> .docx"],
        ),
        def(
            "word-to-pdf",
            "WP",
            "Word ke PDF",
            "Server Worker",
            "Ekspor dokumen Word (.docx) menjadi PDF siap cetak dengan tata letak terjaga.",
            ToolCategory::Documents,
            ExecutionEnv::Worker,
            &[".docx -> .pdf"],
        ),
        def(
            "pdf-merge-split",
            "GP",
            "Gabung & Pisah PDF",
            "Di Browser",
            "Gabungkan atau ambil halaman tertentu langsung di browser tanpa unggah ke server.",
            ToolCategory::Documents,
            ExecutionEnv::Browser,
            &["PDF"],
        ),
        def(
            "pdf-compress",
            "KP",
            "Kompres PDF",
            "Server Worker",
            "Perkecil ukuran berkas PDF agar lolos batas unggah formulir atau email.",
            ToolCategory::Documents,
            ExecutionEnv::Worker,
            &["PDF"],
        ),
        def(
            "ig-downloader",
            "IG",
            "Video & Reels IG",
            "Link Akun Publik",
            "Ambil video, Reels, atau audio MP3 dari tautan postingan Instagram publik.",
            ToolCategory::Media,
            ExecutionEnv::Worker,
            &["MP4", "MP3", "JPG"],
        ),
        def(
            "office-to-pdf",
            "XL",
            "Excel / PPT ke PDF",
            "Segera Hadir",
            "Konversi spreadsheet dan presentasi ke PDF pada rilis Tahap 2.",
            ToolCategory::Planned,
            ExecutionEnv::Planned,
            &[".xlsx", ".pptx"],
        ),
        def(
            "social-expand",
            "TK",
            "TikTok & X",
            "Segera Hadir",
            "Ekspansi extractor media modular untuk platform video publik tambahan.",
            ToolCategory::Planned,
            ExecutionEnv::Planned,
            &["MP4", "MP3"],
        ),
        def(
            "ocr-extract",
            "OCR",
            "Ekstrak Teks OCR",
            "Segera Hadir",
            "Pengenalan teks dari gambar dan hasil scan dokumen pada rilis Tahap 2.",
            ToolCategory::Planned,
            ExecutionEnv::Planned,
            &[".png", ".jpg", ".pdf"],
        ),
    ]
}
