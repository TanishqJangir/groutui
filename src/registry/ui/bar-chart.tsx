"use client";

import { cn } from "@/lib/utils";
import { Change, ChartCard, Columns, GREY, Headroom, Key, Plot, Reading, against, compare, glide, middle, say, scaleOf, usePick } from "./chart-kit";

export type BarView = {
  // The word on the switch, such as This week.
  name: string;
  // `before` is the same bar one period earlier, drawn in grey next to it.
  data: { label: string; value: number; before?: number }[];
  // What the bars and the grey ones are called, as in the middle of a sentence: this week, last week.
  names?: [now: string, before: string];
};

// A bar for each label with the period before next to it, and a soft light on the picked one.
export function BarChart({
  title,
  views,
  color = "#1f9a83",
  prefix = "",
  suffix = "",
  className = "",
}: {
  title: string;
  views: BarView[];
  color?: string;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const all = views.map(({ data }) => data.map(({ value }) => value));
  // The highest bar, until another is picked.
  const { view, picked, shown, pick, setHover, change } = usePick(all.map((list) => list.length), (v) => all[v].indexOf(Math.max(...all[v])));
  const data = views[view]?.data ?? [];
  const names = views[view]?.names ?? ["now", "before"];
  const labels = data.map(({ label }) => label);
  const now = data[shown];
  const write = (n: number) => say(n, prefix, suffix);
  // One scale for every view, so that switching compares them fairly.
  const scale = scaleOf(views.flatMap((v) => v.data.flatMap(({ value, before = value }) => [value, before])));
  const zero = scale.at(0);
  const span = (value: number) => ({ bottom: `${Math.min(zero, scale.at(value))}%`, height: `${Math.abs(scale.at(value) - zero)}%` });
  // Full at the end of a bar, lighter towards zero.
  const fade = (value: number, ink: string, foot: number) => `linear-gradient(to ${value < 0 ? "top" : "bottom"}, ${ink}, color-mix(in oklab, ${ink} ${foot}%, transparent))`;
  const round = (value: number) => (value < 0 ? "rounded-b-md" : "rounded-t-md");
  const { note, trend } = !now
    ? { note: "Nothing to show yet", trend: 0 }
    : now.before !== undefined
      ? against(now.label, now.value, now.before, names[1])
      : { note: compare(labels, all[view], shown, prefix, suffix), trend: shown ? now.value - data[shown - 1].value : 0 };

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
          <Reading
            at={middle(shown, data.length)}
            foot={scale.at(Math.max(0, now.value))}
            label={now.label}
            items={[{ color, text: write(now.value) }, ...(now.before === undefined ? [] : [{ color: GREY, text: write(now.before) }])]}
            change={now.before !== undefined && <Change by={now.value - now.before} color={color} write={write} />}
          />
        )}
        {/* A soft light behind the picked label, from the foot up. */}
        {now && (
          <div
            aria-hidden
            className={cn("absolute inset-y-0 -translate-x-1/2 transition-[left,width]", glide)}
            style={{ left: `${middle(shown, data.length)}%`, width: `${100 / data.length}%`, background: `linear-gradient(to top, color-mix(in oklab, ${color} 16%, transparent), transparent)` }}
          />
        )}
        {data.map(({ value, before }, i) => (
          <div
            key={i}
            aria-hidden
            className={cn("absolute inset-y-0 w-full -translate-x-1/2 transition-[left,opacity]", glide)}
            style={{ left: `${middle(i, data.length)}%`, maxWidth: `min(46px, ${70 / data.length}%)`, opacity: i === shown ? 1 : 0.5 }}
          >
            <div
              className={cn("absolute left-0 transition-[bottom,height] starting:h-0!", glide, round(value), before === undefined ? "w-full" : "w-[58%]")}
              style={{ ...span(value), background: fade(value, color, 38), boxShadow: `inset 0 ${value < 0 ? -1.5 : 1.5}px 0 rgb(255 255 255 / 0.35)` }}
            />
            {before !== undefined && (
              <div className={cn("absolute right-0 w-[34%] transition-[bottom,height] starting:h-0!", glide, round(before))} style={{ ...span(before), background: fade(before, GREY, 30), opacity: 0.6 }} />
            )}
          </div>
        ))}
        <Columns
          labels={labels}
          describe={(i) => `${labels[i]}: ${write(data[i].value)}${data[i].before === undefined ? "" : `, ${names[1]} ${write(data[i].before!)}`}`}
          picked={picked}
          shown={shown}
          onPick={pick}
          onHover={setHover}
        />
      </Plot>
    </ChartCard>
  );
}
