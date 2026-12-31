"use client";

import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";

export type Tab = "about" | "install" | "component" | "usage" | "props";
export type Viewport = "desktop" | "tablet" | "mobile";
export type PackageManager = "pnpm" | "npm" | "yarn" | "bun";

let latest: ViewTransition | undefined;

// Moves the sidebar, the docs panel and the preview to their new places (see styles/panels.css). The browser
// animates pictures of them, so the component is laid out once and not on every frame.
function animatePanels(apply: () => void) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
  const root = document.documentElement;
  root.dataset.panels = "";
  const transition = (latest = document.startViewTransition(() => flushSync(apply)));
  // Rejects when a quick second click takes over.
  transition.ready.catch(() => {});
  void transition.finished.finally(() => {
    if (latest === transition) delete root.dataset.panels;
  });
}

// Lives in the layout, so preview settings and the docs panel survive
// moving from one component to the next.
function useWorkspaceState() {
  const [panel, setPanel] = useState<Tab | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [packageManager, setPackageManager] = useState<PackageManager>("npm");
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [previewTheme, setPreviewTheme] = useState<"light" | "dark" | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  // The component whose tile was pressed, until the tile has grown into its preview.
  const [opening, setOpening] = useState<string | null>(null);
  return {
    panel,
    setPanel: (next: Tab | null) => {
      // Below xl the panel lies over the page and slides in by itself.
      if (!panel === !next || !matchMedia("(min-width: 80rem)").matches) setPanel(next);
      else animatePanels(() => setPanel(next));
    },
    sidebarOpen,
    setSidebarOpen: (open: boolean) => animatePanels(() => setSidebarOpen(open)),
    packageManager, setPackageManager,
    viewport,
    setViewport: (next: Viewport) => animatePanels(() => setViewport(next)),
    previewTheme, setPreviewTheme,
    searchOpen, setSearchOpen,
    opening, setOpening,
  };
}

const WorkspaceContext = createContext<ReturnType<typeof useWorkspaceState> | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  return <WorkspaceContext value={useWorkspaceState()}>{children}</WorkspaceContext>;
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace must be used inside <Shell>");
  return value;
}

// Keys typed while a preview has focus never reach this page, so pass ⌘K on.
export function forwardSearchKey(win: Window, openSearch: () => void) {
  win.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openSearch();
    }
  });
}

const noop = () => () => {};
export function useIsMac() {
  return useSyncExternalStore(
    noop,
    () => /Mac|iPhone|iPad/.test(navigator.userAgent),
    () => false,
  );
}
