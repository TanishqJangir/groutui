import Link from "next/link";
import { getSponsorship } from "@/features/sponsor/dodo";
import { SponsorNames } from "./sponsor-names";
import { SponsorSlot } from "./sponsor-slot";

// The place at the top of the library pages, or while it is empty, the way to get it.
export async function SponsorLink({ className = "" }: { className?: string }) {
  const { sponsors } = await getSponsorship();
  const look = `group rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`;
  if (sponsors.length) return <SponsorNames sponsors={sponsors} className={look} />;
  return (
    <Link href="/sponsor" className={look}>
      <SponsorSlot action="Claim slot" />
    </Link>
  );
}
