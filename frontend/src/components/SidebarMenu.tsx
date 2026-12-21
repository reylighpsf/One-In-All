import { useEffect, useRef } from "react";
import { AppLink } from "../lib/router";
import { getToolPath } from "../routes";
import type { ToolCategory, ToolDefinition } from "../types";

const GROUPS: Array<{ key: ToolCategory; label: string }> = [
  { key: "workspace", label: "RUANG KERJA" },
  { key: "documents", label: "ALAT DOKUMEN" },
  { key: "media", label: "UNDUH MEDIA" },
  { key: "planned", label: "TAHAP 2 (SEGERA)" },
];

interface SidebarMenuProps {
  tools: ToolDefinition[];
  activeToolId: string | null;
  isCollapsed: boolean;
  isDrawerOpen: boolean;
  onCloseDrawer: () => void;
}

export function SidebarMenu({
  tools,
  activeToolId,
  isCollapsed,
  isDrawerOpen,
  onCloseDrawer,
}: SidebarMenuProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isDrawerOpen) {
      closeBtnRef.current?.focus();
    }
  }, [isDrawerOpen]);

  return (
    <>
      {isDrawerOpen && (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={onCloseDrawer}
        />
      )}

      <aside
        id="app-sidebar"
        className={`sidebar${isCollapsed ? " is-collapsed" : ""}${isDrawerOpen ? " is-drawer-open" : ""}`}
        aria-label="Menu alat utama"
      >
        <div className="sidebar-drawer-head">
          <span className="brand">
            <span className="brand-placeholder" aria-hidden="true">
              [LOGO]
            </span>
            <span>ALL IN ONE</span>
          </span>
          <button
            ref={closeBtnRef}
            type="button"
            id="mobile-drawer-close"
            className="btn-secondary"
            onClick={onCloseDrawer}
          >
            Tutup
          </button>
        </div>

        <div className="sidebar-groups-list">
          {GROUPS.map((group) => {
            const items = tools.filter((t) => t.category === group.key);
            if (items.length === 0) return null;

            return (
              <section key={group.key} className="sidebar-group">
                <p className="sidebar-group-label">{group.label}</p>
                {items.map((tool) => {
                  const isPlanned = tool.execution === "planned";
                  const isActive = tool.id === activeToolId;
                  const cardContent = (
                    <>
                      <span
                        className={`menu-initial${tool.execution === "browser" ? " is-local" : ""}`}
                      >
                        {tool.initial}
                      </span>
                      <span className="menu-card-text">
                        <span className="menu-card-title">{tool.title}</span>
                        <span className="menu-card-sub">{tool.subtitle}</span>
                      </span>
                    </>
                  );

                  if (isPlanned) {
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        disabled
                        aria-disabled="true"
                        title={`${tool.initial} - ${tool.title}`}
                        className="menu-card is-planned"
                      >
                        {cardContent}
                      </button>
                    );
                  }

                  return (
                    <AppLink
                      key={tool.id}
                      to={getToolPath(tool.id)}
                      aria-current={isActive ? "page" : undefined}
                      title={`${tool.initial} - ${tool.title}`}
                      className={`menu-card${isActive ? " is-active" : ""}`}
                      onNavigate={() => {
                        if (isDrawerOpen) onCloseDrawer();
                      }}
                    >
                      {cardContent}
                    </AppLink>
                  );
                })}
              </section>
            );
          })}
        </div>

        <p className="sidebar-footer-note">
          Auto-hapus server: 15-30 menit [Kebijakan Awal]
        </p>
      </aside>
    </>
  );
}
