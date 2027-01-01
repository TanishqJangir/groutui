import type { ReactNode } from "react";
import { getStars } from "@/lib/github";
import { siteConfig } from "@/lib/site";
import { CoffeeLink, HomeLink, SiteNav } from "./site-nav";
import { ThemeToggle } from "./theme-toggle";

// 1234 as 1.2K.
const compact = new Intl.NumberFormat("en", { notation: "compact" });

// On the server, so it can read the star count. Without a count, or any stars yet, it is only the icon.
async function GitHubLink() {
  const stars = await getStars();
  return (
    <a
      href={siteConfig.repoUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={!stars ? "Grout UI on GitHub" : `Grout UI on GitHub, ${stars} ${stars === 1 ? "star" : "stars"}`}
      className="flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium tabular-nums text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-4 shrink-0" fill="currentColor">
        <path d="M12 .5A11.5 11.5 0 0 0 8.36 22.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
      </svg>
      {/* The narrowest phones have no room for it beside the search button. */}
      {!!stars && <span className="max-[359px]:hidden">{compact.format(stars)}</span>}
    </a>
  );
}

// The bar across the top of every page. `search` sits left of the icons, `after` right of them (the menu on phones).
export function SiteHeader({ search, after, className = "" }: { search?: ReactNode; after?: ReactNode; className?: string }) {
  return (
    <header className={`flex h-16 shrink-0 items-center justify-between gap-4 px-4 sm:px-6 ${className}`}>
      <div className="flex items-center gap-1">
        <HomeLink />
        <SiteNav className="ml-6 hidden lg:flex" />
      </div>
      <div className="flex items-center gap-1">
        {search}
        {/* Below 1280px only the cup fits, and on phones it is in the menu. */}
        <CoffeeLink className="mx-1.5 hidden h-9 px-2.5 md:flex xl:px-3" text="text-xl max-xl:hidden" />
        <GitHubLink />
        <ThemeToggle />
        {after}
      </div>
    </header>
  );
}
