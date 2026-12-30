"use client";

import { useRef, type KeyboardEvent, type MouseEvent } from "react";
import { cn } from "@/lib/utils";
import { ChartCard, Key, Plot, focus, glide, say, scaleOf, usePick } from "./chart-kit";

export type Point = { label: string; x: number; y: number };

export type PointView = {
  // The word on the switch, such as City.
  name: string;
  points: Point[];
};

const UNDER = "#0a86a8";
const OVER = "#d0487e";

const move = "transition-[left,bottom,height,width,translate] duration-200 ease-out motion-reduce:transition-none";
const tag = `absolute z-10 rounded-md bg-muted px-1.5 py-1 leading-none font-medium whitespace-nowrap ${move}`;

// The straight line that lies closest to all points: what is usual for each x.
function fit(points: Point[]) {
  const n = points.length;
  const [mx, my] = [points.reduce((sum, { x }) => sum + x, 0) / n, points.reduce((sum, { y }) => sum + y, 0) / n];
  const spread = points.reduce((sum, { x }) => sum + (x - mx) ** 2, 0);
  if (n < 3 || !spread) return null;
  const slope = points.reduce((sum, { x, y }) => sum + (x - mx) * (y - my), 0) / spread;
  return (x: number) => my + slope * (x - mx);
}

