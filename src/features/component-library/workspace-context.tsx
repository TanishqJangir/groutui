"use client";

import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type Tab = "overview" | "install" | "usage" | "props";
export type Viewport = "desktop" | "tablet" | "mobile";
export type PackageManager = "pnpm" | "npm" | "yarn" | "bun";

// Lives in the layout, so preview settings and the docs panel survive
// moving from one component to the next.
function useWorkspaceState() {
  const [panel, setPanel] = useState<Tab | null>(null);
  const [packageManager, setPackageManager] = useState<PackageManager>("npm");
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [previewTheme, setPreviewTheme] = useState<"light" | "dark" | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  return {
    panel, setPanel,
    packageManager, setPackageManager,
    viewport, setViewport,
    previewTheme, setPreviewTheme,
    searchOpen, setSearchOpen,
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
