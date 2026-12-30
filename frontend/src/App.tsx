import { useEffect, useRef, useState } from "react";
import { AppHeader } from "./components/AppHeader";
import { SidebarMenu } from "./components/SidebarMenu";
import { FALLBACK_TOOLS } from "./data/fallbackTools";
import { fetchToolsCatalog } from "./lib/apiClient";
import { navigate, usePathname } from "./lib/router";
import { FeaturePageRouter } from "./pages";
import type { BackendStatus } from "./pages/types";
import { getToolPath, resolveToolIdFromPath } from "./routes";
import type { HistoryEntry, ToolDefinition } from "./types";

export function App() {
  const pathname = usePathname();
  const [tools, setTools] = useState<ToolDefinition[]>(FALLBACK_TOOLS);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>("checking");
  const [sharedMediaUrl, setSharedMediaUrl] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("url") || params.get("text") || "";
  });
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramTool = params.get("tool");
    const shared = params.get("url") || params.get("text");
    if (paramTool || shared) {
      const targetId = paramTool || "ig-downloader";
      navigate(getToolPath(targetId), true);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchToolsCatalog()
      .then((list) => {
        if (!active) return;
        if (list.length > 0) setTools(list);
        setBackendStatus("online");
      })
      .catch(() => {
        if (active) setBackendStatus("offline");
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

  const activeToolId = resolveToolIdFromPath(pathname);
  const activeTool = activeToolId
    ? (tools.find((t) => t.id === activeToolId) ?? tools[0])
    : null;

  useEffect(() => {
    document.title = activeTool
      ? `${activeTool.title} | ALL IN ONE`
      : "Halaman Tidak Ditemukan | ALL IN ONE";
  }, [activeTool]);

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
        activeToolId={activeTool?.id ?? null}
        isCollapsed={isCollapsed}
        isDrawerOpen={isDrawerOpen}
        mobileMenuBtnRef={mobileMenuBtnRef}
        onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
        onToggleDrawer={() => setIsDrawerOpen((prev) => !prev)}
      />

      <div className="app-shell">
        <SidebarMenu
          tools={tools}
          activeToolId={activeTool?.id ?? null}
          isCollapsed={isCollapsed}
          isDrawerOpen={isDrawerOpen}
          onCloseDrawer={handleCloseDrawer}
        />

        <main id="workspace-main" className="main-workspace">
          <div className="workspace-inner">
            <FeaturePageRouter
              activeTool={activeTool}
              tools={tools}
              backendStatus={backendStatus}
              requestedPath={pathname}
              initialSharedUrl={sharedMediaUrl}
              history={history}
              onClearHistory={() => setHistory([])}
              onJobCompleted={handleJobCompleted}
              onLaunchMediaUrl={(url) => {
                setSharedMediaUrl(url);
                navigate(getToolPath("ig-downloader"));
              }}
              onConsumeSharedUrl={() => setSharedMediaUrl("")}
            />
          </div>
        </main>
      </div>
    </>
  );
}