// One dot for each thing measured in two ways, tied to the line of what is usual, so the odd ones out show at once.
export function PointChart({
  title,
  views,
  x = {},
  y = {},
  names = ["Below usual", "Above usual"],
  className = "",
}: {
  title: string;
  views: PointView[];
  // What stands before and after the numbers in each direction.
  x?: { prefix?: string; suffix?: string };
  y?: { prefix?: string; suffix?: string };
  names?: [under: string, over: string];
  className?: string;
}) {
  const field = useRef<HTMLDivElement>(null);
  // From left to right, which is also the order of the arrow keys.
  const sets = views.map(({ points }) => {
    const line = fit(points);
    return { line, points: [...points].sort((a, b) => a.x - b.x).map((point) => ({ ...point, off: line ? point.y - line(point.x) : 0 })) };
  });
  // The one furthest from the line, until another is picked.
  const { view, picked, shown, pick, setHover, change } = usePick(
    sets.map(({ points }) => points.length),
    (v) => sets[v].points.reduce((far, { off }, i, all) => (Math.abs(off) > Math.abs(all[far].off) ? i : far), 0),
  );
  const { points, line } = sets[view] ?? { points: [], line: null };
  const last = points.length - 1;
  const now = points[shown];
  const [wide, high] = [scaleOf(points.map((point) => point.x), false), scaleOf(points.map((point) => point.y), false)];
  const [writeX, writeY] = [(n: number) => say(n, x.prefix, x.suffix), (n: number) => say(n, y.prefix, y.suffix)];
  const colour = (off: number) => (off > 0 ? OVER : UNDER);
  const usual = (at: number) => Math.min(100, Math.max(0, high.at(line!(at))));
  const off = now ? Math.round(now.off) : 0;
  const [left, up] = now ? [wide.at(now.x), high.at(now.y)] : [0, 0];
  // The name goes on the far side of the dot from the line, unless it would leave the plot.
  const below = now && now.off < 0 && up > 18;

  const nearest = (e: MouseEvent) => {
    const box = field.current!.getBoundingClientRect();
    const away = points.map((point) =>
      Math.hypot(box.left + (wide.at(point.x) / 100) * box.width - e.clientX, box.bottom - (high.at(point.y) / 100) * box.height - e.clientY),
    );
    return away.indexOf(Math.min(...away));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const next = { ArrowRight: picked + 1, ArrowLeft: picked - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const i = Math.min(Math.max(next, 0), last);
    setHover(null);
    pick(i);
    field.current?.querySelectorAll("button")[i].focus();
  };
  const against = (by: number) => (by ? `, ${writeY(Math.abs(by))} ${by > 0 ? "more" : "less"} than usual` : "");

  return (
    <ChartCard
      title={title}
      value={now ? now.label : "–"}
      note={now ? `${writeX(now.x)}, ${writeY(now.y)}${against(off)}` : "Nothing to show yet"}
      trend={off}
      views={views.map(({ name }) => name)}
      view={view}
      onView={change}
      className={className}
      legend={
        line &&
        names.map((name, i) => (
          <Key key={i} color={i ? OVER : UNDER}>
            {name} <span className="font-medium text-foreground tabular-nums">{points.filter((point) => point.off > 0 === !!i).length}</span>
          </Key>
        ))
      }
    >
      <div className="h-3" />
      <Plot scale={high} write={writeY} height={270} quiet={now && up}>
        {now && (
          <div
            ref={field}
            className="absolute inset-0 cursor-pointer touch-pan-y"
            onKeyDown={onKeyDown}
            onPointerMove={(e) => e.pointerType === "mouse" && setHover(nearest(e))}
            onPointerLeave={() => setHover(null)}
            onClick={(e) => e.detail > 0 && pick(nearest(e))}
          >
            {line && (
              <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
                <path
                  d={`M${wide.at(points[0].x)} ${100 - high.at(line(points[0].x))}L${wide.at(points[last].x)} ${100 - high.at(line(points[last].x))}`}
                  stroke="currentColor"
                  strokeOpacity="0.45"
                  strokeWidth="2"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  className={cn("transition-[d]", glide)}
                />
              </svg>
            )}
            {/* From the dot to both scales, and what it reads there. */}
            <span aria-hidden className={cn("absolute bottom-0 w-px -translate-x-1/2 bg-foreground/15", move)} style={{ left: `${left}%`, height: `${up}%` }} />
            <span aria-hidden className={cn("absolute left-0 h-px translate-y-1/2 bg-foreground/15", move)} style={{ bottom: `${up}%`, width: `${left}%` }} />
            <span aria-hidden className={cn(tag, "right-full mr-1.5 translate-y-1/2")} style={{ bottom: `${up}%` }}>
              {writeY(now.y)}
            </span>
            <span aria-hidden className={cn(tag, "top-full mt-1.5 -translate-x-1/2")} style={{ left: `min(${left}%, 100% - 1.25rem)` }}>
              {writeX(now.x)}
            </span>
            {/* Every dot is tied to the line. The longer the tie, the further from usual. */}
            {line &&
              points.map((point, i) => {
                const [a, b] = [high.at(point.y), usual(point.x)];
                return (
                  <span
                    key={i}
                    aria-hidden
                    className={cn("absolute -translate-x-1/2 rounded-full transition-[left,bottom,height,width,opacity] starting:h-0!", glide)}
                    style={{
                      left: `${wide.at(point.x)}%`,
                      bottom: `${Math.min(a, b)}%`,
                      height: `${Math.abs(a - b)}%`,
                      width: i === shown ? 3 : 1.5,
                      background: colour(point.off),
                      opacity: i === shown ? 1 : 0.35,
                    }}
                  />
                );
              })}
            {points.map((point, i) => (
              <button
                key={i}
                type="button"
                tabIndex={i === picked ? 0 : -1}
                aria-pressed={i === picked}
                aria-label={`${point.label}: ${writeX(point.x)}, ${writeY(point.y)}${against(Math.round(point.off))}`}
                onClick={(e) => !e.detail && pick(i)}
                className={cn(
                  "absolute size-3 -translate-x-1/2 translate-y-1/2 cursor-pointer rounded-full ring-2 ring-background transition-[left,bottom,scale] starting:scale-0",
                  glide,
                  focus,
                  i === shown && "z-10 scale-140",
                )}
                style={{ left: `${wide.at(point.x)}%`, bottom: `${high.at(point.y)}%`, background: colour(point.off) }}
              />
            ))}
            <span
              aria-hidden
              className={cn("pointer-events-none absolute z-20 flex items-center gap-2.5 rounded-xl bg-surface px-2.5 py-1.5 font-medium whitespace-nowrap shadow-lg ring-1 shadow-black/8 ring-border", move)}
              style={{ left: `${left}%`, bottom: `calc(${up}% ${below ? "- 44px" : "+ 16px"})`, translate: `${-left}% 0` }}
            >
              {now.label}
              {off !== 0 && (
                <span
                  className="rounded-full px-1.5 py-0.75 text-[11px] leading-none tabular-nums"
                  style={{ background: `color-mix(in oklab, ${colour(off)} 20%, transparent)` }}
                >
                  {off > 0 && "+"}
                  {writeY(off)}
                </span>
              )}
            </span>
          </div>
        )}
        {wide.ticks.map((tick, i) => (
          <span
            key={tick}
            aria-hidden
            // The last one ends at the edge, to stay inside the card.
            className={cn(
              "absolute top-full pt-2.5 whitespace-nowrap text-muted-foreground transition-[opacity]",
              now && Math.abs(wide.at(tick) - left) < 17 && "opacity-0",
              i === wide.ticks.length - 1 ? "-translate-x-full" : "-translate-x-1/2",
            )}
            style={{ left: `${wide.at(tick)}%` }}
          >
            {writeX(tick)}
          </span>
        ))}
      </Plot>
    </ChartCard>
  );
}
