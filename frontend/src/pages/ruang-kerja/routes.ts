import type { ComponentType } from "react";
import type { FeaturePageProps } from "../types";
import { DashboardPage } from "./DashboardPage";

export const RUANG_KERJA_PAGES: Record<string, ComponentType<FeaturePageProps>> = {
  omnibox: DashboardPage,
};
