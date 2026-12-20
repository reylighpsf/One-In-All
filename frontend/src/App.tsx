import { useEffect, useRef, useState } from "react";
import { AppHeader } from "./components/AppHeader";
import { OmniboxWorkspace } from "./components/OmniboxWorkspace";
import { PolicySection } from "./components/PolicySection";
import { SessionHistory } from "./components/SessionHistory";
import { SidebarMenu } from "./components/SidebarMenu";
import { FALLBACK_TOOLS } from "./data/fallbackTools";
import { fetchToolsCatalog } from "./lib/apiClient";
import type { HistoryEntry, ToolDefinition } from "./types";

export function App() {
  const [tools, setTools] = useState<ToolDefinition[]>(FALLBACK_TOOLS);
  const [activeToolId, setActiveToolId] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    const shared = params.get("url") || params.get("text");
    return params.get("tool") || (shared ? "ig-downloader" : "omnibox");
  });
  const [initialSharedUrl] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("url") || params.get("text") || "";
  });
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    fetchToolsCatalog()
      .then((list) => {
        if (active && list.length > 0) setTools(list);
      })
      .catch(() => {
        // Use fallback catalog if backend is offline
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && isDrawerOpen) {
        setIsDrawerOpen(false);
        mobileMenuBtnRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isDrawerOpen]);

  const activeTool = tools.find((t) => t.id === activeToolId) ?? tools[0];

  function handleSelectTool(toolId: string) {
    setActiveToolId(toolId);
    if (isDrawerOpen) {
      setIsDrawerOpen(false);
      mobileMenuBtnRef.current?.focus();
    }
  }

  function handleCloseDrawer() {
    setIsDrawerOpen(false);
    mobileMenuBtnRef.current?.focus();
  }

  function handleJobCompleted(entry: { label: string; mode: string }) {
    const time = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setHistory((prev) => [
      { id: `${Date.now()}-${Math.random()}`, label: entry.label, mode: entry.mode, time },
      ...prev,
    ]);
  }

  return (
    <>
      <a className="skip-link" href="#workspace-main">
        Langsung ke ruang kerja
      </a>

      <AppHeader
        isCollapsed={isCollapsed}
        isDrawerOpen={isDrawerOpen}
        mobileMenuBtnRef={mobileMenuBtnRef}
        onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
        onToggleDrawer={() => setIsDrawerOpen((prev) => !prev)}
        onSelectTool={handleSelectTool}
      />

      <div className="app-shell">
        <SidebarMenu
          tools={tools}
          activeToolId={activeTool.id}
          isCollapsed={isCollapsed}
          isDrawerOpen={isDrawerOpen}
          onSelectTool={handleSelectTool}
          onCloseDrawer={handleCloseDrawer}
        />

        <main id="workspace-main" className="main-workspace">
          <div className="workspace-inner">
            <OmniboxWorkspace
              activeTool={activeTool}
              initialSharedUrl={initialSharedUrl}
              onJobCompleted={handleJobCompleted}
            />
            <SessionHistory entries={history} onClear={() => setHistory([])} />
            <PolicySection />
          </div>
        </main>
      </div>
    </>
  );
}
