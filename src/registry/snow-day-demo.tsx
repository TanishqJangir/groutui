"use client";

import { Snowflake } from "lucide-react";
import { useState, type ReactNode } from "react";
import { SnowDay } from "./ui/snow-day/snow-day";

// The scene with a snowflake button in the top right corner that turns the snow off and on.
export function SnowDayDemo({ children }: { children: ReactNode }) {
  const [snowing, setSnowing] = useState(true);
  return (
    <SnowDay snowing={snowing} className="h-dvh">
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
      {children}
    </SnowDay>
  );
}
