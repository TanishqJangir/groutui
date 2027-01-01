"use client";

import "@fontsource/cookie/latin-400.css";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useRef } from "react";
import { siteConfig } from "@/lib/site";
import { Icon, Logo } from "./icons";

const links = [
  { href: "/component", label: "Components" },
  { href: "/background", label: "Backgrounds" },
  { href: "/section", label: "Sections" },
  { href: "/landing-page", label: "Landing pages" },
  { href: "/sponsor", label: "Sponsor" },
];

// The logo and name, in the header and in the sidebar of an open component.
export function HomeLink({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="Grout UI home"
      className={`flex items-center gap-2.5 rounded-md text-base font-semibold tracking-[-0.02em] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 ${className}`}
    >
      <Logo className="size-5" />
      Grout UI
    </Link>
  );
}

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
