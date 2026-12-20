use url::Url;

#[derive(Debug, PartialEq, Eq)]
pub struct UrlValidationError {
    pub code: &'static str,
    pub message: String,
}

#[derive(Debug, PartialEq, Eq)]
pub enum DetectedDocType {
    Pdf,
    Docx,
}

#[derive(Debug, PartialEq, Eq)]
pub struct FileValidationError {
    pub code: &'static str,
    pub message: String,
}

/// Validate a social media URL for Stage 1 (public Instagram links only).
pub fn validate_instagram_url(raw_input: &str) -> Result<String, UrlValidationError> {
    let trimmed = raw_input.trim();
    if trimmed.is_empty() {
        return Err(UrlValidationError {
            code: "INVALID_URL",
            message: "Tautan belum diisi. Tempel URL postingan atau Reels Instagram publik.".to_string(),
        });
    }

    let parsed = Url::parse(trimmed).map_err(|_| UrlValidationError {
        code: "INVALID_URL",
        message: "Format tautan tidak valid. Pastikan URL diawali https://.".to_string(),
    })?;

    if parsed.scheme() != "https" && parsed.scheme() != "http" {
        return Err(UrlValidationError {
            code: "INVALID_URL",
            message: "Protokol tautan harus http atau https.".to_string(),
        });
    }

    let host = parsed.host_str().unwrap_or("").to_ascii_lowercase();
    let is_instagram = host == "instagram.com"
        || host.ends_with(".instagram.com")
        || host == "instagr.am"
        || host.ends_with(".instagr.am");

    if !is_instagram {
        return Err(UrlValidationError {
            code: "UNSUPPORTED_PLATFORM",
            message: "Tahap 1 baru mendukung tautan Instagram publik.".to_string(),
        });
    }

    if parsed.path().to_ascii_lowercase().contains("private") {
        return Err(UrlValidationError {
            code: "PRIVATE_MEDIA",
            message: "Media dari akun privat tidak dapat diambil. Gunakan tautan dari akun publik.".to_string(),
        });
    }

    Ok(parsed.to_string())
}

/// Validate document size, extension, and magic-byte signature (%PDF- or ZIP PK for .docx).
pub fn validate_document_bytes(
    file_name: &str,
    bytes: &[u8],
    max_bytes: usize,
) -> Result<DetectedDocType, FileValidationError> {
    if bytes.is_empty() {
        return Err(FileValidationError {
            code: "UNSUPPORTED_FORMAT",
            message: "Berkas kosong dan tidak bisa diproses.".to_string(),
        });
    }

    if bytes.len() > max_bytes {
        let max_mb = (max_bytes / (1024 * 1024)).max(1);
        return Err(FileValidationError {
            code: "FILE_TOO_LARGE",
            message: format!("Ukuran berkas melebihi batas {max_mb} MB."),
        });
    }

    let ext = file_name
        .rsplit('.')
        .next()
        .unwrap_or("")
        .to_ascii_lowercase();

    let is_pdf = bytes.len() >= 5 && &bytes[..5] == b"%PDF-";
    let is_zip = bytes.len() >= 4 && bytes[..4] == [0x50, 0x4B, 0x03, 0x04];

    if ext == "pdf" && is_pdf {
        return Ok(DetectedDocType::Pdf);
    }
    if ext == "docx" && is_zip {
        return Ok(DetectedDocType::Docx);
    }

    Err(FileValidationError {
        code: "UNSUPPORTED_FORMAT",
        message: "Format atau isi berkas tidak cocok. Gunakan berkas .pdf atau .docx yang valid.".to_string(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_instagram_urls() {
        assert!(validate_instagram_url("https://www.instagram.com/reel/Publik123/").is_ok());
        assert_eq!(
            validate_instagram_url("https://example.com/v/1").unwrap_err().code,
            "UNSUPPORTED_PLATFORM"
        );
        assert_eq!(
            validate_instagram_url("https://www.instagram.com/reel/private-test/")
                .unwrap_err()
                .code,
            "PRIVATE_MEDIA"
        );
    }

    #[test]
    fn validates_document_magic_bytes() {
        assert_eq!(
            validate_document_bytes("laporan.pdf", b"%PDF-1.7 sample", 1024).unwrap(),
            DetectedDocType::Pdf
        );
        assert_eq!(
            validate_document_bytes("palsu.pdf", b"NOT_PDF", 1024)
                .unwrap_err()
                .code,
            "UNSUPPORTED_FORMAT"
        );
        assert_eq!(
            validate_document_bytes("naskah.docx", &[0x50, 0x4B, 0x03, 0x04, 0x14], 1024).unwrap(),
            DetectedDocType::Docx
        );
    }
}
