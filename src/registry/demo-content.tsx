"use client";

import { useSyncExternalStore, type ComponentType, type ReactNode } from "react";

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-content"] });
  return () => observer.disconnect();
};

// Whether the docs toolbar's switch is on. It sets data-content on the frame's <html>, for docs with `demoContent`.
const useContentOn = () =>
  useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.content === "on",
    () => false,
  );

// Shows `content` on a background while the switch is on. Longer content scrolls in a box of its own, with no scrollbar:
// if it made the page longer or narrower, the background would change size and start over.
export function DemoContent({ content }: { content: ReactNode }) {
  return useContentOn() && <div className="relative h-dvh overflow-y-auto [scrollbar-width:none]">{content}</div>;
}

// For a page that draws its own background: the same page stays, `bare` while the switch is off, so the scene carries on.
export function DemoPage({ of: Page }: { of: ComponentType<{ bare?: boolean }> }) {
  return <Page bare={!useContentOn()} />;
}
