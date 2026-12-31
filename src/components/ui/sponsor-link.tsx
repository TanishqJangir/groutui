import Link from "next/link";
import { getSponsorship } from "@/features/sponsor/dodo";
import { siteConfig } from "@/lib/site";
import { SponsorNames } from "./sponsor-names";
import { SponsorSlot } from "./sponsor-slot";

// The place on the library pages: those who have paid, else the sponsor in site.ts, else the way to become one.
export async function SponsorLink({ className = "" }: { className?: string }) {
  const { sponsors } = await getSponsorship();
  const shown = sponsors.length || !siteConfig.sponsor ? sponsors : [siteConfig.sponsor];
  const look = `group rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`;
  if (shown.length) return <SponsorNames sponsors={shown} className={look} />;
  return (
    <Link href="/sponsor" className={look}>
      <SponsorSlot action="Sponsor" />
    </Link>
  );
}
