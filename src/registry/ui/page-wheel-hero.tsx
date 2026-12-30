"use client";

import { useRef, type ReactNode } from "react";
import { PageWheel } from "./page-wheel";

// A hero that pins while you scroll. A wheel of cards turns in front of a big title, then the cards fly out
// into a tilted grid that covers the screen, and the ending shows on top.
// It has no background of its own: give it one with className.
export function PageWheelHero({
  images,
  title,
  ending,
  speed,
  className = "",
  children,
}: {
  images: string[];
  title: ReactNode;
  ending?: ReactNode;
  speed?: number;
  className?: string;
  children?: ReactNode;
}) {
  const trackRef = useRef<HTMLElement>(null);
  return (
    // The wheel writes --open (0 to 1) and data-open here while the page scrolls.
    <section ref={trackRef} className={`group/wheel relative h-[320svh] w-full ${className}`}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="absolute inset-0" style={{ opacity: "calc(2 - var(--open, 0) * 2.5)" }}>
          {title}
        </div>
        <div className="absolute inset-0">
          <PageWheel images={images} speed={speed} size={0.76} drop={0.11} track={trackRef} />
        </div>
        {/* Only links and buttons take the pointer here, so the wheel can be dragged through the rest. */}
        <div
          className="pointer-events-none absolute inset-0 group-data-open/wheel:invisible [&_:is(a,button)]:pointer-events-auto"
          style={{ opacity: "calc(1 - var(--open, 0) * 5)" }}
        >
          {children}
        </div>
        <div
          className="pointer-events-none invisible absolute inset-0 grid place-items-center p-6 group-data-open/wheel:visible [&_:is(a,button)]:pointer-events-auto"
          style={{ opacity: "calc(var(--open, 0) * 7 - 6)", translate: "0 calc((1 - var(--open, 0)) * 12rem)" }}
        >
          {ending}
        </div>
      </div>
    </section>
  );
}
