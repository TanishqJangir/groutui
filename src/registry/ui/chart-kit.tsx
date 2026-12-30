"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

// What the simple charts share: the card, the switch, round scales, and a row of labels to pick from.

export const glide = "duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
export const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/50";

// Six colours that stay apart for colour-blind readers, on light and dark cards. After those, grey.
const COLOURS = ["#3563c9", "#c4820f", "#1f9a83", "#c4452f", "#8a5fc0", "#7d8a2a"];
export const colourOf = (i: number, own?: string) => own ?? COLOURS[i] ?? "#85858c";

export const say = (n: number, prefix = "", suffix = "") =>
  `${n < 0 ? "−" : ""}${prefix}${Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: 1 })}${suffix}`;

// "Fri, 34 more than Thu"
export function compare(labels: string[], values: number[], i: number, prefix = "", suffix = "") {
  if (!i) return labels[0];
  const change = values[i] - values[i - 1];
  return change
    ? `${labels[i]}, ${say(Math.abs(change), prefix, suffix)} ${change > 0 ? "more" : "less"} than ${labels[i - 1]}`
    : `${labels[i]}, the same as ${labels[i - 1]}`;
}

// Round numbers from below the lowest value to above the highest, about four steps apart.
export function scaleOf(values: number[], fromZero = true) {
  const known = values.filter(Number.isFinite);
  let low = Math.min(...known, fromZero ? 0 : Infinity);
  let high = Math.max(...known, fromZero ? 0 : -Infinity);
  if (!known.length) [low, high] = [0, 1];
  if (low === high) [low, high] = fromZero ? [0, 1] : [low - 1, high + 1];
  const rough = (high - low) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = power * [1, 2, 2.5, 5, 10].find((n) => n * power >= rough * 0.999)!;
  const [first, last] = [Math.floor(low / step + 1e-9), Math.ceil(high / step - 1e-9)];
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => +((first + i) * step).toPrecision(12));
  const [bottom, top] = [ticks[0], ticks[ticks.length - 1]];
  // How far up a value is, from 0 to 100.
  return { ticks, at: (value: number) => ((value - bottom) / (top - bottom)) * 100 };
}

