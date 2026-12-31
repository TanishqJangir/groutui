import Link from "next/link";
import { Logo } from "@/components/ui/icons";
import { siteConfig } from "@/lib/site";
import { library, type LibraryKind } from "@/registry";
import { Cat } from "./drawing";
import { button, frame, heading } from "./styles";

const kinds: LibraryKind[] = ["component", "background", "section", "landing page"];
const link = "rounded-sm py-1 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2";

export function Footer() {
  return (
    <footer className={frame}>
      <div className="flex flex-col items-start justify-between gap-16 pt-24 sm:flex-row sm:items-end lg:pt-36">
        <div className="sm:pb-24">
          <h2 className={heading}>Your wall is waiting.</h2>
          <Link href="/component" className={`${button} mt-8 bg-primary text-primary-foreground hover:bg-primary/85`}>
            Pick your first tile
          </Link>
        </div>
        {/* It moved down here for the quiet. */}
        <svg viewBox="0 -84 132 84" aria-hidden className="w-36 overflow-visible sm:mr-10 lg:w-44">
          <Cat />
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6 border-t border-border pt-16 pb-10 text-sm text-muted-foreground sm:pt-20">
        <p className="flex items-center gap-2.5">
          <Logo className="size-4 text-foreground" />
          <span><span className="text-foreground">Grout UI</span> v{siteConfig.version}</span>
        </p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-1">
          {kinds.map((kind) => {
            const { href, title } = library(kind);
            return <Link key={kind} href={href} className={link}>{title}</Link>;
          })}
          <a href={siteConfig.repoUrl} target="_blank" rel="noopener noreferrer" className={link}>GitHub</a>
        </nav>
      </div>
    </footer>
  );
}
