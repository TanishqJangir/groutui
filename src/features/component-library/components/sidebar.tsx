"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { IntentLink } from "@/components/ui/intent-link";
import { useWorkspace } from "../workspace-context";

type Place = { href: string; name: string };
export type SidebarLibrary = { title: string; groups: (Place & { items: Place[] })[] };

const row =
  "flex h-8 items-center rounded-lg px-3 text-sm transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 aria-[current=page]:bg-accent aria-[current=page]:text-foreground";

// The rest of the library, beside an open component. Only there: the galleries have their tabs and tiles.
export function Sidebar({ libraries }: { libraries: SidebarLibrary[] }) {
  const pathname = usePathname();
  const lib = libraries.find(({ groups }) => groups.some(({ items }) => items.some(({ href }) => href === pathname)));
  const { sidebarOpen } = useWorkspace();
  const nav = useRef<HTMLElement>(null);
  const [closed, setClosed] = useState<string[]>([]);

  // Arriving at a component (from search, say) opens its section, so the current entry always shows.
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setClosed(closed.filter((href) => !pathname.startsWith(`${href}/`)));
  }

  // In a long library the current entry can sit below the fold.
  useEffect(() => {
    nav.current?.querySelector("[aria-current=page]")?.scrollIntoView({ block: "nearest" });
  }, [pathname, sidebarOpen]);

  if (!lib) return null;
  return (
    // As wide as leaves the preview the proportions of the window: 10.5rem is the height of the bars around it,
    // 3rem the padding beside it and the scrollbar.
    <aside
      id="sidebar"
      data-moves="sidebar"
      className={`sticky top-16 hidden h-[calc(100dvh-4rem)] w-[clamp(16rem,100vw*tan(atan2(10.5rem,100svh))-3rem,22rem)] shrink-0 border-r border-border ${sidebarOpen ? "lg:block" : ""}`}
    >
      <nav ref={nav} aria-label={lib.title} className="h-full scroll-py-6 overflow-y-auto px-5 pb-6 [scrollbar-width:thin]">
        {lib.groups.map((group) => {
          const open = !closed.includes(group.href);
          return (
            <div key={group.href} className="mt-4">
              <div className="relative">
                <IntentLink href={group.href} className={`${row} pr-9 text-[13px] text-muted-foreground`}>
                  {group.name}
                </IntentLink>
                <button
                  type="button"
                  aria-label={`${group.name} section`}
                  aria-expanded={open}
                  onClick={() => setClosed(open ? [...closed, group.href] : closed.filter((href) => href !== group.href))}
                  className="absolute top-0.5 right-0.5 flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2"
                >
                  <Icon name="chevronRight" className={`size-3.5 transition-transform duration-200 ${open ? "rotate-90" : ""}`} />
                </button>
              </div>
              <ul hidden={!open} className="ml-3">
                {group.items.map(({ href, name }) => (
                  <li
                    key={href}
                    // The line down from the section: a branch to each component, rounded off at the last.
                    className="relative pl-3 before:absolute before:top-0 before:left-0 before:h-1/2 before:w-2.5 before:border-b before:border-l before:border-foreground/20 after:absolute after:bottom-0 after:left-0 after:h-1/2 after:w-px after:bg-foreground/20 last:before:rounded-bl-md last:after:hidden"
                  >
                    <IntentLink href={href} aria-current={pathname === href ? "page" : undefined} className={`${row} pl-2 text-foreground/85`}>
                      {name}
                    </IntentLink>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
