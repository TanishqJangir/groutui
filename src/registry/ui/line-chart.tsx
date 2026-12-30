"use client";

import { cn } from "@/lib/utils";
import { ChartCard, Columns, Headroom, Key, Plot, Reading, colourOf, compare, glide, middle, say, scaleOf, smoothLine, usePick } from "./chart-kit";

export type LineView = {
  // The word on the switch, such as Today.
  name: string;
  labels: string[];
  // One line each, with a value for every label. The first one leads: the big number is its value.
  lines: { name: string; values: number[]; color?: string }[];
};

// One or more lines over the same labels. Move along them to read every line at that point.
export function LineChart({
  title,
  views,
  prefix = "",
  suffix = "",
  className = "",
}: {
  title: string;
  views: LineView[];
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  // The latest point, until another is picked.
  const { view, picked, shown, pick, setHover, change } = usePick(views.map(({ labels }) => labels.length), (v) => views[v].labels.length - 1);
  const { labels = [], lines = [] } = views[view] ?? {};
  const count = labels.length;
  const write = (n: number) => say(n, prefix, suffix);
  const scale = scaleOf(lines.flatMap(({ values }) => values), false);
  const lead = lines[0]?.values ?? [];
  const some = count > 0 && lines.length > 0;
  const x = some ? middle(shown, count) : 0;
  const [high, low] = some ? [lead.indexOf(Math.max(...lead)), lead.indexOf(Math.min(...lead))] : [0, 0];

  return (
    <ChartCard
      title={title}
      value={some ? write(lead[shown]) : "–"}
      note={some ? compare(labels, lead, shown, prefix, suffix) : "Nothing to show yet"}
      trend={shown > 0 ? lead[shown] - lead[shown - 1] : 0}
      views={views.map(({ name }) => name)}
      view={view}
      onView={change}
      className={className}
      legend={
        some &&
        lines.map(({ name, values, color }, l) => (
          <Key key={name} color={colourOf(l, color)}>
            {name} <span className="font-medium text-foreground tabular-nums">{write(values[shown])}</span>
          </Key>
        ))
      }
    >
      <Headroom />
      <Plot scale={scale} write={write} height={220}>
        {some && (
          <>
            <Reading at={x} label={labels[shown]} items={lines.map(({ values, color }, l) => ({ color: colourOf(l, color), text: write(values[shown]) }))} />
            {/* Twice: faint all the way, and in full up to the point you are reading. */}
            {[false, true].map((read) => (
              <svg
                key={`${count} ${read}`}
                aria-hidden
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 size-full overflow-visible transition-[clip-path] duration-200 ease-out motion-reduce:transition-none"
                fill="none"
                style={read ? { clipPath: `inset(-4px ${100 - x}% -4px 0)` } : { opacity: 0.3 }}
              >
                {lines.map(({ name, values, color }, l) => (
                  <path
                    key={name}
                    d={smoothLine(values.map((value, i) => [middle(i, count), 100 - scale.at(value)]))}
                    stroke={colourOf(l, color)}
                    strokeWidth="2.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    className={cn("transition-[d]", glide)}
                  />
                ))}
              </svg>
            ))}
            {/* The highest and the lowest moment of the first line. */}
            {high !== low &&
              [high, low].map((i, side) => (
                <span
                  key={side}
                  aria-hidden
                  className={cn("absolute text-[11px] leading-none whitespace-nowrap text-muted-foreground transition-[left,bottom]", glide)}
                  style={{ left: `${middle(i, count)}%`, bottom: `${scale.at(lead[i])}%`, translate: `${-middle(i, count)}% ${side ? "22px" : "-12px"}` }}
                >
                  {side ? "Low" : "High"} <span className="font-medium text-foreground">{write(lead[i])}</span>
                </span>
              ))}
            {lines.map(({ name, values, color }, l) => (
              <span
                key={name}
                aria-hidden
                className="absolute size-3 -translate-x-1/2 translate-y-1/2 rounded-full ring-3 ring-background transition-[left,bottom] duration-200 ease-out motion-reduce:transition-none"
                style={{ left: `${x}%`, bottom: `${scale.at(values[shown])}%`, background: colourOf(l, color) }}
              />
            ))}
          </>
        )}
        <Columns
          labels={labels}
          describe={(i) => `${labels[i]}: ${lines.map(({ name, values }) => `${name} ${write(values[i])}`).join(", ")}`}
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