// A smooth line through points in a box of 100 by 100. It never swings past a value.
export function smoothLine(points: [x: number, y: number][]) {
  const n = points.length;
  if (n < 2) return "";
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const lean = points.map((_, i) => {
    if (i === 0 || i === n - 1) return slope[i ? n - 2 : 0];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return points.reduce((path, [x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [px, py] = points[i - 1];
    const third = (x - px) / 3;
    return `${path}C${px + third} ${py + lean[i - 1] * third} ${x - third} ${y - lean[i] * third} ${x} ${y}`;
  }, "");
}

// Which view is on, and which of its items is picked or under the cursor. `start` is the item before any is picked.
export function usePick(counts: number[], start: (view: number) => number) {
  const [current, setCurrent] = useState(0);
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [hover, setHover] = useState<number | null>(null);
  const view = Math.max(0, Math.min(current, counts.length - 1));
  const last = (counts[view] ?? 0) - 1;
  const picked = last < 0 ? -1 : Math.min(picks[view] ?? start(view), last);
  return {
    view,
    picked,
    shown: Math.min(hover ?? picked, last),
    setHover,
    pick: (i: number, of = view) => setPicks((now) => ({ ...now, [of]: i })),
    change: (next: number) => {
      setCurrent(next);
      setHover(null);
    },
  };
}

export function ChartCard({
  title,
  value,
  note,
  trend,
  views,
  view,
  onView,
  legend,
  className,
  children,
}: {
  title: string;
  value?: string;
  note?: string;
  // Turns the arrow before the note up or down. Without it there is no arrow.
  trend?: number;
  views: string[];
  view: number;
  onView: (view: number) => void;
  legend?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={cn("w-full rounded-3xl bg-background p-5 font-sans text-foreground ring-1 ring-border sm:p-7", className)}
    >
      {/* A longer switch goes below the title where there is no room beside it. */}
      <div className={cn("flex items-start justify-between gap-4", views.length > 2 && "flex-wrap")}>
        <div className="min-w-0">
          <h3 className="text-[15px] text-muted-foreground">{title}</h3>
          {value && <p className="mt-1.5 text-4xl leading-none font-semibold tracking-[-0.04em]">{value}</p>}
        </div>
        {views.length > 1 && (
          <div role="group" aria-label="View" className="relative grid shrink-0 auto-cols-fr grid-flow-col rounded-full bg-muted p-1 text-sm">
            <span
              aria-hidden
              className={cn("absolute inset-y-1 left-1 rounded-full bg-background shadow-xs ring-1 ring-border transition-[translate]", glide)}
              style={{ width: `calc((100% - 0.5rem) / ${views.length})`, translate: `${view * 100}% 0` }}
            />
            {views.map((name, i) => (
              <button
                key={name}
                type="button"
                aria-pressed={i === view}
                onClick={() => onView(i)}
                className={cn("relative cursor-pointer rounded-full px-3 py-1 text-muted-foreground transition-colors hover:text-foreground aria-pressed:text-foreground", focus)}
              >
                {name}
              </button>
            ))}
          </div>
        )}
      </div>
      {note && (
        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
          {!!trend && (
            <svg viewBox="0 0 12 12" className={cn("size-3 shrink-0 transition-[rotate]", glide, trend < 0 && "rotate-90")} fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
              <path d="M2 10 10 2M3.5 2H10v6.5" />
            </svg>
          )}
          {note}
        </p>
      )}
      {children}
      {legend && <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-muted-foreground">{legend}</div>}
    </section>
  );
}

// Fine dots on a tint, the texture of these charts.
export const dots = (color: string) =>
  `radial-gradient(circle, ${color} 0.6px, transparent 1.1px) 0 0 / 6px 6px, color-mix(in oklab, ${color} 8%, transparent)`;

// "Sat, 7% more than last week", and which way it went.
export function against(label: string, value: number, before: number, name: string) {
  const percent = before > 0 ? Math.round((value / before - 1) * 100) : 0;
  const more = value > before ? "more" : "less";
  const how = value === before ? "the same as" : percent ? `${Math.abs(percent)}% ${more} than` : before > 0 ? "about the same as" : `${more} than`;
  return { note: `${label}, ${how} ${name}`, trend: value - before };
}

// A difference, tinted in the colour of the chart, or grey when it is a loss.
export function Change({ by, color, write }: { by: number; color: string; write: (value: number) => string }) {
  return (
    <span
      className="rounded-full px-1.5 py-0.75 text-[11px] leading-none font-medium text-foreground tabular-nums"
      style={{ background: `color-mix(in oklab, ${by < 0 ? "var(--muted-foreground)" : color} 20%, transparent)` }}
    >
      {by > 0 && "+"}
      {write(by)}
    </span>
  );
}

// How far above the plot the box of a reading stands, in pixels.
const BOX = 8;

// A line up from `foot` to a small box with what is there. The plot needs a Headroom above it.
export function Reading({ at, foot = 0, label, items, change }: { at: number; foot?: number; label: string; items: { color: string; text: string }[]; change?: ReactNode }) {
  return (
    <>
      <span
        aria-hidden
        className="absolute w-px -translate-x-1/2 bg-foreground/25 transition-[left,bottom] duration-200 ease-out motion-reduce:transition-none"
        style={{ left: `${at}%`, top: -BOX, bottom: `${foot}%` }}
      />
      {/* Slides along itself as it goes, so it always holds on to the line and never leaves the plot. */}
      <span
        aria-hidden
        className="pointer-events-none absolute z-10 grid gap-1.5 rounded-xl bg-surface px-3 py-2 whitespace-nowrap shadow-lg ring-1 shadow-black/8 ring-border transition-[left,translate] duration-200 ease-out motion-reduce:transition-none"
        style={{ left: `${at}%`, bottom: `calc(100% + ${BOX}px)`, translate: `${-at}% 0` }}
      >
        <span className="flex min-h-4 items-center justify-between gap-4 text-[11px] leading-none text-muted-foreground">
          {label}
          {change}
        </span>
        <span className="flex items-center gap-3.5 text-sm leading-none font-semibold">
          {items.map(({ color, text }, i) => (
            <span key={i} className={cn("flex items-center gap-1.5", color === GREY && "font-medium text-muted-foreground")}>
              <span className="h-3 w-0.75 rounded-full" style={{ background: color }} />
              {text}
            </span>
          ))}
        </span>
      </span>
    </>
  );
}

// Room above a plot for the box of a reading.
export const Headroom = () => <div className="h-12" />;

// The period before is always grey.
export const GREY = "var(--muted-foreground)";

export function Key({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className="size-2 rounded-full" style={{ background: color }} />
      {children}
    </span>
  );
}

// The lines and their numbers, with the chart on top. `foot` is the room for labels below.
export function Plot({
  scale,
  write,
  height,
  foot = 28,
  quiet,
  children,
}: {
  scale: ReturnType<typeof scaleOf>;
  write: (value: number) => string;
  height: number;
  foot?: number;
  // A height, from 0 to 100, whose nearby numbers step aside for another one.
  quiet?: number;
  children: ReactNode;
}) {
  const names = scale.ticks.map(write);
  return (
    <div className="mt-6 text-xs tabular-nums" style={{ paddingLeft: `${Math.max(...names.map((name) => name.length)) + 1.5}ch`, paddingBottom: foot }}>
      <div className="relative" style={{ height }}>
        {scale.ticks.map((tick, i) => (
          <div key={i} aria-hidden className="absolute inset-x-0" style={{ bottom: `${scale.at(tick)}%` }}>
            <div className={cn("h-px", tick ? "bg-foreground/8" : "bg-foreground/25")} />
            <span
              className={cn(
                "absolute right-full bottom-0 translate-y-1/2 pr-3 whitespace-nowrap text-muted-foreground transition-[opacity]",
                quiet !== undefined && Math.abs(scale.at(tick) - quiet) < 7 && "opacity-0",
              )}
            >
              {names[i]}
            </span>
          </div>
        ))}
        {children}
      </div>
    </div>
  );
}

// The middle of a column, as a share of the width.
export const middle = (i: number, count: number) => ((i + 0.5) / count) * 100;

// One column for each label, over the whole plot: to hover, press, slide along with a finger, or walk with the arrow keys.
export function Columns({
  labels,
  describe,
  picked,
  shown,
  most,
  onPick,
  onHover,
}: {
  labels: string[];
  // What a screen reader hears for a column.
  describe: (i: number) => string;
  picked: number;
  // The column whose label stands out. -1 for none.
  shown: number;
  // No more labels than this, evenly apart and counted back from the last.
  most?: number;
  onPick: (i: number) => void;
  onHover: (i: number | null) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const last = labels.length - 1;
  // Long rows name every few only, more of them where there is room. They never change while reading.
  const [few, some] = [Math.ceil(labels.length / (most ?? 7)), Math.ceil(labels.length / (most ?? 12))];
  const under = (e: PointerEvent) => {
    const { left, width } = row.current!.getBoundingClientRect();
    return Math.min(Math.max(Math.floor(((e.clientX - left) / width) * labels.length), 0), last);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const next = { ArrowRight: picked + 1, ArrowLeft: picked - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const i = Math.min(Math.max(next, 0), last);
    onHover(null);
    onPick(i);
    row.current?.querySelectorAll("button")[i].focus();
  };
  return (
    <div
      ref={row}
      className="absolute inset-x-0 top-0 -bottom-7 flex touch-pan-y select-none"
      onKeyDown={onKeyDown}
      onPointerMove={(e) => (e.pointerType === "mouse" ? onHover(under(e)) : onPick(under(e)))}
      onPointerLeave={() => onHover(null)}
    >
      {labels.map((label, i) => (
        <button
          key={i}
          type="button"
          tabIndex={i === picked ? 0 : -1}
          aria-pressed={i === picked}
          aria-label={describe(i)}
          onClick={() => onPick(i)}
          className={cn("relative min-w-0 flex-1 cursor-pointer rounded-md", focus)}
        >
          <span
            className={cn(
              "absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap transition-colors",
              i === shown ? "font-medium text-foreground" : "text-muted-foreground",
              (most ? last - i : i) % few !== 0 && "max-sm:hidden",
              (most ? last - i : i) % some !== 0 && "sm:hidden",
            )}
          >
            {label}
          </span>
        </button>
      ))}
    </div>
  );
}
