import Link from "next/link";
import { getSponsorship } from "@/features/sponsor/dodo";
import type { Sponsor } from "@/features/sponsor/rules";
import { siteConfig } from "@/lib/site";
import { SponsorNames } from "./sponsor-names";
import { SponsorSlot } from "./sponsor-slot";

// Those who have paid, else the sponsor in site.ts.
export const shownSponsors = (paid: Sponsor[]) => (paid.length || !siteConfig.sponsor ? paid : [siteConfig.sponsor]);

// The place at the top of the library pages, or while it is empty, the way to get it.
export async function SponsorLink({ className = "" }: { className?: string }) {
  const shown = shownSponsors((await getSponsorship()).sponsors);
  const look = `group rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`;
  if (shown.length) return <SponsorNames sponsors={shown} className={look} />;
  return (
    <Link href="/sponsor" className={look}>
      <SponsorSlot action="Sponsor" />
    </Link>
  );
}
