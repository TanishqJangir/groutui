"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import { Change, ChartCard, Columns, GREY, Headroom, Key, Plot, Reading, against, dots, glide, middle, say, scaleOf, smoothLine, usePick } from "./chart-kit";

export type AreaView = {
  // The word on the switch, such as 6 months.
  name: string;
  // `before` is the same moment one period earlier, drawn as a grey line.
  data: { label: string; value: number; before?: number }[];
  // What the line and the grey one are called, as in the middle of a sentence: this month, last month.
  names?: [now: string, before: string];
};

// A total as it grows, with dots down to the axis and the period before in grey. The part after the point you are reading fades back.
export function AreaChart({
  title,
  views,
  color = "#7c4fd0",
  prefix = "",
  suffix = "",
  className = "",
}: {
  title: string;
  views: AreaView[];
  color?: string;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const id = useId();
  // The latest point, until another is picked.
  const { view, picked, shown, pick, setHover, change } = usePick(views.map(({ data }) => data.length), (v) => views[v].data.length - 1);
  const data = views[view]?.data ?? [];
  const count = data.length;
  const write = (n: number) => say(n, prefix, suffix);
  const scale = scaleOf(data.flatMap(({ value, before = value }) => [value, before]));
  const line = smoothLine(data.map(({ value }, i) => [middle(i, count), 100 - scale.at(value)]));
  const base = 100 - scale.at(0);
  const names = views[view]?.names ?? ["now", "before"];
  const greyLine = smoothLine(data.flatMap(({ before }, i): [number, number][] => (before === undefined ? [] : [[middle(i, count), 100 - scale.at(before)]])));
  const [first, now] = [data[0], data[shown]];
  const growth = now && shown && first.value > 0 ? Math.round((now.value / first.value - 1) * 100) : 0;
  // Against the same moment before, or else against the first point.
  const { note, trend } = !now
    ? { note: "Nothing to show yet", trend: 0 }
    : now.before !== undefined
      ? against(now.label, now.value, now.before, names[1])
      : { note: growth ? `${now.label}, ${growth > 0 ? "up" : "down"} ${Math.abs(growth)}% since ${first.label}` : now.label, trend: growth };
  const x = count ? middle(shown, count) : 0;
  const lead = now?.before === undefined ? 0 : now.value - now.before;

  return (
    <ChartCard
      title={title}
      value={now ? write(now.value) : "–"}
      note={note}
      trend={trend}
      views={views.map(({ name }) => name)}
      view={view}
      onView={change}
      className={className}
      legend={
        data.some(({ before }) => before !== undefined) && (
          <>
            <Key color={color}>
              <span className="first-letter:uppercase">{names[0]}</span> <span className="font-medium text-foreground tabular-nums">{write(now.value)}</span>
            </Key>
            <Key color={GREY}>
              <span className="first-letter:uppercase">{names[1]}</span> <span className="font-medium text-foreground tabular-nums">{now.before === undefined ? "–" : write(now.before)}</span>
            </Key>
          </>
        )
      }
    >
      <Headroom />
      <Plot scale={scale} write={write} height={220}>
        {now && (
          <>
            <svg key={count} aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full text-muted-foreground">
              <path
                d={greyLine}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.65"
                strokeWidth="2"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className={cn("transition-[d]", glide)}
              />
            </svg>
            {[false, true].map((read) => (
              <div
                key={`${count} ${read}`}
                aria-hidden
                className="absolute inset-0 transition-[clip-path] duration-200 ease-out motion-reduce:transition-none"
                style={read ? { clipPath: `inset(-4px ${100 - x}% -4px 0)` } : { opacity: 0.35 }}
              >
                {/* The dots are a plain background cut to the area, so they stay round at any width. */}
                <div
                  className="absolute inset-0"
                  style={{
                    clipPath: `url(#${id}${read})`,
                    background: dots(color),
                    // Gone by the time they reach the zero line.
                    maskImage: `linear-gradient(#000, transparent ${base}%)`,
                  }}
                />
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
                  <clipPath id={`${id}${read}`} clipPathUnits="objectBoundingBox">
                    <path
                      transform="scale(0.01)"
                      d={`${line}L${middle(count - 1, count)} ${base}L${middle(0, count)} ${base}Z`}
                      className={cn("transition-[d]", glide)}
                    />
                  </clipPath>
                  <path d={line} fill="none" stroke={color} strokeWidth="2.25" strokeLinecap="round" vectorEffect="non-scaling-stroke" className={cn("transition-[d]", glide)} />
                </svg>
              </div>
            ))}
            <Reading
              at={x}
              label={now.label}
              items={[{ color, text: write(now.value) }, ...(now.before === undefined ? [] : [{ color: GREY, text: write(now.before) }])]}
              change={now.before !== undefined && <Change by={lead} color={color} write={write} />}
            />
            {/* Thick across the gap between the two. */}
            {now.before !== undefined && (
              <span
                aria-hidden
                className="absolute w-0.75 -translate-x-1/2 transition-[left,bottom,height] duration-200 ease-out motion-reduce:transition-none"
                style={{
                  left: `${x}%`,
                  bottom: `${Math.min(scale.at(now.value), scale.at(now.before))}%`,
                  height: `${Math.abs(scale.at(now.value) - scale.at(now.before))}%`,
                  background: lead < 0 ? GREY : color,
                }}
              />
            )}
            <span
              aria-hidden
              className="absolute size-3.5 -translate-x-1/2 translate-y-1/2 rounded-full ring-3 ring-background transition-[left,bottom] duration-200 ease-out motion-reduce:transition-none"
              style={{ left: `${x}%`, bottom: `${scale.at(now.value)}%`, background: color }}
            />
            {now.before !== undefined && (
              <span
                aria-hidden
                className="absolute size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-muted-foreground bg-background transition-[left,bottom] duration-200 ease-out motion-reduce:transition-none"
                style={{ left: `${x}%`, bottom: `${scale.at(now.before)}%` }}
              />
            )}
          </>
        )}
        <Columns
          labels={data.map(({ label }) => label)}
          describe={(i) => `${data[i].label}: ${write(data[i].value)}${data[i].before === undefined ? "" : `, ${names[1]} ${write(data[i].before!)}`}`}
          picked={picked}
          shown={-1}
          most={6}
          onPick={pick}
          onHover={setHover}
        />
      </Plot>
    </ChartCard>
  );
}
