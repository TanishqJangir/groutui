"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/utils";

export type Fold = {
  label: string;
  // How much came in and went out, both as positive numbers.
  in: number;
  out: number;
  // A line about this one, shown while it is picked.
  note?: string;
  // Neighbours with the same group can be folded into one, such as months into a quarter.
  group?: string;
};

// First and last row of a pick.
type Span = [from: number, to: number];
type Bend = { label: string; span: Span };

const TOP = 14;
const FOOT = 34;
const FLOOR = 12;
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground/50";

const amount = (n: number) => (Number.isFinite(n) ? Math.max(0, n) : 0);
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const plain = (n: number) => n.toLocaleString("en-US");
const total = (list: number[], [from, to]: Span) => list.slice(from, to + 1).reduce((sum, n) => sum + n, 0);

// Where every strip of the paper goes: for each row its way down, then for each row its way up.
// A strip is a slice between two levels, leaning right. As a row alone it runs from crease to crease; folded
// into a group it is a part of a longer strip, at the same height as before.
function crease(ins: number[], outs: number[], opening: number, bends: Bend[], width: number, height: number) {
  const count = ins.length;
  const open: number[] = [];
  const peak: number[] = [];
  let level = opening;
  for (const { span } of bends) {
    open.push(level);
    peak.push(level + total(ins, span));
    level = peak[peak.length - 1] - total(outs, span);
  }
  open.push(level);
  const high = Math.max(...peak, ...open);
  const low = Math.min(...open);
  const y = (value: number) => TOP + ((high - value) / (high - low || 1)) * (height - TOP - FLOOR - FOOT);

  const paper = clamp((width / bends.length) * 0.4, 3, 64);
  const pitch = (width - paper) / bends.length;
  // Five numbers a strip: x and y of its lower edge, x and y of its upper edge, and its width.
  const strips = new Float32Array(count * 10);
  bends.forEach(({ span }, b) => {
    const [sumIn, sumOut] = [total(ins, span), total(outs, span)];
    let [up, down] = [0, 0];
    for (let row = span[0]; row <= span[1]; row++) {
      const lean = (part: number, whole: number, i: number) => (whole ? part / whole : i / (span[1] - span[0] + 1));
      const place = row - span[0];
      const left = b * pitch;
      const half = pitch / 2;
      strips.set(
        [
          left + half * lean(up, sumIn, place), y(open[b] + up),
          left + half * lean(up + ins[row], sumIn, place + 1), y(open[b] + up + ins[row]), paper,
        ],
        (count + row) * 5,
      );
      strips.set(
        [
          left + half + half * lean(down + outs[row], sumOut, place + 1), y(peak[b] - down - outs[row]),
          left + half + half * lean(down, sumOut, place), y(peak[b] - down), paper,
        ],
        row * 5,
      );
      up += ins[row];
      down += outs[row];
    }
  });
  const of = bends.flatMap(({ span }, b) => Array<number>(span[1] - span[0] + 1).fill(b));
  return { strips, of, pitch, paper, levels: open.map((value) => ({ value, y: y(value) })) };
}

