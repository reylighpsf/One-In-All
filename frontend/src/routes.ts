export const TOOL_PATHS: Record<string, string> = {
  omnibox: "/",
  "pdf-to-word": "/alat-dokumen/pdf-ke-word",
  "word-to-pdf": "/alat-dokumen/word-ke-pdf",
  "pdf-merge-split": "/alat-dokumen/gabung-pisah-pdf",
  "pdf-compress": "/alat-dokumen/kompres-pdf",
  "ig-downloader": "/unduh-media/instagram",
};

const PATH_TO_TOOL_ID: Record<string, string> = {
  "/": "omnibox",
  "/ruang-kerja": "omnibox",
  "/alat-dokumen/pdf-ke-word": "pdf-to-word",
  "/alat-dokumen/word-ke-pdf": "word-to-pdf",
  "/alat-dokumen/gabung-pisah-pdf": "pdf-merge-split",
  "/alat-dokumen/kompres-pdf": "pdf-compress",
  "/unduh-media/instagram": "ig-downloader",
};

export function normalizePathname(pathname: string): string {
  const clean = pathname.replace(/\/+$/, "");
  return clean === "" ? "/" : clean;
}

export function getToolPath(toolId: string): string {
  return TOOL_PATHS[toolId] ?? "/";
}

export function resolveToolIdFromPath(pathname: string): string | null {
  return PATH_TO_TOOL_ID[normalizePathname(pathname)] ?? null;
}
