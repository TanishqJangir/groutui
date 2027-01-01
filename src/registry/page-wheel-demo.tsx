"use client";

import "@fontsource/dela-gothic-one/latin-400.css";
import { useRef, type ComponentProps } from "react";
import { Playground } from "./playground";
import { PageWheel } from "./ui/page-wheel";
import { PageWheelHero } from "./ui/page-wheel-hero";

// Forty photo prints in the order of the colour wheel (public/demo/page-wheel), ordered around the colour wheel so that neighbours blend. Preview only.
const posters = Array.from({ length: 40 }, (_, i) => `/demo/page-wheel/${String(i + 1).padStart(2, "0")}.webp`);

function PinnedWheel(props: ComponentProps<typeof PageWheel>) {
  const trackRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={trackRef} className="h-[320dvh]">
      <div className="sticky top-0 h-dvh">
        <PageWheel {...props} track={trackRef} />
      </div>
    </div>
  );
}

export function PageWheelDemo() {
  return (
    <Playground
      of={PinnedWheel}
      props={{ images: posters }}
      controls={{
        images: { type: "items", min: 1 },
        speed: { type: "range", min: -6, max: 6, step: 0.1, value: 1 },
        size: { type: "range", min: 0.4, max: 1, step: 0.05, value: 1 },
      }}
    />
  );
}

const display = "font-['Dela_Gothic_One'] leading-[0.86] tracking-[-0.04em]";
const button =
  "inline-flex h-12 items-center bg-[#14110f] px-6 text-sm font-semibold text-[#ffd21f] transition-colors hover:bg-[#e0301e] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14110f]";

// A made-up shop for photo prints. The wheel is its rack, and scrolling hangs the whole rack on the wall.
export function PageWheelHeroDemo() {
  return (
    <Playground
      of={PageWheelHero}
      props={{
        images: posters,
        className: "bg-[#ffd21f] text-[#14110f]",
        title: (
          <h1 className={`px-[3vw] pt-[max(3.5rem,8svh)] text-[24vw] sm:text-center sm:text-[min(15.6vw,32svh)] sm:whitespace-nowrap ${display}`}>
            Wall to wall.
          </h1>
        ),
        children: (
          <>
            <p className="absolute top-5 left-[3.5vw] text-sm font-semibold">Bluetack, the photo print shop</p>
            <div className="absolute bottom-[5svh] left-[3.5vw] w-52 max-sm:w-72 sm:max-lg:w-40">
              <p className="text-base leading-snug font-medium text-pretty">
                Forty photo prints on heavy matte paper. Spin the rack, or scroll to hang them all.
              </p>
              <a href="#" className={`mt-4 ${button}`}>
                Browse the rack
              </a>
            </div>
          </>
        ),
        ending: (
          <div className="bg-[#ffd21f] px-8 py-9 text-center sm:px-14 sm:py-12">
            <p className={`text-[clamp(2.25rem,5vw,4.5rem)] ${display}`}>
              No bare
              <br />
              wall left.
            </p>
            <a href="#" className={`mt-7 ${button}`}>
              Pick your forty
            </a>
          </div>
        ),
      }}
      controls={{
        images: { type: "items", min: 1 },
        speed: { type: "range", min: -6, max: 6, step: 0.1, value: 1 },
      }}
    />
  );
}
