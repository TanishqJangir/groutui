import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./icons";
import { GitHubLink, SiteNav } from "./site-nav";
import { ThemeToggle } from "./theme-toggle";

// The bar across the top of every page. `before` sits left of the logo (the
// docs menu button), `after` right of the icons (the docs search, the homepage's menu).
export function SiteHeader({ before, after, className = "" }: { before?: ReactNode; after?: ReactNode; className?: string }) {
  return (
    <header className={`flex h-16 shrink-0 items-center justify-between gap-4 px-4 sm:px-6 ${className}`}>
      <div className="flex items-center gap-1">
        {before}
        <Link
          href="/"
          aria-label="Grout UI home"
          className="flex items-center gap-2.5 rounded-md text-base font-semibold tracking-[-0.02em] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <Logo className="size-5" />
          Grout UI
        </Link>
        <SiteNav className="ml-6 hidden md:flex" />
      </div>
      <div className="flex items-center gap-1">
        <GitHubLink />
        <ThemeToggle />
        {after}
      </div>
    </header>
  );
}
