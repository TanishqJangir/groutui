"use client";

import { useEffect, type ReactNode } from "react";
import { useWorkspace, type Tab } from "@/features/component-library/workspace-context";
import { ComponentPreview } from "./component-preview";
import { DocsPanel } from "./docs-panel";

type Place = { href: string; name: string };

export type PreviewDoc = {
  href: string;
  name: string;
  hint: string;
  category: Place;
  /** A landing page, which is laid out for a whole window. */
  wholePage: boolean;
  ownColours?: boolean;
  demoContent?: boolean;
};

// The component fills the window.
export function Workspace({
  doc,
  sections,
}: {
  doc: PreviewDoc;
  sections: Record<Tab, ReactNode>;
}) {
  const { panel, setPanel } = useWorkspace();

  // Esc closes the panel, unless a dialog (search, menu) is taking it.
  useEffect(() => {
    if (!panel) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) setPanel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, setPanel]);

  // A container only from xl: on small screens the docs panel is fixed to the window.
  return (
    <div className="relative flex h-svh min-h-[460px] min-w-0 overflow-hidden xl:[container-type:inline-size]">
      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto">
        <ComponentPreview {...doc} />
      </div>

      {panel && (
        <button
          type="button"
          aria-label="Close documentation"
          tabIndex={-1}
          onClick={() => setPanel(null)}
          className="absolute inset-0 z-30 hidden bg-black/10 md:block xl:hidden dark:bg-black/30"
        />
      )}
      <DocsPanel name={doc.name} sections={sections} />
    </div>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading component" className="flex h-svh min-h-[460px] flex-col px-3 pb-3 sm:px-4 sm:pb-4">
      <div className="flex h-14 items-center">
        <div className="h-5 w-48 rounded-md bg-muted" />
      </div>
      <div className="flex-1 rounded-md bg-canvas" />
    </div>
  );
}
