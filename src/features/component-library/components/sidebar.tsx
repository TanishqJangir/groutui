"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { Icon } from "@/components/ui/icons";
import { IntentLink } from "@/components/ui/intent-link";
import { HomeLink } from "@/components/ui/site-header";
import { useWorkspace } from "../workspace-context";

type Place = { href: string; name: string };
export type SidebarLibrary = { title: string; groups: (Place & { items: Place[] })[] };

const row =
  "flex h-8 items-center rounded-lg px-3 text-sm transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 aria-[current=page]:bg-accent aria-[current=page]:text-foreground";

// The rest of the library, beside an open component. Only there: the galleries have their tabs and tiles.
export function Sidebar({ libraries }: { libraries: SidebarLibrary[] }) {
  const pathname = usePathname();
  const here = libraries.find(({ groups }) => groups.some(({ items }) => items.some(({ href }) => href === pathname)));
  // Another library picked in the dropdown, to look through without leaving the component.
  const [picked, setPicked] = useState<string | null>(null);
  const lib = here && (libraries.find(({ title }) => title === picked) ?? here);
  const { sidebarOpen } = useWorkspace();
  const nav = useRef<HTMLElement>(null);
  const [closed, setClosed] = useState<string[]>([]);

  // Arriving at a component (from search, say) opens its section, so the current entry always shows.
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setClosed(closed.filter((href) => !pathname.startsWith(`${href}/`)));
  }

  // Also when Next hides this page, so coming back shows the library of the open component.
  useEffect(() => () => setPicked(null), [pathname]);

  // A library picked in the dropdown comes in section by section, from the top.
  useEffect(() => {
    if (!picked || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    [...nav.current!.children].forEach((section, i) =>
      section.animate(
        { opacity: [0, 1], translate: ["-14px", "0px"] },
        { duration: 320, delay: Math.min(i, 8) * 35, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" },
      ),
    );
  }, [picked]);

  // In a long library the current entry can sit below the fold.
  useEffect(() => {
    nav.current?.querySelector("[aria-current=page]")?.scrollIntoView({ block: "nearest" });
  }, [pathname, sidebarOpen, picked]);

  if (!lib) return null;
  return (
    <ViewTransition enter="from-left" default="none">
      <aside
        id="sidebar"
        data-moves="sidebar"
        className={`sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border ${sidebarOpen ? "lg:flex" : ""}`}
      >
        <HomeLink className="mx-8 mt-4 w-fit" />
        <div className="relative mx-5 mt-4">
          <select
            aria-label="Library"
            value={lib.title}
            onChange={(event) => setPicked(event.target.value)}
            className="library-select h-9 w-full cursor-pointer appearance-none rounded-lg bg-muted pr-9 pl-3 text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-foreground"
          >
            {libraries.map(({ title }) => (
              <option key={title} className="bg-background text-foreground">
                {title}
              </option>
            ))}
          </select>
          <Icon name="chevronDown" className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-muted-foreground transition-[rotate] duration-200 ease-snappy" />
        </div>
        {/* The key starts each library at its top. */}
        <nav key={lib.title} ref={nav} aria-label={lib.title} className="min-h-0 flex-1 scroll-py-6 overflow-y-auto px-5 pb-6 [scrollbar-width:thin]">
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
    </ViewTransition>
  );
}
