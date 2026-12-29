"use client";

import "@fontsource/instrument-serif";
import { CalendarDays, MountainSnow, Snowflake, Users } from "lucide-react";
import { useState } from "react";
import { SnowCard, SnowScene } from "./snow-scene";

// A page for finding a winter cabin. The snow piles up on the search box, and the snowflake in the top right corner
// turns it off and on. Change the words and the box to your own.
export function SnowDay({ className = "min-h-dvh" }: { className?: string }) {
  const [snowing, setSnowing] = useState(true);
  return (
    <SnowScene snowing={snowing} className={className}>
      <button
        type="button"
        aria-label="Snow"
        aria-pressed={snowing}
        title={snowing ? "Turn off snow" : "Let it snow"}
        onClick={() => setSnowing(!snowing)}
        className={`absolute top-2 right-2.5 grid size-7 cursor-pointer place-items-center rounded-lg transition-colors hover:bg-white/7 focus-visible:outline-2 focus-visible:outline-white ${snowing ? "text-white/93" : "text-white/57"}`}
      >
        <Snowflake aria-hidden className="col-start-1 row-start-1 size-[18px]" strokeWidth={1.5} />
        {/* The slash draws itself across the snowflake. The dark line under it keeps it apart from the flake. */}
        <svg viewBox="0 0 24 24" aria-hidden strokeLinecap="round" className="col-start-1 row-start-1 size-[22px]">
          {["stroke-[#191919] stroke-[3.5]", "stroke-current stroke-[1.5]"].map((line) => (
            <path
              key={line}
              d="M3 3 21 21"
              pathLength={1}
              strokeDasharray="1 2"
              strokeDashoffset={snowing ? 1.2 : 0}
              className={`${line} transition-[stroke-dashoffset] duration-300 motion-reduce:transition-none`}
            />
          ))}
        </svg>
      </button>
      <div className="h-full text-sm text-white/93">
        <div className="mx-auto w-full max-w-[688px] px-4 pt-[calc(28dvh-20px)] pb-3">
          <div className="mb-16 text-center">
            <MountainSnow aria-hidden className="mx-auto size-9 text-[#9cc9ea]" strokeWidth={1.5} />
            <h1 className="mt-3 font-['Instrument_Serif'] text-5xl leading-none text-balance sm:text-6xl">Find a cabin in the snow</h1>
          </div>
          <SnowCard className="rounded-[14px] border border-white/8 bg-[#303030] p-4">
            <input
              type="text"
              aria-label="Where to"
              placeholder="A lake, a village, a mountain"
              className="block w-full bg-transparent pt-1 text-base outline-none placeholder:text-white/57"
            />
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <span className="flex items-center gap-2">
                <CalendarDays aria-hidden className="size-4 text-white/57" strokeWidth={1.5} />
                16 to 18 January
              </span>
              <span className="flex items-center gap-2">
                <Users aria-hidden className="size-4 text-white/57" strokeWidth={1.5} />2 guests
              </span>
              <span className="ml-auto rounded-full bg-[#9cc9ea] px-5 py-2 font-medium text-[#10202c]">Search</span>
            </div>
          </SnowCard>
          <p className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-white/57">
            <span>Log fire</span>
            <span>Hot tub</span>
            <span>Near the slopes</span>
            <span>Dogs welcome</span>
          </p>
        </div>
      </div>
    </SnowScene>
  );
}
