import type { RefObject } from "react";

interface AppHeaderProps {
  isCollapsed: boolean;
  isDrawerOpen: boolean;
  mobileMenuBtnRef: RefObject<HTMLButtonElement | null>;
  onToggleCollapse: () => void;
  onToggleDrawer: () => void;
  onSelectTool: (toolId: string) => void;
}

export function AppHeader({
  isCollapsed,
  isDrawerOpen,
  mobileMenuBtnRef,
  onToggleCollapse,
  onToggleDrawer,
  onSelectTool,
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

        <a className="brand" href="#workspace-main">
          <span className="brand-placeholder" aria-hidden="true">
            [LOGO]
          </span>
          <span className="brand-text">[Nama Website]</span>
          <span className="brand-tag">Mode Gelap</span>
        </a>
      </div>

      <div className="header-right">
        <nav className="header-nav" aria-label="Navigasi cepat">
          <button type="button" onClick={() => onSelectTool("omnibox")}>
            Input Pintar (ALL)
          </button>
          <button type="button" onClick={() => onSelectTool("pdf-to-word")}>
            Dokumen (PW)
          </button>
          <button type="button" onClick={() => onSelectTool("ig-downloader")}>
            Unduh IG (IG)
          </button>
          <a href="#ketentuan">Privasi &amp; Batas</a>
        </nav>
      </div>
    </header>
  );
}
