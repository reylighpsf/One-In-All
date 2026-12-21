import type { ComponentType } from "react";
import type { FeaturePageProps } from "../types";
import { IgDownloaderPage } from "./IgDownloaderPage";

export const UNDUH_MEDIA_PAGES: Record<string, ComponentType<FeaturePageProps>> = {
  "ig-downloader": IgDownloaderPage,
};
