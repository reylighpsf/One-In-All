import type { ComponentType } from "react";
import type { FeaturePageProps } from "../types";
import { OmniboxPage } from "./OmniboxPage";

export const RUANG_KERJA_PAGES: Record<string, ComponentType<FeaturePageProps>> = {
  omnibox: OmniboxPage,
};
