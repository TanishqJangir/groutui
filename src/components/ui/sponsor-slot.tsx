import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icons";

const arrow = "col-start-1 row-start-1 size-5 transition-transform duration-300 ease-snappy motion-reduce:transition-none";

// On hover of the group the arrow leaves by its corner and a second one follows it in.
export function CornerArrow() {
  return (
    <span className="grid size-5 self-end overflow-hidden">
      <Icon name="arrowUpRight" className={`${arrow} group-hover:translate-x-full group-hover:-translate-y-full`} />
      <Icon name="arrowUpRight" className={`${arrow} -translate-x-full translate-y-full group-hover:translate-0`} />
    </span>
  );
}

// A name of 24 letters, the longest allowed, just fits at the smallest.
export const nameSize = (name: string) =>
  `leading-[1.2] font-[560] tracking-[-0.045em] ${name.length > 18 ? "text-base" : name.length > 11 ? "text-xl" : "text-[32px]"}`;

// The sponsor's place: two tiles with a grout line between them, the second one being the button.
// Children take the place of the words that invite a brand.
export function SponsorSlot({
  action = "Visit site",
  children,
}: {
  action?: string;
  children?: ReactNode;
}) {
  return (
    <span className="flex h-24 gap-[3px]">
      <span className="flex min-w-0 flex-1 flex-col justify-between rounded-l-xl rounded-r-[3px] bg-muted px-4 pt-3.5 pb-2 transition-colors group-hover:bg-accent">
        <span className="text-[13px] leading-none text-muted-foreground">Title sponsor</span>
        {children ?? <span className={`truncate ${nameSize("Your brand")}`}>Your brand</span>}
      </span>
      <span className="flex w-24 shrink-0 flex-col justify-between rounded-l-[3px] rounded-r-xl bg-primary px-3.5 pt-3.5 pb-3.5 text-primary-foreground">
        <CornerArrow />
        <span className="text-sm leading-none font-medium whitespace-nowrap">{action}</span>
      </span>
    </span>
  );
}
