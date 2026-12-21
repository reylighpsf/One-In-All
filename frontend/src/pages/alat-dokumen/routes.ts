import type { ComponentType } from "react";
import type { FeaturePageProps } from "../types";
import { PdfCompressPage } from "./PdfCompressPage";
import { PdfMergeSplitPage } from "./PdfMergeSplitPage";
import { PdfToWordPage } from "./PdfToWordPage";
import { WordToPdfPage } from "./WordToPdfPage";

export const ALAT_DOKUMEN_PAGES: Record<string, ComponentType<FeaturePageProps>> = {
  "pdf-to-word": PdfToWordPage,
  "word-to-pdf": WordToPdfPage,
  "pdf-merge-split": PdfMergeSplitPage,
  "pdf-compress": PdfCompressPage,
};
