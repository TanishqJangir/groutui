"use client";

import type { MouseEvent } from "react";
import { cn } from "@/lib/utils";
import { ChartCard, colourOf, focus, glide, say, usePick } from "./chart-kit";

export type DonutView = {
  // The word on the switch, such as Weekday.
  name: string;
  // Clockwise from the top. Keep the same order in every view, so that a part keeps its colour.
  data: { label: string; value: number; color?: string }[];
};

// One for each percent.
const TICKS = Array.from({ length: 100 }, (_, i) => i);

// Parts of a whole as a ring of a hundred ticks, with a list that says how much each one is.
export function DonutChart({
  title,
  views,
  prefix = "",
  suffix = "",
  className = "",
}: {
  title: string;
  views: DonutView[];
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  // Nothing is picked to begin with: the middle shows the whole.
  const { view, picked, shown, pick, setHover, change } = usePick(views.map(({ data }) => data.length), () => -1);
  const parts = (views[view]?.data ?? []).map((part, i) => ({ ...part, value: Math.max(0, part.value) || 0, color: colourOf(i, part.color) }));
  const whole = parts.reduce((sum, { value }) => sum + value, 0);
  const write = (n: number) => say(n, prefix, suffix);
  const share = (value: number) => (whole ? (value / whole) * 100 : 0);
  const now = parts[shown];
  // Which part a place on the ring belongs to, from 0 to 100 clockwise.
  const partAt = (place: number) => {
    let end = 0;
    return whole ? parts.findIndex(({ value }) => place < (end += share(value))) : -1;
  };
  const under = (e: MouseEvent) => {
    const { left, top, width } = e.currentTarget.getBoundingClientRect();
    const [dx, dy] = [e.clientX - left - width / 2, e.clientY - top - width / 2];
    const away = Math.hypot(dx, dy) / width;
    return away < 0.28 || away > 0.5 ? -1 : partAt(((Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1) * 100);
  };
  const toggle = (i: number) => pick(i === picked ? -1 : i);

  return (
    <ChartCard title={title} views={views.map(({ name }) => name)} view={view} onView={change} className={className}>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-6">
        <div className="relative size-52 shrink-0">
          <svg
            viewBox="0 0 120 120"
            aria-hidden
            className="size-full cursor-pointer"
            fill="none"
            strokeWidth="1.7"
            strokeLinecap="round"
            onPointerMove={(e) => {
              const i = under(e);
              if (e.pointerType === "mouse") setHover(i < 0 ? null : i);
            }}
            onPointerLeave={() => setHover(null)}
            onClick={(e) => under(e) >= 0 && toggle(under(e))}
          >
            {TICKS.map((tick) => {
              const i = partAt(tick + 0.5);
              return (
                <path
                  key={tick}
                  d={now && i === shown ? "M60 3V23" : "M60 8V23"}
                  transform={`rotate(${(tick + 0.5) * 3.6} 60 60)`}
                  className={cn("transition-[d,stroke,opacity]", glide)}
                  style={{ stroke: parts[i]?.color ?? "var(--border)", opacity: now && i !== shown ? 0.28 : 1 }}
                />
              );
            })}
          </svg>
          <div aria-hidden className="pointer-events-none absolute inset-0 grid place-content-center px-9 text-center">
            <span className="text-3xl leading-none font-semibold tracking-[-0.04em]">{now ? `${Math.round(share(now.value))}%` : write(whole)}</span>
            <span className="mt-1.5 text-xs text-balance text-muted-foreground">{now ? now.label : "in all"}</span>
          </div>
        </div>

        <ul className="min-w-52 flex-1 text-sm">
          {parts.map(({ label, value, color }, i) => (
            <li key={label}>
              <button
                type="button"
                aria-pressed={i === picked}
                onClick={() => toggle(i)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHover(i)}
                onPointerLeave={() => setHover(null)}
                className={cn("flex w-full cursor-pointer items-center gap-2.5 border-b border-border py-2 text-left transition-[opacity]", glide, focus, now && i !== shown && "opacity-45")}
              >
                <span aria-hidden className="size-2.5 rounded-full" style={{ background: color }} />
                {label}
                <span className="ml-auto text-muted-foreground tabular-nums">{Math.round(share(value))}%</span>
                <span className="min-w-12 text-right font-medium tabular-nums">{write(value)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </ChartCard>
  );
}
