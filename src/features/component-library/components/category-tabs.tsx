"use client";

import { useEffect, useRef } from "react";
import { IntentLink } from "@/components/ui/intent-link";

// The categories of a library, one tap apart. In a row that scrolls sideways where they do not fit.
export function CategoryTabs({ label, current, tabs }: { label: string; current: string; tabs: { href: string; name: string; count: number }[] }) {
  const row = useRef<HTMLUListElement>(null);

  // On a phone the current one can be far along the row.
  useEffect(() => {
    const tab = row.current?.querySelector<HTMLElement>("[aria-current]");
    if (tab) row.current!.scrollLeft = tab.offsetLeft - row.current!.clientWidth / 2 + tab.offsetWidth / 2;
  }, [current]);

  return (
    <nav aria-label={label} className="min-w-0">
      <ul ref={row} className="relative -ml-3 flex overflow-x-auto [scrollbar-width:none] max-sm:mask-[linear-gradient(to_right,black_85%,transparent)]">
        {tabs.map(({ href, name, count }) => (
          <li key={href} className="shrink-0">
            <IntentLink
              href={href}
              aria-current={href === current ? "page" : undefined}
              className="group relative flex h-12 items-center gap-1.5 px-3 text-[15px] whitespace-nowrap text-muted-foreground transition-colors duration-150 after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 hover:text-foreground focus-visible:rounded-md focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-foreground aria-[current]:font-medium aria-[current]:text-foreground aria-[current]:after:bg-foreground"
            >
              {name}
              <span className="text-[13px] font-normal text-muted-foreground tabular-nums">{count}</span>
            </IntentLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
