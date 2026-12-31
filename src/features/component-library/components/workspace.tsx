"use client";

import { useEffect, type ReactNode } from "react";
import { Icon } from "@/components/ui/icons";
import { IntentLink } from "@/components/ui/intent-link";
import { useWorkspace, type Tab } from "@/features/component-library/workspace-context";
import type { Preview } from "../lib/previews";
import { ComponentPreview } from "./component-preview";
import { DocsPanel } from "./docs-panel";

type Place = { href: string; name: string };

export type PreviewDoc = {
  href: string;
  name: string;
  library: Place;
  category: Place;
  /** A landing page, which is laid out for a whole window. */
  wholePage: boolean;
  /** Shown until the component has started. */
  still?: Preview;
  ownColours?: boolean;
  demoContent?: boolean;
};

const step = "flex h-12 min-w-0 items-center gap-1.5 rounded-sm text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground";

// The component fills the first screen, but for the line below it: how to play with it, and the ones on either side.
export function Workspace({
  doc,
  hint,
  previous,
  next,
  sections,
}: {
  doc: PreviewDoc;
  hint: string;
  previous?: Place;
  next?: Place;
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

  return (
    <>
      {/* A container only from xl: on small screens the docs panel is fixed to the window. */}
      <div className="relative flex h-[calc(100svh-7rem)] min-h-[460px] min-w-0 overflow-hidden xl:[container-type:inline-size]">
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
      <div className="flex min-h-12 items-center justify-between gap-x-8 px-5 text-sm sm:px-8 lg:px-10">
        <p className="min-w-0 py-2 text-pretty text-muted-foreground max-sm:hidden">{hint}</p>
        <nav aria-label="More of this library" className="flex min-w-0 gap-6 max-sm:w-full max-sm:justify-between">
          {previous && (
            <IntentLink href={previous.href} rel="prev" aria-label={`Previous: ${previous.name}`} className={step}>
              <Icon name="arrowLeft" className="size-4" />
              <span className="truncate">{previous.name}</span>
            </IntentLink>
          )}
          {next && (
            <IntentLink href={next.href} rel="next" aria-label={`Next: ${next.name}`} className={`${step} max-sm:ml-auto`}>
              <span className="truncate">{next.name}</span>
              <Icon name="arrowRight" className="size-4" />
            </IntentLink>
          )}
        </nav>
      </div>
    </>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading component" className="flex h-[calc(100svh-7rem)] min-h-[460px] flex-col px-3 sm:px-4">
      <div className="flex h-14 items-center px-2 sm:px-4 lg:px-6">
        <div className="h-5 w-48 rounded-md bg-muted" />
      </div>
      <div className="flex-1 rounded-md bg-canvas" />
    </div>
  );
}
