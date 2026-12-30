"use client";

import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { ChartCard, against, focus, glide, say, usePick } from "./chart-kit";

export type RankView = {
  // The word on the switch, such as Winter.
  name: string;
  // In any order: the chart sorts them.
  // `before` is the value one period earlier, written beside the picked row. It also tells how many places a row has moved.
  data: { label: string; value: number; before?: number }[];
  // What the two values are called, as in the middle of a sentence: this winter, last winter.
  names?: [now: string, before: string];
};

const ROW = 44;

const above = (values: number[], value: number) => values.filter((other) => other > value).length;

// Bars on their side, the longest on top, each with the places it has moved. On a new view the rows trade places.
export function RankChart({
  title,
  views,
  color = "#c4452f",
  prefix = "",
  suffix = "",
  className = "",
}: {
  title: string;
  views: RankView[];
  color?: string;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const list = useRef<HTMLUListElement>(null);
  // Picks go by place, and the leader is the first.
  const { view, picked, shown, pick, setHover, change } = usePick(views.map(({ data }) => data.length), () => 0);
  const data = views[view]?.data ?? [];
  const order = [...data].sort((a, b) => b.value - a.value);
  const place = new Map(order.map(({ label }, i) => [label, i]));
  // By name, so that a row is the same element in every view and can move.
  const rows = [...data].sort((a, b) => a.label.localeCompare(b.label));
  const write = (n: number) => say(n, prefix, suffix);
  // One scale for every view, so that switching compares them fairly.
  const longest = Math.max(0, ...views.flatMap((v) => v.data.map(({ value }) => value))) || 1;
  const [values, then] = [data.map(({ value }) => value), data.flatMap(({ before }) => before ?? [])];
  const names = views[view]?.names ?? ["now", "before"];
  const now = order[shown];
  const read = ({ value, before }: { value: number; before?: number }) => (before === undefined ? { note: write(value), trend: 0 } : against(write(value), value, before, names[1]));
  const was = (before?: number) => (before === undefined ? "" : `was ${write(before)}`);
  // Room after the longest bar for what is written there.
  const room = Math.max(0, ...data.map(({ value, before }) => write(value).length + was(before).length)) + 2;

  const onKeyDown = (e: KeyboardEvent) => {
    const last = data.length - 1;
    const next = { ArrowDown: picked + 1, ArrowUp: picked - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const i = Math.min(Math.max(next, 0), last);
    setHover(null);
    pick(i);
    list.current?.querySelector<HTMLElement>(`[data-place="${i}"]`)?.focus();
  };

  return (
    <ChartCard
      title={title}
      value={now ? now.label : "–"}
      {...(now ? read(now) : { note: "Nothing to show yet" })}
      views={views.map(({ name }) => name)}
      view={view}
      onView={change}
      className={className}
    >
      <div className="relative -mx-2 mt-5 text-sm" style={{ height: rows.length * ROW }}>
        {/* A soft light on the picked row, which slides from one to the next. */}
        {now && (
          <div
            aria-hidden
            className={cn("absolute inset-x-0 top-0 rounded-xl transition-[translate]", glide)}
            style={{ height: ROW, translate: `0 ${shown * ROW}px`, background: `linear-gradient(to right, color-mix(in oklab, ${color} 14%, transparent), color-mix(in oklab, ${color} 3%, transparent))` }}
          />
        )}
        <ul ref={list} onKeyDown={onKeyDown} onPointerLeave={() => setHover(null)}>
          {rows.map(({ label, value, before }) => {
            const i = place.get(label)!;
            const lit = i === shown;
            const moved = before === undefined ? 0 : above(then, before) - above(values, value);
            return (
              <li key={label} className={cn("absolute inset-x-0 top-0 transition-[translate]", glide)} style={{ translate: `0 ${i * ROW}px` }}>
                <button
                  type="button"
                  data-place={i}
                  tabIndex={i === picked ? 0 : -1}
                  aria-pressed={i === picked}
                  aria-label={`${i + 1}. ${label}: ${read({ value, before }).note}${moved ? `, ${moved > 0 ? "up" : "down"} ${Math.abs(moved)}` : ""}`}
                  onClick={() => pick(i)}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setHover(i)}
                  className={cn("flex w-full cursor-pointer items-center rounded-xl px-2 text-left tabular-nums", focus)}
                  style={{ height: ROW }}
                >
                  <span className="w-5 shrink-0 text-muted-foreground">{i + 1}</span>
                  <span className={cn("w-20 shrink-0 truncate pr-2 transition-colors sm:w-24", lit ? "font-medium" : "text-muted-foreground")}>{label}</span>
                  <span className="flex min-w-0 flex-1 items-center gap-2 whitespace-nowrap">
                    <span
                      className={cn("h-5 shrink-0 rounded-md transition-[width,opacity] starting:w-0!", glide)}
                      style={{
                        width: `calc((100% - ${room}ch) * ${Math.max(0, value) / longest})`,
                        opacity: lit ? 1 : 0.5,
                        background: `linear-gradient(to left, ${color}, color-mix(in oklab, ${color} 38%, transparent))`,
                        boxShadow: "inset 0 1.5px 0 rgb(255 255 255 / 0.25)",
                      }}
                    />
                    <span className="font-medium">{write(value)}</span>
                    <span className={cn("text-muted-foreground transition-opacity", !lit && "opacity-0")}>{was(before)}</span>
                  </span>
                  <span className={cn("flex w-7 shrink-0 items-center justify-end gap-0.5 text-xs", moved < 0 && "text-muted-foreground")}>
                    {moved !== 0 && (
                      <>
                        <svg viewBox="0 0 10 10" className={cn("size-2.5", moved < 0 && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 8.5v-7M2 4.5l3-3 3 3" />
                        </svg>
                        {Math.abs(moved)}
                      </>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </ChartCard>
  );
}
