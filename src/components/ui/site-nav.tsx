"use client";

import "@fontsource/cookie/latin-400.css";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useRef } from "react";
import { siteConfig } from "@/lib/site";
import { Icon } from "./icons";

const links = [
  { href: "/component", label: "Components" },
  { href: "/background", label: "Backgrounds" },
  { href: "/section", label: "Sections" },
  { href: "/landing-page", label: "Landing pages" },
  { href: "/sponsor", label: "Sponsor" },
];

// The site's main links, shared by the header and the homepage.
export function SiteNav({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className={`items-center gap-0.5 ${className}`}>
      {links.map(({ href, label }) => {
        const inside = pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : inside ? "true" : undefined}
            className="flex h-8 items-center rounded-lg px-2 text-sm font-medium whitespace-nowrap sm:px-3 text-foreground/70 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground/40 aria-[current]:text-foreground"
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

// The links behind one button, for a header too narrow to show them.
export function MobileMenu() {
  const id = useId();
  const menu = useRef<HTMLElement>(null);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        popoverTarget={id}
        aria-label="Menu"
        className="-mr-2 flex size-10 items-center justify-center rounded-full transition-colors hover:bg-muted focus-visible:outline-2"
      >
        <Icon name="menu" className="size-5" />
      </button>
      {/* In the top layer, so placed against the window: under the header, edge to edge. */}
      <nav
        ref={menu}
        id={id}
        popover="auto"
        aria-label="Main"
        className="fixed inset-x-0 top-16 bottom-auto w-full border-b border-border bg-background px-5 py-3 text-foreground transition-opacity duration-150 starting:open:opacity-0"
      >
        {links.map(({ href, label }) => (
          <Link key={href} href={href} onClick={() => menu.current?.hidePopover()} className="flex h-13 items-center text-lg font-medium focus-visible:outline-2">
            {label}
          </Link>
        ))}
        <CoffeeLink className="my-2 flex h-11 w-fit px-4 md:hidden" text="text-2xl" />
      </nav>
    </div>
  );
}

// Buy Me a Coffee's own button in its own colours and font. Made here because their script writes into the page with
// document.write, which does nothing in an app like this.
export function CoffeeLink({ className, text = "" }: { className: string; text?: string }) {
  return (
    <a
      href={siteConfig.coffeeUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Buy me a coffee"
      className={`shrink-0 items-center gap-2 rounded-lg bg-[#fd0] whitespace-nowrap text-black transition-colors hover:bg-[#ffe640] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a small drawing, nothing to optimise */}
      <img src="/buymeacoffee.svg" alt="" className="h-5 w-auto" />
      <span className={`font-[Cookie] leading-none ${text}`}>Buy me a coffee</span>
    </a>
  );
}

export function GitHubLink() {
  return (
    <a
      href={siteConfig.repoUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Grout UI on GitHub"
      className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-4 shrink-0" fill="currentColor">
        <path d="M12 .5A11.5 11.5 0 0 0 8.36 22.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
      </svg>
    </a>
  );
}
