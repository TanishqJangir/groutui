"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/utils";

export type Hill = {
  label: string;
  // Both as positive numbers: `in` is the hill, `out` its reflection.
  in: number;
  out: number;
};

export type HillView = {
  // The word that switches to it, such as Monthly.
  name: string;
  data: Hill[];
};

// Of the hills and their reflections, in pixels.
const HEIGHT = 360;
// The strip between the hills and their reflections, where the names stand.
const SHORE = 34;
// Room for a number above the highest hill and below the deepest reflection.
const ROOM = 30;

const amount = (n: number) => (Number.isFinite(n) ? Math.max(0, n) : 0);
const plain = (n: number) => n.toLocaleString("en-US");
const bestOf = (nets: number[]) => Math.max(0, nets.indexOf(Math.max(...nets)));
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground/50";
const glide = "duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

// What came in as a range of hills, and what went out as their reflection. The solid part of a hill is what was left.
export function MirrorHills({
  title,
  views,
  names = ["in", "out", "left over"],
  hill = "#e0561a",
  water = "#7a5bb5",
  format = plain,
  className = "",
}: {
  title: string;
  views: HillView[];
  names?: [string, string, string];
  hill?: string;
  water?: string;
  format?: (amount: number) => string;
  className?: string;
}) {
  const range = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  // The picked hill of each view. Until one is picked, the best.
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [hover, setHover] = useState<number | null>(null);

  const at = Math.min(current, views.length - 1);
  const hills = (views[at]?.data ?? []).map((row) => ({ label: row.label, up: amount(row.in), down: amount(row.out) }));
  if (!hills.length)
    return (
      <div className={cn("grid place-items-center text-sm text-muted-foreground", className)} style={{ height: HEIGHT }}>
        {title} has no entries yet.
      </div>
    );

  const nets = hills.map(({ up, down }) => up - down);
  const last = hills.length - 1;
  const picked = Math.min(picks[at] ?? bestOf(nets), last);
  const shown = Math.min(hover ?? picked, last);
  const [highest, deepest] = [Math.max(...hills.map(({ up }) => up)), Math.max(...hills.map(({ down }) => down))];
  // Both sides share one scale.
  const scale = (HEIGHT - SHORE - ROOM * 2) / (highest + deepest || 1);
  const shore = ROOM + highest * scale;
  // Each hill reaches the middle of its neighbours, and the outer ones end at the edges.
  const pitch = 100 / (hills.length + 1);

  const pick = (i: number) => setPicks((now) => ({ ...now, [at]: i }));
  const under = (e: PointerEvent) => {
    const { left, width } = range.current!.getBoundingClientRect();
    return Math.min(Math.max(Math.round(((e.clientX - left) / width) * (hills.length + 1)) - 1, 0), last);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "mouse") setHover(under(e));
    else if (e.buttons) pick(under(e));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const next = { ArrowRight: picked + 1, ArrowLeft: picked - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const i = Math.min(Math.max(next, 0), last);
    setHover(null);
    pick(i);
    range.current?.querySelectorAll("button")[i].focus();
  };

  const net = nets[shown];
  const { label } = hills[shown];
  const change = shown ? net - nets[shown - 1] : 0;
  const story =
    shown === 0
      ? "where it starts"
      : net > Math.max(...nets.slice(0, shown))
        ? "the best so far"
        : change
          ? `${format(Math.abs(change))} ${change > 0 ? "more" : "less"} than ${hills[shown - 1].label}`
          : `the same as ${hills[shown - 1].label}`;
  const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${format(Math.abs(n))}`;

  return (
    <section aria-label={title} className={cn("w-full text-center font-sans text-foreground", className)}>
      <h3 className="text-sm text-muted-foreground">{title}</h3>
      <p className="mt-2 text-[clamp(1.75rem,6vw,2.75rem)] leading-tight font-medium tracking-[-0.04em]">
        {signed(net)} {names[2]}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {label}, {story}
      </p>

      <div
        ref={range}
        role="group"
        aria-label={`${title}, ${views[at].name}`}
        className="relative mt-4 cursor-pointer touch-pan-y select-none"
        style={{ height: HEIGHT }}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => !e.button && pick(under(e))}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setHover(null)}
      >
        {hills.map(({ label, up, down }, i) => {
          const lit = i === shown;
          const kept = nets[i];
          return (
            // By place, so that on a new view the same hills spread and rise to their new values.
            <div
              key={i}
              className={cn("pointer-events-none absolute inset-y-0 transition-[left,width]", glide, lit && "z-10")}
              style={{ left: `${i * pitch}%`, width: `${pitch * 2}%` }}
            >
              <Slope size={up * scale} solid={Math.max(0, kept) * scale} color={hill} lit={lit} style={{ bottom: HEIGHT - shore }} />
              <Slope size={down * scale} solid={Math.max(0, -kept) * scale} color={water} lit={lit} style={{ top: shore + SHORE }} mirrored />
              <button
                type="button"
                tabIndex={i === picked ? 0 : -1}
                aria-pressed={i === picked}
                aria-label={`${label}: ${format(up)} ${names[0]}, ${format(down)} ${names[1]}, ${signed(kept)} ${names[2]}`}
                onClick={() => pick(i)}
                className={cn(
                  "pointer-events-auto absolute left-1/2 -translate-x-1/2 cursor-pointer rounded-sm px-0.5 text-[11px] transition-[top,color] sm:px-1.5 sm:text-[13px]",
                  glide,
                  focus,
                  lit ? "font-semibold text-foreground" : "text-muted-foreground",
                )}
                style={{ top: shore, height: SHORE }}
              >
                {label}
              </button>
              {[up, down].map((value, side) => (
                <span
                  key={side}
                  aria-hidden
                  className={cn("absolute left-1/2 -translate-x-1/2 text-sm/6 font-semibold whitespace-nowrap tabular-nums transition-[top,opacity]", glide)}
                  style={{ top: side ? shore + SHORE + value * scale + 3 : shore - value * scale - 27, opacity: lit ? 1 : 0 }}
                >
                  {format(value)}
                  <span className="font-normal text-muted-foreground"> {names[side]}</span>
                </span>
              ))}
            </div>
          );
        })}
      </div>

      {views.length > 1 && (
        <div role="group" aria-label="Period" className="mt-4 flex justify-center gap-6 text-sm">
          {views.map(({ name }, i) => (
            <button
              key={name}
              type="button"
              aria-pressed={i === at}
              onClick={() => {
                setCurrent(i);
                setHover(null);
              }}
              className={cn(
                "cursor-pointer border-b-2 border-transparent pb-1 text-muted-foreground transition-colors hover:text-foreground aria-pressed:border-current aria-pressed:font-medium aria-pressed:text-foreground",
                focus,
              )}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

// One side of a hill: faint to its full height, and solid up to `solid`.
function Slope({
  size,
  solid,
  color,
  lit,
  mirrored = false,
  style,
}: {
  size: number;
  solid: number;
  color: string;
  lit: boolean;
  mirrored?: boolean;
  style: { top?: number; bottom?: number };
}) {
  const cut = size ? (1 - solid / size) * 100 : 100;
  const shape = (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" fill={color}>
      <path d="M0 100C30 100 34 0 50 0S70 100 100 100Z" />
    </svg>
  );
  return (
    <span aria-hidden className={cn("absolute inset-x-0 transition-[height,top,bottom] starting:h-0!", glide)} style={{ ...style, height: size }}>
      <span className={cn("absolute inset-0", mirrored && "-scale-y-100")}>
        <span className={cn("absolute inset-0 transition-[opacity]", glide)} style={{ opacity: lit ? 0.42 : 0.16 }}>
          {shape}
        </span>
        <span className={cn("absolute inset-0 transition-[opacity,clip-path]", glide)} style={{ opacity: lit ? 1 : 0.26, clipPath: `inset(${cut}% 0 0 0)` }}>
          {shape}
        </span>
      </span>
    </span>
  );
}
