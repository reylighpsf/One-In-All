#[derive(Debug, PartialEq, Eq)]
pub enum DocCommandPlan {
    GotenbergHttp { endpoint: String },
    Cli { command: String, args: Vec<String> },
}

#[derive(Debug, PartialEq, Eq)]
pub struct MediaCommandPlan {
    pub command: String,
    pub args: Vec<String>,
}

/// Resolve the conversion execution target for each document tool.
pub fn build_doc_conversion_plan(
    tool_id: &str,
    input_path: &str,
    output_path: &str,
    gotenberg_url: &str,
) -> DocCommandPlan {
    if tool_id == "word-to-pdf" {
        return DocCommandPlan::GotenbergHttp {
            endpoint: format!("{}/forms/libreoffice/convert", gotenberg_url.trim_end_matches('/')),
        };
    }

    if tool_id == "pdf-to-word" {
        return DocCommandPlan::Cli {
            command: "python3".to_string(),
            args: vec![
                "-m".to_string(),
                "pdf2docx".to_string(),
                "convert".to_string(),
                input_path.to_string(),
                output_path.to_string(),
            ],
        };
    }

    DocCommandPlan::Cli {
        command: "gs".to_string(),
        args: vec![
            "-sDEVICE=pdfwrite".to_string(),
            "-dCompatibilityLevel=1.4".to_string(),
            "-dPDFSETTINGS=/ebook".to_string(),
            "-dNOPAUSE".to_string(),
            "-dQUIET".to_string(),
            "-dBATCH".to_string(),
            format!("-sOutputFile={output_path}"),
            input_path.to_string(),
        ],
    }
}

/// Build safe yt-dlp + ffmpeg CLI arguments for public Instagram media extraction.
pub fn build_media_download_command(
    url: &str,
    format: &str,
    output_template: &str,
    ytdlp_bin: &str,
) -> MediaCommandPlan {
    let mut args = vec![
        "--no-playlist".to_string(),
        "--restrict-filenames".to_string(),
        "--no-warnings".to_string(),
        "-o".to_string(),
        output_template.to_string(),
    ];

    if format == "mp3" {
        args.extend(["-x".to_string(), "--audio-format".to_string(), "mp3".to_string()]);
    } else {
        args.extend([
            "-f".to_string(),
            "bv*+ba/b".to_string(),
            "--merge-output-format".to_string(),
            "mp4".to_string(),
        ]);
    }
    args.push(url.to_string());

    MediaCommandPlan {
        command: ytdlp_bin.to_string(),
        args,
    }
}

/// Map raw yt-dlp stderr lines to user-facing error code and message.
pub fn classify_media_error(stderr: &str) -> (&'static str, &'static str) {
    let lower = stderr.to_ascii_lowercase();
    if lower.contains("private") || lower.contains("login required") || lower.contains("not available") {
        (
            "PRIVATE_MEDIA",
            "Media berasal dari akun privat atau sudah dihapus.",
        )
    } else {
        ("WORKER_ERROR", "Gagal mengambil stream media dari tautan tersebut.")
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds_conversion_and_media_commands() {
        assert_eq!(
            build_doc_conversion_plan("word-to-pdf", "in.docx", "out.pdf", "http://gotenberg:3000"),
            DocCommandPlan::GotenbergHttp {
                endpoint: "http://gotenberg:3000/forms/libreoffice/convert".to_string()
            }
        );
        let cmd = build_media_download_command(
            "https://www.instagram.com/reel/ABC/",
            "mp3",
            "/tmp/out.%(ext)s",
            "yt-dlp",
        );
        assert!(cmd.args.contains(&"mp3".to_string()));
        assert_eq!(
            classify_media_error("ERROR: Login required to view private post").0,
            "PRIVATE_MEDIA"
        );
    }
}
