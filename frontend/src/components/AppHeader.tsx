import type { RefObject } from "react";
import { AppLink } from "../lib/router";
import { getToolPath } from "../routes";

interface AppHeaderProps {
  activeToolId: string | null;
  isCollapsed: boolean;
  isDrawerOpen: boolean;
  mobileMenuBtnRef: RefObject<HTMLButtonElement | null>;
  onToggleCollapse: () => void;
  onToggleDrawer: () => void;
}

export function AppHeader({
  activeToolId,
  isCollapsed,
  isDrawerOpen,
  mobileMenuBtnRef,
  onToggleCollapse,
  onToggleDrawer,
}: AppHeaderProps) {
  return (
    <header className="app-header">
      <div className="header-left">
        <button
          type="button"
          id="desktop-collapse-btn"
          className="btn-ghost desktop-collapse-btn"
          aria-expanded={!isCollapsed}
          aria-controls="app-sidebar"
          aria-label="Lipat atau buka bilah menu samping"
          onClick={onToggleCollapse}
        >
          <span className="mono" aria-hidden="true">
            {isCollapsed ? ">>" : "<<"}
          </span>
        </button>

        <button
          ref={mobileMenuBtnRef}
          type="button"
          id="mobile-menu-btn"
          className="btn-ghost mobile-menu-btn"
          aria-expanded={isDrawerOpen}
          aria-controls="app-sidebar"
          onClick={onToggleDrawer}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
          <span>Menu</span>
        </button>

        <AppLink className="brand" to="/">
          <span className="brand-text">ALL IN ONE</span>
        </AppLink>
      </div>

      <div className="header-right">
        <nav className="header-nav" aria-label="Navigasi cepat">
          <AppLink
            to={getToolPath("omnibox")}
            aria-current={activeToolId === "omnibox" ? "page" : undefined}
          >
            Input Pintar (ALL)
          </AppLink>
          <AppLink
            to={getToolPath("pdf-to-word")}
            aria-current={activeToolId === "pdf-to-word" ? "page" : undefined}
          >
            Dokumen (PW)
          </AppLink>
          <AppLink
            to={getToolPath("ig-downloader")}
            aria-current={activeToolId === "ig-downloader" ? "page" : undefined}
          >
            Unduh IG (IG)
          </AppLink>
          <a href="#ketentuan">Privasi &amp; Batas</a>
        </nav>
      </div>
    </header>
  );
}
