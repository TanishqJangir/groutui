import { useSyncExternalStore } from "react";

const watch = (changed: () => void) => {
  const theme = new MutationObserver(changed);
  theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => theme.disconnect();
};

// Whether the page is dark. The site sets data-theme from the start, and opens dark.
export const useDark = () =>
  useSyncExternalStore(watch, () => document.documentElement.dataset.theme !== "light", () => true);
