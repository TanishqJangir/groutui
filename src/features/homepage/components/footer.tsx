import Link from "next/link";
import { Logo } from "@/components/ui/icons";
import { siteConfig } from "@/lib/site";
import { library, type LibraryKind } from "@/registry";
import { frame } from "./styles";

const kinds: LibraryKind[] = ["component", "background", "section", "landing page"];
const link = "rounded-sm py-2 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2";

export function Footer() {
  return (
    <footer className={`${frame} flex flex-wrap items-center justify-between gap-x-10 gap-y-5 pt-16 pb-10 text-sm text-muted-foreground lg:pt-24`}>
      <p className="flex items-center gap-2.5">
        <Logo className="size-4 text-foreground" />
        <span><span className="text-foreground">Grout UI</span> v{siteConfig.version}</span>
      </p>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-7">
        {kinds.map((kind) => {
          const { href, title } = library(kind);
          return <Link key={kind} href={href} className={link}>{title}</Link>;
        })}
        <a href={siteConfig.repoUrl} target="_blank" rel="noopener noreferrer" className={link}>GitHub</a>
      </nav>
    </footer>
  );
}