// One strip of two-sided paper. It climbs by what came in, turns over, and falls by what went out,
// so it lands on the new balance. Drag along it to read any stretch of time.
export function FoldChart({
  data,
  title,
  opening = 0,
  names = ["in", "out"],
  units = ["Each", "Grouped"],
  front = "#0b8457",
  back = "#e56f95",
  format = plain,
  height = 320,
  onPick,
  className = "",
}: {
  data: Fold[];
  title: string;
  opening?: number;
  names?: [string, string];
  units?: [string, string];
  front?: string;
  back?: string;
  format?: (amount: number) => string;
  height?: number;
  onPick?: (rows: [from: number, to: number] | null) => void;
  className?: string;
}) {
  const id = useId();
  const plot = useRef<HTMLDivElement>(null);
  const drawing = useRef<SVGSVGElement>(null);
  const buttons = useRef<HTMLDivElement>(null);
  const now = useRef<Float32Array | null>(null);
  const laid = useRef({ width: 0, height: 0 });
  const press = useRef<{ anchor: number; before: Span | null; moved: boolean } | null>(null);
  const anchor = useRef(0);

  const [width, setWidth] = useState(0);
  const [grouped, setGrouped] = useState(false);
  const [pin, setPin] = useState<Span | null>(null);
  const [hover, setHover] = useState<Span | null>(null);
  const [stop, setStop] = useState(0);
  // Picks are kept as places in the list, so a new list starts clean.
  const [seen, setSeen] = useState(data);
  if (seen !== data) {
    setSeen(data);
    setPin(null);
    setHover(null);
    setStop(0);
  }

  const canGroup = data.some((row, i) => i && row.group !== undefined && row.group === data[i - 1].group);
  const bends = useMemo(() => {
    const list: Bend[] = [];
    data.forEach((row, i) => {
      const last = list[list.length - 1];
      if (grouped && last && row.group !== undefined && row.group === data[i - 1].group) last.span[1] = i;
      else list.push({ label: (grouped && row.group) || row.label, span: [i, i] });
    });
    return list;
  }, [data, grouped]);

  const [ins, outs] = useMemo(() => [data.map((row) => amount(row.in)), data.map((row) => amount(row.out))], [data]);
  const gutter = Math.max(...[opening, opening + total(ins, [0, data.length]) - total(outs, [0, data.length])].map((n) => format(n).length)) * 7 + 48;
  const room = width - gutter;
  const layout = useMemo(
    () => (room > 40 && data.length ? crease(ins, outs, opening, bends, room, height) : null),
    [room, height, data, ins, outs, opening, bends],
  );

  useEffect(() => {
    const box = plot.current;
    if (!box) return;
    const watch = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    watch.observe(box);
    return () => watch.disconnect();
  }, [data.length]);

  // The paper moves outside React: each strip travels from where it is to where it belongs.
  useEffect(() => {
    if (!layout) return;
    const { strips } = layout;
    const count = strips.length / 5;
    const parts: Element[][] = [];
    for (const g of drawing.current!.querySelectorAll<SVGGElement>("[data-strip]")) parts[Number(g.dataset.strip)] = [...g.children];
    const fresh = now.current?.length !== strips.length;
    const resized = !fresh && (laid.current.width !== room || laid.current.height !== height);
    laid.current = { width: room, height };
    // New paper starts out flat, at the opening balance.
    if (fresh) now.current = strips.map((value, i) => (i % 5 === 1 || i % 5 === 3 ? layout.levels[0].y : value));
    const at = now.current!;
    const from = at.slice();
    const still = resized || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rows = count / 2;
    const turns = layout.levels.length - 1;
    const [length, spread] = [fresh ? 620 : 680, fresh ? 620 : 160];
    let frame = 0;
    let started = 0;

    const draw = (time: number) => {
      started ||= time;
      let moving = false;
      for (let s = 0; s < count; s++) {
        // Opening, one row follows another. Refolding, the rows of a group move as one.
        const delay = (fresh ? (s % rows) / rows : layout.of[s % rows] / turns) * spread;
        const t = still ? 1 : clamp((time - started - delay) / length, 0, 1);
        if (t < 1) moving = true;
        const e = ease(t);
        for (let k = s * 5; k < s * 5 + 5; k++) at[k] = from[k] + (strips[k] - from[k]) * e;
        const [x0, y0, x1, y1, w] = at.subarray(s * 5, s * 5 + 5);
        const points = `${x0},${y0} ${x0 + w},${y0} ${x1 + w},${y1} ${x1},${y1}`;
        const [face, shade, edge] = parts[s];
        face.setAttribute("points", points);
        shade.setAttribute("points", points);
        edge.setAttribute("d", `M${x1} ${y1}h${w}`);
      }
      if (moving) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [layout, room, height]);

  const last = data.length - 1;
  const shown = hover ?? pin;
  const active: Span = shown ?? [0, last];
  const bendAt = (row: number) => bends.findIndex(({ span }) => row <= span[1]);

  const choose = (span: Span | null) => {
    setPin(span);
    onPick?.(span);
  };
  const across = (a: number, b: number): Span => [bends[Math.min(a, b)].span[0], bends[Math.max(a, b)].span[1]];
  const same = (a: Span | null, b: Span | null) => a?.[0] === b?.[0] && a?.[1] === b?.[1];

  const under = (e: PointerEvent) => {
    const { left } = plot.current!.getBoundingClientRect();
    const { pitch, paper } = layout!;
    return clamp(Math.floor((e.clientX - left - paper / 2) / pitch), 0, bends.length - 1);
  };
  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button || !layout) return;
    const bend = under(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    press.current = { anchor: e.shiftKey && pin ? anchor.current : bend, before: pin, moved: false };
    setHover(across(press.current.anchor, bend));
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!layout || (!press.current && e.pointerType === "touch")) return;
    const bend = under(e);
    if (press.current && bend !== press.current.anchor) press.current.moved = true;
    const span = across(press.current?.anchor ?? bend, bend);
    if (!same(span, hover)) setHover(span);
  };
  const onPointerUp = (e: PointerEvent) => {
    const from = press.current;
    press.current = null;
    if (!from || !layout) return;
    const bend = under(e);
    const span = across(from.anchor, bend);
    anchor.current = from.anchor;
    setStop(bend);
    // Pressing the picked one again lets it go.
    choose(!from.moved && same(span, from.before) ? null : span);
    if (e.pointerType === "touch" || same(span, from.before)) setHover(null);
  };

  const step = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      setHover(null);
      return choose(null);
    }
    const next = { ArrowRight: stop + 1, ArrowLeft: stop - 1, Home: 0, End: bends.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const bend = clamp(next, 0, bends.length - 1);
    if (!e.shiftKey) anchor.current = bend;
    else if (!pin) anchor.current = stop;
    setStop(bend);
    setHover(null);
    choose(across(anchor.current, bend));
    buttons.current?.querySelectorAll("button")[bend].focus();
  };

  const regroup = (next: boolean) => {
    if (next === grouped) return;
    setGrouped(next);
    setHover(null);
    setStop(0);
    anchor.current = 0;
    // A pick grows to whole groups.
    if (next && pin) {
      const whole = (row: number, by: 1 | -1) => {
        while (data[row + by] && data[row].group !== undefined && data[row + by].group === data[row].group) row += by;
        return row;
      };
      const span: Span = [whole(pin[0], -1), whole(pin[1], 1)];
      if (!same(span, pin)) choose(span);
    }
  };

  if (!data.length)
    return (
      <div className={cn("grid place-items-center text-sm text-muted-foreground", className)} style={{ height }}>
        {title} has no entries yet.
      </div>
    );

  const [first, final] = [bendAt(active[0]), bendAt(active[1])];
  const [came, went] = [total(ins, active), total(outs, active)];
  const net = came - went;
  const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${format(Math.abs(n))}`;
  const note = first === final ? data.slice(active[0], active[1] + 1).flatMap((row) => row.note ?? []).join(". ") : "";
  const start = layout?.levels[first];
  const end = layout?.levels[final + 1];
  // The two labels keep out of each other's way when the levels nearly meet.
  const apart = start && end ? Math.max(0, 9 - Math.abs(start.y - end.y) / 2) * (end.y <= start.y ? 1 : -1) : 0;
  const every = layout ? Math.ceil(Math.max(...bends.map(({ label }) => label.length * 6.6 + 6)) / layout.pitch) : 1;

  const isLit = (row: number) => row >= active[0] && row <= active[1];
  const strip = (row: number, way: 0 | 1) => {
    const lit = isLit(row);
    // Only the end next to a real crease is in shade; inside a group the old crease is just a line.
    const creased = bends.some(({ span }) => span[0] === row);
    return (
      <g key={`${way} ${row}`} data-strip={way ? row : row + data.length}>
        <polygon
          className="transition-[fill] duration-200 motion-reduce:transition-none"
          style={{ fill: lit ? (way ? back : front) : `color-mix(in oklab, var(--foreground) ${way ? 10 : 19}%, var(--background))` }}
        />
        <polygon
          fill={`url(#${id}${way ? "fall" : "rise"})`}
          className="transition-opacity duration-500 motion-reduce:transition-none"
          style={{ opacity: creased ? (lit ? 1 : 0.4) : 0 }}
        />
        <path stroke="white" strokeOpacity={lit ? 0.45 : 0.12} />
      </g>
    );
  };

  return (
    <section className={cn("@container w-full font-sans text-foreground", className)} aria-label={title}>
      <h3 className="text-sm font-medium">{title}</h3>

      <div ref={plot} className="relative mt-6 select-none" style={{ height }}>
        {layout && start && end && (
          <>
            <div aria-hidden className="pointer-events-none absolute inset-0 text-xs whitespace-nowrap tabular-nums">
              {[start, end].map((level, i) => (
                <div
                  key={i}
                  className="absolute top-0 h-px bg-foreground/30 transition-[translate,left] duration-300 ease-out motion-reduce:transition-none"
                  style={{ left: (i ? final + 1 : first) * layout.pitch + layout.paper, right: gutter - 18, translate: `0 ${level.y}px` }}
                />
              ))}
              {/* The net itself, as a length. */}
              <div
                className="absolute top-0 w-1 transition-[translate,height,background-color] duration-300 ease-out motion-reduce:transition-none"
                style={{
                  left: room + 14,
                  height: Math.max(1, Math.abs(start.y - end.y)),
                  translate: `0 ${Math.min(start.y, end.y)}px`,
                  background: net < 0 ? back : front,
                }}
              />
              {[start, end].map((level, i) => (
                <span
                  key={i}
                  className={cn(
                    "absolute top-0 -mt-2 leading-4 transition-[translate] duration-300 ease-out motion-reduce:transition-none",
                    i ? "font-medium" : "text-muted-foreground",
                  )}
                  style={{ left: room + 26, translate: `0 ${level.y + (i ? -apart : apart)}px` }}
                >
                  {format(level.value)}
                </span>
              ))}
            </div>

            <svg ref={drawing} aria-hidden width={room} height={height} className="absolute inset-0 overflow-visible">
              <defs>
                <linearGradient id={`${id}rise`} x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopOpacity="0.24" />
                  <stop offset="0.4" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`${id}fall`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopOpacity="0.32" />
                  <stop offset="0.45" stopOpacity="0" />
                </linearGradient>
              </defs>
              {/* The way down lies behind the way up, and what is being read lies on top. */}
              {[false, true].flatMap((lit) => ([1, 0] as const).flatMap((way) => data.map((_, row) => isLit(row) === lit && strip(row, way))))}
            </svg>

            <div
              className="absolute inset-y-0 left-0 cursor-pointer touch-pan-y"
              style={{ width: room }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={() => {
                press.current = null;
                setHover(null);
              }}
              onPointerLeave={() => !press.current && setHover(null)}
            />

            <div ref={buttons} role="group" aria-label={`${title}, ${units[Number(grouped)]}`} onKeyDown={step}>
              {bends.map(({ label, span }, b) => {
                const lit = b >= first && b <= final;
                const middle = (b + 0.5) * layout.pitch + layout.paper / 2;
                return (
                  <button
                    key={span[0]}
                    type="button"
                    tabIndex={b === Math.min(stop, bends.length - 1) ? 0 : -1}
                    aria-pressed={!!pin && span[0] >= pin[0] && span[1] <= pin[1]}
                    aria-label={`${label}: ${format(total(ins, span))} ${names[0]}, ${format(total(outs, span))} ${names[1]}, ${signed(total(ins, span) - total(outs, span))}, leaving ${format(layout.levels[b + 1].value)}`}
                    onClick={(e) => {
                      if (!e.shiftKey || !pin) anchor.current = b;
                      const next = across(anchor.current, b);
                      setStop(b);
                      choose(same(next, pin) ? null : next);
                    }}
                    className={cn(
                      "absolute bottom-0 h-6 -translate-x-1/2 cursor-pointer rounded-xs px-0.5 text-xs transition-colors hover:text-foreground focus-visible:z-10 focus-visible:bg-background focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-foreground/50 max-sm:text-[11px]",
                      shown && lit ? "font-medium text-foreground" : "text-muted-foreground",
                      b % every > 0 && "pointer-events-none opacity-0",
                    )}
                    style={{ left: middle }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* The same reading as a sum. Its marks lean the way the paper does. */}
      <div className="mt-7 flex flex-wrap items-start gap-x-[0.35em] text-[clamp(1.2rem,5.4cqi,2.75rem)] leading-none tracking-[-0.045em] tabular-nums">
        {[came, went].map((sum, way) => (
          <div key={way} className="contents">
            {way > 0 && <span className="text-muted-foreground">−</span>}
            <div>
              {format(sum)}
              <div className="mt-2.5 flex items-center gap-1.5 text-sm/5 tracking-normal text-muted-foreground">
                <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
                  <path d={way ? "M0 0h6l6 12H6Z" : "M6 0h6L6 12H0Z"} fill={way ? back : front} />
                </svg>
                {names[way]}
              </div>
            </div>
          </div>
        ))}
        <span className="text-muted-foreground">=</span>
        <div className="font-semibold">
          {signed(net)}
          <div className="mt-2.5 text-sm/5 font-medium tracking-normal">
            {bends[first].label}
            {first !== final && ` to ${bends[final].label}`}
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm text-muted-foreground">
        <p className="min-h-5">
          {note || (shown ? "" : "Press a fold, or drag across several.")}
          {pin && (
            <button type="button" onClick={() => choose(null)} className={cn("cursor-pointer text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground", focus, note && "ml-3")}>
              Show all
            </button>
          )}
        </p>
        {canGroup && (
          <div role="group" aria-label="Fold by" className="flex gap-5">
            {units.map((unit, i) => (
              <button
                key={unit}
                type="button"
                aria-pressed={grouped === !!i}
                onClick={() => regroup(!!i)}
                className={cn("flex cursor-pointer items-center gap-2 py-1 transition-colors hover:text-foreground aria-pressed:text-foreground", focus)}
              >
                <svg viewBox="0 0 20 12" className="h-3 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
                  <path d={i ? "M1 11 10 1l9 10" : "M1 10 4 3l3 7 3-7 3 7 3-7 3 7"} />
                </svg>
                {unit}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
