import type { ReactNode } from "react";

// A painted portrait: a face under water up to the eyes. Above the waves its dark hair turns into snowy mountains,
// with a red sun behind them.
// Anything inside sits on top.
export function HalfUnder({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#c2c5a5] ${className}`}>
      <div aria-hidden="true" className="@container-size pointer-events-none absolute inset-0 -z-10">
        {/* The picture is 2553 by 1437, with spare sky on top and spare sea at the sides. The scene itself, 1433 by 987 at the
            bottom, always shows whole: as high as a wide box, or as wide as a narrow one. Only a phone, or a strip more than
            2.6 times as wide as high, cuts into it. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
        <img
          src="/demo/half-under/portrait.webp"
          alt=""
          className="absolute bottom-0 left-1/2 h-[max(100cqh,56.4cqw,min(145.6cqh,100.3cqw))] w-auto max-w-none -translate-x-1/2"
        />
      </div>
      {children}
    </div>
  );
}
