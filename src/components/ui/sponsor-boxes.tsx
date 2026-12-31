import Link from "next/link";
import type { CSSProperties } from "react";
import { getSponsorship } from "@/features/sponsor/dodo";
import { PLACES } from "@/features/sponsor/rules";
import { CornerArrow } from "./sponsor-slot";

const box =
  "group @container flex min-h-36 flex-col justify-between rounded-[3px] bg-muted p-5 transition-colors duration-200 hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-foreground md:min-h-60 lg:p-7";
// Large, but never wider than its box: a letter is about .6 of the font size wide.
const nameLook = "block truncate text-[length:min(3rem,100cqi/(var(--letters)*.6))] leading-[1.2] font-[540] tracking-[-0.045em]";
const quiet = "text-muted-foreground transition-colors duration-200 group-hover:text-primary-foreground";

// One box for each sponsor's place, above the footer: a brand in those that are taken, the way to get one in the others.
export async function SponsorBoxes({ className = "" }: { className?: string }) {
  const { sponsors } = await getSponsorship();
  return (
    <aside aria-labelledby="sponsors" className={`mx-auto w-full pb-10 lg:pb-14 ${className}`}>
      <h2 id="sponsors" className="scroll-mt-10 text-2xl font-[520] tracking-[-0.025em] lg:text-3xl">Sponsors</h2>
      <ul className="mt-6 grid gap-[3px] overflow-hidden rounded-2xl md:grid-cols-3 lg:mt-8 [&>li]:grid">
        {sponsors.map(({ name, href }, i) => (
          <li key={i}>
            <a href={href} target="_blank" rel="sponsored noopener" className={box}>
              <CornerArrow />
              <span>
                <span className={nameLook} style={{ "--letters": name.length } as CSSProperties}>{name}</span>
                <span className={`mt-1 block text-[15px] ${quiet}`}>Visit site</span>
              </span>
            </a>
          </li>
        ))}
        {Array.from({ length: Math.max(0, PLACES - sponsors.length) }, (_, i) => (
          <li key={`open-${i}`}>
            <Link href="/sponsor" className={box}>
              <CornerArrow />
              <span>
                <span className={`${nameLook} ${quiet}`} style={{ "--letters": 12 } as CSSProperties}>Your product</span>
                <span className="mt-1 block text-[15px] text-balance">Be there when someone starts their next website</span>
                <span className="mt-4 inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors duration-200 group-hover:bg-primary-foreground group-hover:text-primary">Claim slot</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
