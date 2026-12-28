import type { ReactNode } from "react";

// An inked portrait on grey-blue canvas: a red bob with a fringe over the eyes, and a rust jumper.
// Anything inside sits on top.
export function RedFringe({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#acb5b0] ${className}`}>
      <div aria-hidden="true" className="@container-size pointer-events-none absolute inset-0 -z-10">
        {/* The picture, 2400 by 1944, stands on the bottom edge. On a wide, short box it goes lower, so that the hair, which
            starts at 45.6% of the width, leaves 45% of the box empty for the content. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
        <img
          src="/demo/red-fringe/portrait.webp"
          alt=""
          className="size-full object-cover object-[50%_min(0px,max(100cqh-81cqw,45cqh-45.6cqw))] [@container(min-aspect-ratio:2.6)]:object-[50%_82%]"
        />
      </div>
      {children}
    </div>
  );
}
