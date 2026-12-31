"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon, Logo } from "@/components/ui/icons";
import { useIsMac, useWorkspace } from "@/features/component-library/workspace-context";
import type { Preview } from "../lib/previews";
import { Still } from "./still";

export type SearchEntry = {
  name: string;
  description: string;
  href: string;
  // The library and category it is in.
  where: string;
  // Only components have one.
  preview?: Preview;
};

// Drawn at once. The footer still counts every match, and typing narrows them.
const shownAtOnce = 30;

function rank(entry: SearchEntry, word: string) {
  const name = entry.name.toLowerCase();
  if (name.startsWith(word)) return 4;
  if (name.split(" ").some((part) => part.startsWith(word))) return 3;
  if (name.includes(word)) return 2;
  if (entry.where.toLowerCase().includes(word)) return 1.5;
  if (entry.description.toLowerCase().includes(word)) return 1;
  return 0;
}

// Every word has to be found somewhere, so "dark water" and "water background" both work.
function score(entry: SearchEntry, words: string[]) {
  const ranks = words.map((word) => rank(entry, word));
  return ranks.includes(0) ? 0 : ranks.reduce<number>((sum, r) => sum + r, 0);
}

function Highlight({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLowerCase().indexOf(query) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded-[3px] bg-foreground/15 text-inherit">
        {text.slice(at, at + query.length)}
      </mark>
      {text.slice(at + query.length)}
    </>
  );
}

export function SearchButton() {
  const { setSearchOpen } = useWorkspace();
  const isMac = useIsMac();
  return (
    <button
      type="button"
      onClick={() => setSearchOpen(true)}
      aria-label="Search"
      aria-keyshortcuts={isMac ? "Meta+K" : "Control+K"}
      className="flex size-9 items-center justify-center gap-2.5 rounded-lg text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground lg:mr-2 lg:w-32 xl:w-56 lg:justify-start lg:bg-muted lg:px-3"
    >
      <Icon name="search" className="size-4" />
      <span className="max-lg:hidden">Search</span>
      <kbd className="ml-auto font-sans text-xs max-xl:hidden">{isMac ? "⌘K" : "Ctrl K"}</kbd>
    </button>
  );
}

export function Search({ entries }: { entries: SearchEntry[] }) {
  const { searchOpen, setSearchOpen } = useWorkspace();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const q = query.trim().toLowerCase();
  const words = q.split(/\s+/);
  // Before anything is typed, the components: the categories are already on the page.
  const matches = q
    ? entries
        .map((entry) => ({ entry, score: score(entry, words) }))
        .filter((result) => result.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((result) => result.entry)
    : entries.filter((entry) => entry.preview);
  const results = matches.slice(0, shownAtOnce);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (searchOpen && !el.open) el.showModal();
    if (!searchOpen && el.open) el.close();
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing =
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, [contenteditable=true]");
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((open) => !open);
      } else if (event.key === "/" && !typing) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen]);

  useEffect(() => {
    list.current
      ?.querySelector("[data-active]")
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function search(value: string) {
    setQuery(value);
    setActive(0);
  }

  function go(href: string) {
    router.push(href);
    setSearchOpen(false);
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Search components"
      onClose={() => {
        // The event comes late: search may already be open again.
        if (dialog.current?.open) return;
        setSearchOpen(false);
        search("");
      }}
      onClick={(event) => event.target === dialog.current && setSearchOpen(false)}
      className="mx-auto mt-[min(12vh,6rem)] w-[min(680px,calc(100vw-1.5rem))] max-w-none scale-[0.98] overflow-hidden rounded-xl bg-background p-0 ring-1 ring-border text-foreground opacity-0 shadow-2xl shadow-black/20 transition-[opacity,scale,display,overlay] transition-discrete duration-200 ease-snappy backdrop:bg-black/60 backdrop:opacity-0 backdrop:backdrop-blur-sm backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-200 open:scale-100 open:opacity-100 open:backdrop:opacity-100 starting:open:scale-[0.98] starting:open:opacity-0 starting:open:backdrop:opacity-0"
    >
      <div className="flex h-14 items-center gap-3 border-b border-border px-5">
        <Icon name="search" className="size-4 text-muted-foreground" />
        <input
          autoFocus
          value={query}
          onChange={(event) => search(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const step = event.key === "ArrowDown" ? 1 : -1;
              setActive((i) => (i + step + results.length) % Math.max(results.length, 1));
            } else if (event.key === "Enter" && results[active]) {
              event.preventDefault();
              go(results[active].href);
            }
          }}
          placeholder="Try glass, water or chart"
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={results[active] ? `search-${active}` : undefined}
          aria-autocomplete="list"
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
        {query && (
          <button
            type="button"
            onClick={() => search("")}
            className="rounded px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            Clear
          </button>
        )}
        <kbd className="rounded border border-border px-1.5 py-0.5 font-sans text-xs text-muted-foreground">
          Esc
        </kbd>
      </div>

      {results.length > 0 ? (
        <ul
          ref={list}
          id="search-results"
          role="listbox"
          aria-label="Results"
          className="max-h-[min(480px,60vh)] overflow-y-auto p-1.5"
        >
          {results.map((entry, index) => (
            <li
              key={entry.href}
              id={`search-${index}`}
              role="option"
              aria-selected={index === active}
              data-active={index === active || undefined}
            >
              <Link
                href={entry.href}
                prefetch={index === active ? true : "auto"}
                tabIndex={-1}
                onClick={() => setSearchOpen(false)}
                onMouseMove={() => setActive(index)}
                className="flex items-center gap-3.5 rounded-lg p-2 in-data-active:bg-accent"
              >
                <span className="relative flex h-12.5 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-muted text-muted-foreground">
                  {entry.preview ? <Still preview={entry.preview} sizes="80px" /> : <Logo className="size-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium">
                    <Highlight text={entry.name} query={q} />
                  </span>
                  <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">
                    {entry.description}
                  </span>
                </span>
                <span className="shrink-0 text-[13px] text-muted-foreground max-sm:hidden">{entry.where}</span>
                <Icon
                  name="enter"
                  className="mr-2 size-3.5 text-muted-foreground opacity-0 in-data-active:opacity-100 max-sm:hidden"
                />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <p className="text-sm font-medium">Nothing matches “{query.trim()}”</p>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Try a look, such as “space”, or a part, such as “card”.
          </p>
          <button
            type="button"
            onClick={() => search("")}
            className="mt-4 h-8 rounded-md border border-border px-3 text-[13px] font-medium hover:bg-accent"
          >
            Clear search
          </button>
        </div>
      )}

      <div className="flex h-9 items-center gap-4 border-t border-border px-5 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <kbd className="font-sans">↑↓</kbd> Navigate
        </span>
        <span className="flex items-center gap-1.5">
          <kbd className="font-sans">↵</kbd> Open
        </span>
        <span className="ml-auto tabular-nums">
          {matches.length} {matches.length === 1 ? "result" : "results"}
        </span>
      </div>
    </dialog>
  );
}
