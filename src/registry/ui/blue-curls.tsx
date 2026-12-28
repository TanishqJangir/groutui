import type { ReactNode } from "react";

// An inked portrait on blush pink canvas: a cloud of ink-blue curls over the eyes, and a jumper to match.
// Anything inside sits on top.
export function BlueCurls({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#e8d2ce] ${className}`}>
      <div aria-hidden="true" className="@container-size pointer-events-none absolute inset-0 -z-10">
        {/* The picture, 2400 by 1944, stands on the bottom edge. On a wide, short box it goes lower, so that the hair, which
            starts at 40.7% of the width, leaves 42% of the box empty for the content. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
        <img
          src="/demo/blue-curls/portrait.webp"
          alt=""
          className="size-full object-cover object-[50%_min(0px,max(100cqh-81cqw,42cqh-40.7cqw))] [@container(min-aspect-ratio:2.6)]:object-[50%_70%]"
        />
      </div>
      {children}
    </div>
  );
}
