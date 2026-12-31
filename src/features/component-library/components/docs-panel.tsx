"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { useWorkspace, type Tab } from "@/features/component-library/workspace-context";

const docTabs: { id: Tab; label: string }[] = [
  { id: "about", label: "About" },
  { id: "install", label: "Install" },
  { id: "component", label: "Component" },
  { id: "usage", label: "Usage" },
  { id: "props", label: "Props" },
];

export function DocsPanel({ name, sections }: { name: string; sections: Record<Tab, ReactNode> }) {
  const { panel, setPanel } = useWorkspace();
  // Keep the last tab while the panel slides closed, so it does not go blank.
  const [shown, setShown] = useState<Tab>("install");
  const tab = panel ?? shown;
  if (panel && panel !== shown) setShown(panel);
  const open = panel !== null;
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    body.current?.scrollTo({ top: 0 });
  }, [tab]);

  function onTabKey(event: ReactKeyboardEvent) {
    const at = docTabs.findIndex((t) => t.id === tab);
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const nextTab = docTabs[(at + step + docTabs.length) % docTabs.length].id;
    setPanel(nextTab);
    tabRefs.current[nextTab]?.focus();
  }

  return (
    <aside
      aria-label={`${name} documentation`}
      inert={!open}
      data-open={open || undefined}
      data-moves={open ? "docs" : undefined}
      className="fixed inset-0 z-40 flex translate-y-full flex-col overflow-hidden bg-background transition-[translate] duration-300 ease-snappy xl:transition-none data-open:translate-y-0 md:absolute md:inset-y-0 md:right-0 md:left-auto md:w-[min(440px,100%)] md:translate-x-full md:translate-y-0 md:border-l md:border-border md:shadow-2xl md:shadow-black/30 md:data-open:translate-x-0 xl:static xl:w-0 xl:translate-x-0 xl:shadow-none xl:data-open:w-[420px] xl:[&:not([data-open])]:border-l-0"
    >
      {/* Fixed width inside, so the text never reflows while the panel slides. */}
      <div className="flex h-full w-full flex-col md:w-[min(440px,100vw)] xl:w-[420px]">
        {/* As high as the preview's toolbar, so the two read as one bar. */}
        <div className="flex h-14 shrink-0 items-center justify-between pr-4 pl-3.5 max-sm:pr-2 max-sm:pl-2">
          <div role="tablist" aria-label="Documentation sections" onKeyDown={onTabKey} className="flex gap-0.5">
            {docTabs.map((t) => (
              <button
                key={t.id}
                ref={(el) => {
                  tabRefs.current[t.id] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="docs-panel"
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => setPanel(t.id)}
                className="h-8 cursor-pointer rounded-lg px-2.5 text-sm max-sm:px-1.5 text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground/40 aria-selected:bg-accent aria-selected:text-foreground"
              >
                {t.label}
              </button>
            ))}
          </div>
          <IconButton icon="x" label="Close panel" onClick={() => setPanel(null)} />
        </div>
        <div
          ref={body}
          id="docs-panel"
          role="tabpanel"
          aria-labelledby={`tab-${tab}`}
          className="min-h-0 flex-1 overflow-y-auto px-6 pt-4 pb-6"
        >
          {/* All of them are in the page, for crawlers that run no JavaScript. Not the code, which is long. */}
          {docTabs.map(({ id }) => (
            <div key={id} hidden={id !== tab}>
              {(id === tab || id !== "component") && sections[id]}
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
