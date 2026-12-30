"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import { ChartCard, focus, glide, say, usePick } from "./chart-kit";

export type PieView = {
  // The word on the switch, such as Flat white.
  name: string;
  // Keep the same order in every view, so that a slice keeps its tone.
  data: { label: string; value: number; color?: string }[];
};

// Points round the rim of every slice. As all have the same number, one shape can turn into another.
const STEPS = 72;
// How far out the names are, from 0 to 100.
const NAMES = 64;

const spot = (part: number, away: number) => {
  const angle = part * 2 * Math.PI;
  return [Math.sin(angle) * away, -Math.cos(angle) * away].map((n) => n.toFixed(2));
};

function slice(from: number, share: number, radius: number) {
  const rim = Array.from({ length: STEPS + 1 }, (_, k) => spot(from + (share * k) / STEPS, radius));
  return `M${[share === 1 ? rim[0] : ["0", "0"], ...rim].map((point) => point.join(" ")).join("L")}Z`;
}

// Whether a name has room across its slice, on a pie with this radius in pixels.
const fits = (label: string, share: number, radius: number) => label.length * 7 < 2 * radius * (NAMES / 100) * Math.sin(Math.min(share, 0.5) * Math.PI);

// Parts of a whole, with their names on them. The pie turns to bring the picked slice to its reading.
export function PieChart({
  title,
  views,
  color = "#5e3c28",
  prefix = "",
  suffix = "",
  className = "",
}: {
  title: string;
  views: PieView[];
  color?: string;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const names = useRef<HTMLDivElement>(null);
  const pies = views.map(({ data }) => {
    const sizes = data.map(({ value }) => Math.max(0, value) || 0);
    const whole = sizes.reduce((sum, value) => sum + value, 0);
    let end = 0;
    const parts = data.map(({ label, color: own }, i) => {
      const [from, share] = [end, whole ? sizes[i] / whole : 0];
      end += share;
      // From the full colour to a pale one.
      const pale = i / Math.max(1, data.length - 1);
      const tone = own ?? `oklch(from ${color} calc(l + (0.91 - l) * ${pale.toFixed(3)}) calc(c * ${(1 - pale * 0.3).toFixed(3)}) h)`;
      return { label, value: sizes[i], from, share, tone, percent: share && share < 0.005 ? "<1%" : `${Math.round(share * 100)}%` };
    });
    return { parts, whole, largest: sizes.indexOf(Math.max(...sizes)) };
  });
  const { view, picked, shown, pick, setHover, change } = usePick(
    pies.map(({ parts }) => parts.length),
    (v) => pies[v].largest,
  );
  // How far the pie has to turn for a slice to face right.
  const facing = (v: number, i: number) => {
    const part = pies[v]?.parts[i];
    return part ? 90 - (part.from + part.share / 2) * 360 : 0;
  };
  const [turn, setTurn] = useState(() => facing(view, picked));
  // Always the short way round.
  const turnTo = (v: number, i: number) => setTurn((now) => facing(v, i) + 360 * Math.round((now - facing(v, i)) / 360));

  const { parts, whole } = pies[view] ?? { parts: [], whole: 0 };
  const write = (n: number) => say(n, prefix, suffix);
  const now = whole ? parts[shown] : undefined;
  // Only a cursor that moves reads a slice, not one that a slice turns up under.
  const point = (e: PointerEvent, i: number) => e.pointerType === "mouse" && (e.movementX || e.movementY) && setHover(i);
  const choose = (i: number) => {
    setHover(null);
    pick(i);
    turnTo(view, i);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const next = { ArrowRight: picked + 1, ArrowDown: picked + 1, ArrowLeft: picked - 1, ArrowUp: picked - 1, Home: 0, End: parts.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const i = (next + parts.length) % parts.length;
    choose(i);
    names.current?.querySelectorAll("button")[i].focus();
  };

  const slow = "duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
  return (
    <ChartCard
      title={title}
      views={views.map(({ name }) => name)}
      view={view}
      onView={(next) => {
        change(next);
        // The slice in front stays in front.
        const same = pies[next].parts.findIndex(({ label, share }) => share > 0 && label === parts[picked]?.label);
        const i = same < 0 ? pies[next].largest : same;
        pick(i, next);
        turnTo(next, i);
      }}
      className={className}
    >
      <div className="mt-7 mb-1 flex items-center justify-center gap-6 sm:gap-11">
        <div
          ref={names}
          role="group"
          aria-label={title}
          onKeyDown={onKeyDown}
          onPointerLeave={() => setHover(null)}
          className={cn("relative size-42 shrink-0 text-[13px] transition-[rotate] sm:size-66", slow)}
          style={{ rotate: `${turn.toFixed(2)}deg` }}
        >
          <svg aria-hidden viewBox="-100 -100 200 200" className="size-full overflow-visible">
            {!whole && <circle r="100" className="fill-muted" />}
            {parts.map(
              ({ label, from, share, tone }, i) =>
                share > 0 && (
                  <path
                    key={label}
                    d={slice(from, share, i === shown ? 107 : 97)}
                    fill={tone}
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                    className={cn("cursor-pointer stroke-background transition-[d]", glide)}
                    onPointerMove={(e) => point(e, i)}
                    onClick={() => choose(i)}
                  />
                ),
            )}
          </svg>
          {parts.map(({ label, value, from, share, tone, percent }, i) => {
            const [x, y] = share === 1 ? ["0", "0"] : spot(from + share / 2, NAMES);
            return (
              <button
                key={label}
                type="button"
                tabIndex={i === picked ? 0 : -1}
                aria-pressed={i === picked}
                aria-label={`${label}: ${percent}, ${write(value)}`}
                onClick={() => choose(i)}
                onPointerMove={(e) => point(e, i)}
                className={cn(
                  "absolute -translate-1/2 cursor-pointer rounded-sm font-medium whitespace-nowrap transition-[left,top,rotate]",
                  slow,
                  focus,
                  !share && "pointer-events-none",
                  !fits(label, share, 132) ? "opacity-0 focus-visible:opacity-100" : !fits(label, share, 84) && "max-sm:opacity-0",
                )}
                style={{
                  left: `calc(50% + ${x}% / 2)`,
                  top: `calc(50% + ${y}% / 2)`,
                  rotate: `${(-turn).toFixed(2)}deg`,
                  // Black or white, whichever stands out on the tone.
                  color: `oklch(from ${tone} clamp(0.16, (0.66 - l) * 1000, 1) 0 0)`,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div aria-hidden className="w-28 sm:w-40">
          <p className="text-5xl leading-none font-semibold tracking-[-0.05em] tabular-nums sm:text-7xl">{now ? now.percent : "–"}</p>
          <p className="mt-3 text-lg leading-tight font-medium">{now ? now.label : "Nothing yet"}</p>
          {now && (
            <p className="mt-1 text-sm text-muted-foreground tabular-nums">
              {write(now.value)} of {write(whole)}
            </p>
          )}
        </div>
      </div>
    </ChartCard>
  );
}
