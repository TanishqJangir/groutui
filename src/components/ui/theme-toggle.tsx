"use client";

import type { MouseEvent } from "react";
import { setTheme, switchTheme } from "@/lib/theme-transition";
import { Icon } from "./icons";

// The new theme grows as a circle from the button.
function toggleTheme(event: MouseEvent<HTMLButtonElement>) {
  const root = document.documentElement;
  const current =
    root.dataset.theme ??
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const r = event.currentTarget.getBoundingClientRect();
  switchTheme(
    document,
    () => setTheme(current === "dark" ? "light" : "dark"),
    r.left + r.width / 2,
    r.top + r.height / 2,
  );
}

export function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle theme"
      className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      {/* What a press switches to. */}
      <Icon name="moon" className="size-[17px] dark:hidden" />
      <Icon name="sun" className="hidden size-[17px] dark:block" />
    </button>
  );
}
