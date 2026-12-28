import type { ReactNode } from "react";

// A drawn evening: someone with a laptop sits under a tree on a hill and watches the sun go down over misty mountains.
// Anything inside sits on top.
export function HilltopSunset({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#dac9a6] ${className}`}>
      <div aria-hidden="true" className="@container-size pointer-events-none absolute inset-0 -z-10">
        {/* The picture, 1536 by 1584, stands on the bottom edge. A wide box may hide up to 7cqw of the grass, to keep more of
            the sky. A narrow box keeps the one who sits there in view, left of the middle. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
        <img
          src="/demo/hilltop-sunset/hill.webp"
          alt=""
          className="size-full object-cover object-[16%_min(0px,100cqh-103.1cqw+clamp(0px,66.7cqw-100cqh,7cqw))]"
        />
      </div>
      {children}
    </div>
  );
}
