export interface DocConversionRequest {
  toolId: "pdf-to-word" | "word-to-pdf" | "pdf-compress";
  inputPath: string;
  outputPath: string;
  gotenbergUrl: string;
}

export interface DocCommandSpec {
  mode: "gotenberg-http" | "cli";
  endpoint?: string;
  command?: string;
  args?: string[];
}

/**
 * Resolve the conversion execution target for each document tool.
 */
export function buildDocConversionPlan(req: DocConversionRequest): DocCommandSpec {
  if (req.toolId === "word-to-pdf") {
    return {
      mode: "gotenberg-http",
      endpoint: `${req.gotenbergUrl.replace(/\/$/, "")}/forms/libreoffice/convert`,
    };
  }

  if (req.toolId === "pdf-to-word") {
    return {
      mode: "cli",
      command: "python3",
      args: ["-m", "pdf2docx", "convert", req.inputPath, req.outputPath],
    };
  }

  return {
    mode: "cli",
    command: "gs",
    args: [
      "-sDEVICE=pdfwrite",
      "-dCompatibilityLevel=1.4",
      "-dPDFSETTINGS=/ebook",
      "-dNOPAUSE",
      "-dQUIET",
      "-dBATCH",
      `-sOutputFile=${req.outputPath}`,
      req.inputPath,
    ],
  };
}
