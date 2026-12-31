import Link from "next/link";
import { siteConfig } from "@/lib/site";
import { library, type LibraryKind } from "@/registry";
import { LavenderField } from "./lavender-field";

const kinds: LibraryKind[] = ["component", "background", "section", "landing page"];
const link =
  "inline-block rounded-sm py-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";

// The foot of every page. `className` sets how wide its text is; the field runs from edge to edge.
export function SiteFooter({ className = "" }: { className?: string }) {
  return (
    <footer className="@container w-full">
      <div className={`relative z-10 mx-auto grid w-full gap-y-12 pt-12 lg:grid-cols-2 lg:pt-16 ${className}`}>
        <p className="max-w-[20ch] text-2xl leading-[1.2] font-[520] tracking-[-0.03em] text-balance lg:text-[1.75rem]">
          React components to copy and make your own.
        </p>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-y-10 text-[15px] sm:grid-cols-3">
          <ul className="-my-1.5">
            {kinds.map((kind) => {
              const { href, title } = library(kind);
              return <li key={kind}><Link href={href} className={link}>{title}</Link></li>;
            })}
          </ul>
          <ul className="-my-1.5">
            <li><Link href="/sponsor" className={link}>Sponsor</Link></li>
            <li><a href={siteConfig.repoUrl} target="_blank" rel="noopener noreferrer" className={link}>GitHub</a></li>
            <li><a href={siteConfig.coffeeUrl} target="_blank" rel="noopener noreferrer" className={link}>Buy me a coffee</a></li>
            <li><a href={`mailto:${siteConfig.email}`} className={link}>Contact</a></li>
          </ul>
          <ul className="-my-1.5">
            <li><Link href="/terms" className={link}>Terms</Link></li>
            <li><Link href="/privacy" className={link}>Privacy</Link></li>
            <li className="py-1.5 text-muted-foreground">Version {siteConfig.version}</li>
          </ul>
        </nav>
      </div>
      <LavenderField text={siteConfig.name} />
    </footer>
  );
}
