export interface MediaDownloadRequest {
  url: string;
  format: "mp4" | "mp3";
  outputTemplate: string;
  ytdlpBin?: string;
}

export interface MediaCommandSpec {
  command: string;
  args: string[];
}

/**
 * Build safe yt-dlp + ffmpeg CLI arguments for public Instagram media extraction.
 */
export function buildMediaDownloadCommand(req: MediaDownloadRequest): MediaCommandSpec {
  const bin = req.ytdlpBin || "yt-dlp";
  const baseArgs = [
    "--no-playlist",
    "--restrict-filenames",
    "--no-warnings",
    "-o",
    req.outputTemplate,
  ];

  if (req.format === "mp3") {
    return {
      command: bin,
      args: [...baseArgs, "-x", "--audio-format", "mp3", req.url],
    };
  }

  return {
    command: bin,
    args: [...baseArgs, "-f", "bv*+ba/b", "--merge-output-format", "mp4", req.url],
  };
}

/**
 * Map raw yt-dlp stderr lines to clear user-facing error codes.
 */
export function classifyMediaError(stderr: string): { code: "PRIVATE_MEDIA" | "WORKER_ERROR"; message: string } {
  const lower = stderr.toLowerCase();
  if (lower.includes("private") || lower.includes("login required") || lower.includes("not available")) {
    return {
      code: "PRIVATE_MEDIA",
      message: "Media berasal dari akun privat atau sudah dihapus.",
    };
  }
  return {
    code: "WORKER_ERROR",
    message: "Gagal mengambil stream media dari tautan tersebut.",
  };
}
