"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { cn } from "@/lib/utils";

type Value = string | number | null | undefined;

// How one key of a record sorts the tiles into groups.
export type TileField<T> = {
  key: Extract<keyof T, string>;
  // For numbers: equal steps between two ends. Numbers outside go into the first or last step.
  bins?: { from: number; to: number; step: number };
  // The groups that come first, in this order. Listed ones keep their place even when empty.
  order?: (string | number)[];
  // Writes a group's label. For bins it gets the number the step starts at.
  format?: (value: string | number) => string;
  // The label for records without a value.
  none?: string;
};

export type TileView<T> = {
  // The question on the button, and the finding shown as the headline.
  ask: string;
  answer?: string;
  shape: "columns" | "clock" | "grid";
  // A key of the record, or a field that says more about it.
  x: Extract<keyof T, string> | TileField<T>;
  // The rows of a grid.
  y?: Extract<keyof T, string> | TileField<T>;
};

type Groups = { labels: string[]; members: number[][]; of: Int32Array };
type Pick = { ids: Set<number>; name: string; keys: string[]; dragging?: boolean };
type Label = { axis: "x" | "y"; index: number; style: CSSProperties; count: boolean; quiet?: boolean };
type Layout = { x: Float32Array; y: Float32Array; turn: Float32Array; rank: Float32Array; size: number; labels: Label[] };
type Move = "deal" | "settle" | "snap";

// Six glazes that stay apart for colour-blind readers, on light and dark pages. Any further group is grey.
const GLAZES = ["#3563c9", "#c4820f", "#1f9a83", "#c4452f", "#8a5fc0", "#7d8a2a"];
const REST = "#85858c";

const MAX_TILE = 26;
const TOP = 26;
const VARIANTS = 10;
const TURN = Math.PI * 2;

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
// The same tile always gets the same number from 0 to 1.
const noise = (i: number, salt: number) => {
  const n = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

function groupBy<T>(data: T[], field: TileField<T>): Groups {
  const { key, bins, order = [], format = String, none = "None" } = field;
  const read = (record: T) => record[key] as Value;
  const blank = (value: Value) => value === null || value === undefined || Number.isNaN(value);

  let names: (string | number)[];
  let at: (value: string | number) => number;
  if (bins) {
    const count = Math.max(1, Math.ceil((bins.to - bins.from) / bins.step - 1e-9));
    names = Array.from({ length: count }, (_, i) => bins.from + i * bins.step);
    at = (value) => clamp(Math.floor((Number(value) - bins.from) / bins.step + 1e-9), 0, count - 1);
  } else {
    const counts = new Map<string | number, number>(order.map((name) => [name, 0]));
    for (const record of data) {
      const value = read(record);
      if (!blank(value)) counts.set(value!, (counts.get(value!) ?? 0) + 1);
    }
    const others = [...counts.keys()].slice(order.length);
    // Numbers in order, names by how many there are.
    others.sort((a, b) =>
      typeof a === "number" && typeof b === "number"
        ? a - b
        : counts.get(b)! - counts.get(a)! || String(a).localeCompare(String(b)),
    );
    names = [...order, ...others];
    const places = new Map(names.map((name, i) => [name, i]));
    at = (value) => places.get(value)!;
  }

  const labels = names.map((name) => format(name));
  const members: number[][] = labels.map(() => []);
  const of = Int32Array.from(data, (record, i) => {
    const value = read(record);
    const group = blank(value) ? names.length : at(value!);
    (members[group] ??= []).push(i);
    return group;
  });
  if (members.length > labels.length) labels.push(none);
  return { labels, members, of };
}

// Where a group's tiles go around its centre: the nearest places first, so it grows as a round patch.
const PATCH = (() => {
  const places: [x: number, y: number][] = [];
  for (let y = -40; y <= 40; y++) for (let x = -40; x <= 40; x++) places.push([x, y]);
  return places.sort((a, b) => Math.hypot(a[0] - 0.1, a[1] - 0.05) - Math.hypot(b[0] - 0.1, b[1] - 0.05));
})();
const patchWidth = (count: number) =>
  1 + 2 * PATCH.slice(0, count).reduce((most, [x, y]) => Math.max(most, Math.abs(x), Math.abs(y)), 0);

function arrange(
  shape: TileView<unknown>["shape"],
  across: Groups,
  down: Groups | null,
  sorted: (members: number[]) => number[],
  total: number,
  width: number,
  height: number,
): Layout {
  const layout: Layout = {
    x: new Float32Array(total),
    y: new Float32Array(total),
    turn: new Float32Array(total),
    rank: new Float32Array(total),
    size: MAX_TILE,
    labels: [],
  };
  const put = (i: number, x: number, y: number, rank: number, turn = 0) => {
    layout.x[i] = x;
    layout.y[i] = y;
    layout.rank[i] = rank;
    layout.turn[i] = turn;
  };
  const most = Math.max(1, ...across.members.map((group) => group.length));
  const n = across.labels.length;

  if (shape === "grid" && down) {
    // On a narrow page the long side runs down instead.
    const flip = width < 560 && across.labels.length > down.labels.length;
    const [cols, rows] = flip ? [down, across] : [across, down];
    const left = flip ? 30 : clamp(width * 0.14, 84, 130);
    const cellW = (width - left) / cols.labels.length;
    const cellH = (height - TOP) / rows.labels.length;
    const cells: number[][] = Array.from({ length: cols.labels.length * rows.labels.length }, () => []);
    for (let i = 0; i < total; i++) cells[rows.of[i] * cols.labels.length + cols.of[i]].push(i);
    const widest = patchWidth(Math.max(...cells.map((cell) => cell.length)));
    layout.size = Math.min(MAX_TILE, (Math.min(cellW, cellH) * 0.92) / widest);
    cells.forEach((cell, c) => {
      const col = c % cols.labels.length;
      const row = Math.floor(c / cols.labels.length);
      sorted(cell).forEach((i, place) => {
        const [px, py] = PATCH[Math.min(place, PATCH.length - 1)];
        put(i, left + (col + 0.5) * cellW + px * layout.size, (row + 0.5) * cellH + py * layout.size, col / cols.labels.length);
      });
    });
    const [colAxis, rowAxis] = flip ? (["y", "x"] as const) : (["x", "y"] as const);
    cols.labels.forEach((_, index) =>
      layout.labels.push({ axis: colAxis, index, count: false, style: { left: left + index * cellW, top: height - TOP, width: cellW, height: TOP } }),
    );
    rows.labels.forEach((_, index) =>
      layout.labels.push({ axis: rowAxis, index, count: !flip, style: { left: 0, top: index * cellH, width: left, height: cellH, alignItems: "flex-start" } }),
    );
    return layout;
  }

  if (shape === "clock") {
    const outer = Math.min(width, height) / 2 - 2;
    const inner = Math.max(54, outer * 0.31);
    const wedge = TURN / n;
    const fit = (radius: number, size: number) => Math.max(1, Math.floor((wedge * radius * 0.97) / size));
    const rings = (size: number) => {
      let left = most;
      let radius = inner + size / 2;
      for (; left > 0; radius += size) left -= fit(radius, size);
      return radius - size / 2;
    };
    let size = Math.min(MAX_TILE, wedge * inner * 0.97);
    while (size > 1.5 && rings(size) > outer) size *= 0.985;
    layout.size = size;
    const at = (radius: number, angle: number) => [width / 2 + Math.sin(angle) * radius, height / 2 - Math.cos(angle) * radius] as const;
    across.members.forEach((group, g) => {
      const tiles = sorted(group);
      let radius = inner + size / 2;
      for (let done = 0; done < tiles.length; radius += size) {
        const row = tiles.slice(done, done + fit(radius, size));
        row.forEach((i, j) => {
          const angle = g * wedge + ((j - (row.length - 1) / 2) * size) / radius;
          put(i, ...at(radius, angle), g / n, angle);
        });
        done += row.length;
      }
    });
    // Numerals inside the ring, as on a clock face. A crowded face shows every few only; the keyboard still finds the rest.
    const step = Math.ceil(36 / (wedge * (inner - 21)));
    across.labels.forEach((_, index) => {
      const [x, y] = at(inner - 21, index * wedge);
      layout.labels.push({ axis: "x", index, count: false, quiet: index % step > 0, style: { left: x - 18, top: y - 12, width: 36, height: 24 } });
    });
    return layout;
  }

  const foot = height - 40;
  const cell = width / n;
  const room = cell * 0.84;
  let wide = Math.ceil(room / MAX_TILE);
  while (Math.ceil(most / wide) * (room / wide) > foot - TOP) wide++;
  layout.size = room / wide;
  across.members.forEach((group, g) => {
    const left = g * cell + (cell - room) / 2;
    sorted(group).forEach((i, place) =>
      put(i, left + ((place % wide) + 0.5) * layout.size, foot - (Math.floor(place / wide) + 0.5) * layout.size, g / n),
    );
    const tall = Math.ceil(group.length / wide) * layout.size;
    layout.labels.push({ axis: "x", index: g, count: true, style: { left: g * cell, top: foot - tall - TOP, width: cell, height: tall + TOP + 40 } });
  });
  return layout;
}

// Reads any CSS colour as red, green and blue.
function readColour(css: string) {
  const pixel = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  pixel.fillStyle = css;
  pixel.fillRect(0, 0, 1, 1);
  return [...pixel.getImageData(0, 0, 1, 1).data.slice(0, 3)];
}

// One tile, as if made by hand: corners a little off, glaze pooled on one side, a lit edge.
function fire(rgb: number[], side: number, seed: number, glaze: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = side;
  const g = canvas.getContext("2d")!;
  const slack = side * 0.07 * glaze;
  const near = (corner: number) => noise(seed, corner) * slack;
  const far = (corner: number) => side - near(corner);
  const outline = new Path2D();
  outline.moveTo(near(1), near(2));
  outline.lineTo(far(3), near(4));
  outline.lineTo(far(5), far(6));
  outline.lineTo(near(7), far(8));
  outline.closePath();

  const shift = (noise(seed, 9) - 0.5) * 46 * glaze;
  g.fillStyle = `rgb(${rgb.map((c) => Math.round(clamp(c + shift, 0, 255))).join()})`;
  g.fill(outline);
  const angle = noise(seed, 10) * TURN;
  const [dx, dy] = [(Math.cos(angle) * side) / 2, (Math.sin(angle) * side) / 2];
  const pool = g.createLinearGradient(side / 2 - dx, side / 2 - dy, side / 2 + dx, side / 2 + dy);
  pool.addColorStop(0, `rgb(255 255 255 / ${0.2 * glaze})`);
  pool.addColorStop(0.5, "rgb(255 255 255 / 0)");
  pool.addColorStop(1, `rgb(0 0 0 / ${0.16 * glaze})`);
  g.fillStyle = pool;
  g.fill(outline);
  g.clip(outline);
  g.lineWidth = Math.max(1, side * 0.09);
  g.strokeStyle = `rgb(255 255 255 / ${0.28 * glaze})`;
  g.beginPath();
  g.moveTo(near(7), far(8));
  g.lineTo(near(1), near(2));
  g.lineTo(far(3), near(4));
  g.stroke();
  return canvas;
}

type Scene = { layout: Layout; colours: Int32Array; lit: (i: number) => boolean; move: Move };

// Draws the tiles and carries each one from where it is to where it belongs. Draws nothing while they rest.
class Floor {
  private pen: CanvasRenderingContext2D;
  private now = { x: new Float32Array(), y: new Float32Array(), turn: new Float32Array(), size: new Float32Array(), lit: new Float32Array() };
  private from = this.now;
  private delay = new Float32Array();
  private scene: Scene | null = null;
  private started = 0;
  private length = 1;
  private frame = 0;
  private kiln = new Map<string, HTMLCanvasElement>();
  private paints: number[][] = [];
  private ink = "#888";
  private still = window.matchMedia("(prefers-reduced-motion: reduce)");
  private held = -1;

  constructor(private canvas: HTMLCanvasElement, private grout: number, private glaze: number) {
    this.pen = canvas.getContext("2d")!;
  }

  resize(width: number, height: number) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  finish(grout: number, glaze: number) {
    this.grout = grout;
    this.glaze = glaze;
    this.kiln.clear();
    this.wake();
  }

  colour(swatches: Element[]) {
    this.paints = swatches.map((swatch) => readColour(getComputedStyle(swatch).backgroundColor));
    this.ink = getComputedStyle(this.canvas).color;
    this.kiln.clear();
    this.wake();
  }

  hold(i: number) {
    this.held = i;
    this.wake();
  }

  show(scene: Scene) {
    const { layout, lit } = scene;
    const total = layout.x.length;
    const first = this.now.x.length !== total;
    let move = scene.move;
    if (first) {
      // New tiles are laid from just above their place.
      this.now = {
        x: layout.x.slice(),
        y: layout.y.map((y) => y - 14),
        turn: layout.turn.slice(),
        size: new Float32Array(total),
        lit: Float32Array.from({ length: total }, (_, i) => Number(lit(i))),
      };
      move = "deal";
    }
    if (this.still.matches) move = "snap";
    this.from = Object.fromEntries(Object.entries(this.now).map(([key, list]) => [key, list.slice()])) as typeof this.now;
    this.scene = scene;
    this.length = { deal: 760, settle: 460, snap: 0 }[move];
    const spread = { deal: 520, settle: 140, snap: 0 }[move];
    this.delay = Float32Array.from({ length: total }, (_, i) => spread * (layout.rank[i] * 0.7 + noise(i, 11) * 0.3));
    this.started = performance.now();
    this.wake();
  }

  stop() {
    cancelAnimationFrame(this.frame);
  }

  private wake() {
    if (!this.frame) this.frame = requestAnimationFrame(this.draw);
  }

  // -1 is a tile without its glaze.
  private tile(paint: number, i: number, side: number) {
    const variant = Math.floor(noise(i, 12) * VARIANTS);
    const key = `${paint} ${variant} ${side}`;
    let tile = this.kiln.get(key);
    if (!tile) {
      tile = fire(paint < 0 ? readColour(this.ink) : this.paints[paint], side, variant + 1, paint < 0 ? this.glaze * 0.5 : this.glaze);
      this.kiln.set(key, tile);
    }
    return tile;
  }

  private draw = (time: number) => {
    this.frame = 0;
    const { scene, pen, now, from } = this;
    if (!scene || !this.paints.length) return;
    const { layout, colours, lit } = scene;
    const ratio = pen.getTransform().a;
    const side = Math.max(2, Math.ceil(layout.size * (1 - this.grout) * ratio));
    let moving = false;
    pen.clearRect(0, 0, this.canvas.width, this.canvas.height);

    const lay = (i: number, size: number, held = false) => {
      // Under the cursor a tile shows its colour, picked or not.
      const light = held ? 1 : now.lit[i];
      const angle = now.turn[i];
      const drawn = size * (1 - this.grout);
      pen.save();
      pen.translate(now.x[i], now.y[i]);
      pen.rotate(angle);
      if (held) {
        pen.fillStyle = this.ink;
        pen.fillRect(-drawn / 2 - 1.5, -drawn / 2 - 1.5, drawn + 3, drawn + 3);
      }
      if (light < 1) {
        pen.globalAlpha = 0.13 * (1 - light);
        pen.drawImage(this.tile(-1, i, side), -drawn / 2, -drawn / 2, drawn, drawn);
      }
      if (light > 0) {
        pen.globalAlpha = light;
        pen.drawImage(this.tile(colours[i], i, side), -drawn / 2, -drawn / 2, drawn, drawn);
      }
      pen.restore();
    };

    for (let i = 0; i < colours.length; i++) {
      const t = this.length ? clamp((time - this.started - this.delay[i]) / this.length, 0, 1) : 1;
      if (t < 1) moving = true;
      const e = ease(t);
      const to = (a: number, b: number) => a + (b - a) * e;
      now.x[i] = to(from.x[i], layout.x[i]);
      now.y[i] = to(from.y[i], layout.y[i]);
      now.size[i] = to(from.size[i], layout.size);
      now.lit[i] = to(from.lit[i], Number(lit(i)));
      // A square looks the same every quarter turn, so it never needs more than an eighth.
      const quarter = TURN / 4;
      const bend = layout.turn[i] - from.turn[i];
      now.turn[i] = from.turn[i] + (bend - Math.round(bend / quarter) * quarter) * e;
      if (i !== this.held) lay(i, now.size[i]);
    }
    if (this.held >= 0 && this.held < colours.length) lay(this.held, Math.max(now.size[this.held] * 1.35, 14), true);
    if (moving) this.wake();
  };
}

const percent = (share: number) => `${Math.round(share * 100)}%`;

// Every record is one tile. Each question lays the same tiles out again, and the ones you pick stay lit throughout.
export function TileChart<T extends object>({
  data,
  views,
  color,
  colors,
  describe,
  noun = "records",
  height = 440,
  grout = 0.12,
  glaze = 1,
  className = "",
}: {
  data: T[];
  views: TileView<T>[];
  color: Extract<keyof T, string>;
  colors?: Record<string, string>;
  describe?: (record: T) => string;
  noun?: string;
  height?: number;
  grout?: number;
  glaze?: number;
  className?: string;
}) {
  const plot = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const legend = useRef<HTMLDivElement>(null);
  const floor = useRef<Floor>(null);
  const shown = useRef<{ view: unknown; data: unknown; pick: Pick | null; width: number; height: number }>(null);
  const press = useRef<{ x: number; y: number; dragging: boolean } | null>(null);

  const [width, setWidth] = useState(0);
  const [current, setCurrent] = useState(0);
  const [pick, setPick] = useState<Pick | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  // Picked and hovered tiles are known by their place in the list, so a new list starts clean.
  const [seen, setSeen] = useState(data);
  if (seen !== data) {
    setSeen(data);
    setPick(null);
    setHover(null);
  }

  const view = views[Math.min(current, views.length - 1)];
  const kinds = useMemo(() => {
    const groups = groupBy(data, { key: color, order: colors && Object.keys(colors) });
    // By name, so that new data with other totals does not repaint the groups.
    const byName = [...groups.labels].sort((a, b) => a.localeCompare(b));
    const swatches = groups.labels.map((label) => colors?.[label] ?? (colors ? REST : (GLAZES[byName.indexOf(label)] ?? REST)));
    return { ...groups, swatches };
  }, [data, color, colors]);
  const across = useMemo(() => view && groupBy(data, fieldOf(view.x)), [data, view]);
  const down = useMemo(() => (view?.shape === "grid" && view.y ? groupBy(data, fieldOf(view.y)) : null), [data, view]);

  const layout = useMemo(() => {
    if (!width || !across || !data.length) return null;
    // Picked tiles sink to the base, so they can be compared like bars of their own. Not while still dragging, though.
    const first = (i: number) => (pick && !pick.dragging && !pick.ids.has(i) ? 1 : 0);
    const sorted = (group: number[]) => [...group].sort((a, b) => first(a) - first(b) || kinds.of[a] - kinds.of[b] || a - b);
    return arrange(view.shape, across, down, sorted, data.length, width, height);
  }, [width, height, across, down, data, view, kinds, pick]);

  useEffect(() => {
    floor.current = new Floor(canvas.current!, 0, 0);
    const watch = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    watch.observe(plot.current!);
    return () => {
      watch.disconnect();
      floor.current?.stop();
      shown.current = null;
    };
  }, []);

  useEffect(() => floor.current!.finish(clamp(grout, 0, 0.6), clamp(glaze, 0, 1)), [grout, glaze]);

  // The swatches of the legend carry the colours, so any CSS colour works. Read again when the theme changes.
  useEffect(() => {
    const read = () => floor.current!.colour([...legend.current!.querySelectorAll("[data-swatch]")]);
    read();
    const watch = new MutationObserver(read);
    watch.observe(document.documentElement, { attributeFilter: ["class", "data-theme", "style"] });
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    system.addEventListener("change", read);
    return () => {
      watch.disconnect();
      system.removeEventListener("change", read);
    };
  }, [kinds]);

  useEffect(() => {
    if (!layout) return;
    const before = shown.current;
    const sized = before?.width !== width || before?.height !== height;
    // While dragging the tiles stay put and only their light changes, at once.
    const move: Move =
      before && (sized || pick?.dragging) ? "snap" : before?.view !== view || before?.data !== data ? "deal" : "settle";
    if (sized) floor.current!.resize(width, height);
    floor.current!.show({ layout, colours: kinds.of, lit: (i) => !pick || pick.ids.has(i), move });
    shown.current = { view, data, pick, width, height };
  }, [layout, width, height, view, data, kinds, pick]);

  useEffect(() => floor.current!.hold(hover ?? -1), [hover]);

  // What the picked tiles share: the group they fill far more than chance would.
  const finding = useMemo(() => {
    if (!pick || pick.dragging || pick.ids.size < 5) return "";
    let best = { score: 3, text: "Apart from that, they are spread much like the rest." };
    const fields = [{ key: color } as TileField<T>, ...views.flatMap(({ x, y }) => (y ? [fieldOf(x), fieldOf(y)] : [fieldOf(x)]))];
    for (const field of fields) {
      if (pick.keys.includes(field.key)) continue;
      const { labels, members } = groupBy(data, field);
      members.forEach((group, g) => {
        const usual = group.length / data.length;
        const here = group.filter((i) => pick.ids.has(i)).length / pick.ids.size;
        const score = (here - usual) / Math.sqrt((usual * (1 - usual)) / pick.ids.size || 1);
        if (score > best.score)
          best = { score, text: `Most unusual: ${labels[g]}, ${percent(here)} of these against ${percent(usual)} of all.` };
      });
    }
    return pick.ids.size === data.length ? "" : best.text;
  }, [pick, data, views, color]);

  const choose = (ids: number[], name: string, keys: string[], add: boolean) => {
    if (!ids.length) return;
    if (pick?.name === name) return setPick(null);
    setPick(
      add && pick
        ? { ids: new Set([...pick.ids, ...ids]), name: pick.name ? `${pick.name} and ${name}` : name, keys: [...pick.keys, ...keys] }
        : { ids: new Set(ids), name, keys },
    );
  };

  const xKey = view && fieldOf(view.x).key;
  const yKey = down && view.y ? fieldOf(view.y).key : null;

  const spot = (e: MouseEvent) => {
    const edge = plot.current!.getBoundingClientRect();
    return { x: e.clientX - edge.left, y: e.clientY - edge.top };
  };

  const nearest = ({ x, y }: { x: number; y: number }) => {
    if (!layout) return null;
    let best: number | null = null;
    let reach = Math.max(layout.size * 0.75, 9);
    for (let i = 0; i < data.length; i++) {
      const away = Math.hypot(layout.x[i] - x, layout.y[i] - y);
      if (away < reach) [best, reach] = [i, away];
    }
    return best;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button) return;
    press.current = { ...spot(e), dragging: false };
    if (e.pointerType === "touch") setHover(nearest(spot(e)));
  };

  const onPointerMove = (e: PointerEvent) => {
    const here = spot(e);
    const start = press.current;
    // A finger scrolls the page instead.
    if (!start || e.pointerType === "touch" || !layout) return setHover(nearest(here));
    if (!start.dragging) {
      if (Math.hypot(here.x - start.x, here.y - start.y) < 5) return;
      start.dragging = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setHover(null);
    }
    const [x, y] = [clamp(here.x, 0, width), clamp(here.y, 0, height)];
    const [left, top] = [Math.min(start.x, x), Math.min(start.y, y)];
    const [right, bottom] = [Math.max(start.x, x), Math.max(start.y, y)];
    setBox({ left, top, width: right - left, height: bottom - top });
    const ids = new Set<number>();
    for (let i = 0; i < data.length; i++)
      if (layout.x[i] >= left && layout.x[i] <= right && layout.y[i] >= top && layout.y[i] <= bottom) ids.add(i);
    setPick({ ids, name: "", keys: yKey ? [xKey, yKey] : [xKey], dragging: true });
  };

  const onPointerUp = () => {
    if (!press.current?.dragging) return;
    setBox(null);
    setPick((now) => (now?.ids.size ? { ...now, dragging: false } : null));
  };

  const onClick = (e: MouseEvent) => {
    const dragged = press.current?.dragging;
    press.current = null;
    if (dragged) return;
    const i = nearest(spot(e));
    if (i === null) return setPick(null);
    const g = across.of[i];
    if (!down) return choose(across.members[g], across.labels[g], [xKey], e.shiftKey);
    const row = down.of[i];
    choose(across.members[g].filter((other) => down.of[other] === row), `${down.labels[row]}, ${across.labels[g]}`, [xKey, yKey!], e.shiftKey);
  };

  const inPick = (members: number[]) => (pick ? members.filter((i) => pick.ids.has(i)).length : members.length);
  const tag = (members: number[]) => `${members.length} of ${data.length}${pick ? `, ${inPick(members)} picked` : ""}`;
  const hoveredGroup = hover === null || !across ? -1 : across.of[hover];

  if (!data.length || !view)
    return (
      <div className={cn("grid place-items-center text-sm text-muted-foreground", className)} style={{ height }}>
        No {noun} to show yet.
      </div>
    );

  return (
    <section
      className={cn("w-full font-sans text-foreground", className)}
      onKeyDown={(e) => {
        if (e.key === "Escape") setPick(null);
      }}
    >
      <div role="group" aria-label="Questions" className="flex flex-wrap gap-x-6 gap-y-1">
        {views.map(({ ask }, i) => (
          <button
            key={ask}
            type="button"
            aria-pressed={view === views[i]}
            onClick={() => {
              setCurrent(i);
              setHover(null);
            }}
            className="group flex cursor-pointer items-center gap-2 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground/50 aria-pressed:text-foreground"
          >
            <span aria-hidden className="size-2 rounded-[1px] bg-foreground/20 transition-[background-color,rotate] duration-500 group-aria-pressed:rotate-90 group-aria-pressed:bg-foreground motion-reduce:transition-none" />
            {ask}
          </button>
        ))}
      </div>

      <h3
        key={view.ask}
        className="mt-3 min-h-[2.16em] text-[clamp(1.75rem,4.2vw,2.5rem)] leading-[1.08] font-medium tracking-[-0.035em] text-balance transition-opacity duration-500 motion-reduce:transition-none sm:min-h-0 starting:opacity-0"
      >
        {view.answer ?? view.ask}
      </h3>

      <div className="mt-4 flex min-h-11 items-start gap-4 text-sm/5.5 text-muted-foreground">
        <p aria-live="polite" className="max-w-[84ch] text-pretty">
          {pick ? (
            <>
              <span className="font-medium text-foreground">
                {pick.name || "Picked"}: {pick.ids.size}
              </span>{" "}
              of {data.length} {noun}. {finding}
            </>
          ) : (
            <>
              {data.length} {noun}, one tile each. Click a group or drag across some tiles, then ask another question to see where they went.
            </>
          )}
        </p>
        {pick && !pick.dragging && (
          <button
            type="button"
            onClick={() => setPick(null)}
            className="shrink-0 cursor-pointer font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground/50"
          >
            Clear
          </button>
        )}
      </div>

      <div ref={plot} className="relative mt-6" style={{ height }}>
        <canvas
          ref={canvas}
          aria-hidden
          className={cn("absolute inset-0 size-full touch-pan-y", hover !== null && "cursor-pointer")}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}
          onClick={onClick}
        />

        {layout?.labels.map(({ axis, index, style, count, quiet }) => {
          const field = axis === "x" ? across : down!;
          const members = field.members[index];
          const name = field.labels[index];
          const key = axis === "x" ? xKey : yKey!;
          const column = view.shape === "columns";
          return (
            <button
              key={`${view.ask} ${axis} ${index}`}
              type="button"
              aria-label={`${name}: ${tag(members)}`}
              aria-pressed={pick?.name === name}
              disabled={!members.length}
              onClick={(e) => choose(members, name, [key], e.shiftKey)}
              style={style}
              className={cn(
                "group pointer-events-none absolute flex cursor-pointer flex-col items-center text-[11px]/4 tracking-tight sm:text-xs/4 sm:tracking-normal text-muted-foreground outline-none transition-opacity duration-500 motion-reduce:transition-none starting:opacity-0 focus-visible:outline-2 focus-visible:outline-foreground/50 aria-pressed:text-foreground disabled:opacity-50",
                column ? "justify-between" : "justify-center",
                axis === "x" && index === hoveredGroup && "text-foreground",
              )}
            >
              {column && <Count part={inPick(members)} whole={members.length} />}
              <span className={cn(
                  "hover:text-foreground",
                  column && "h-10 w-full pt-2.5 text-center text-balance",
                  quiet ? "rounded-xs bg-background opacity-0 group-focus-visible:opacity-100" : "pointer-events-auto",
                )}>{name}</span>
              {count && !column && <Count part={inPick(members)} whole={members.length} />}
            </button>
          );
        })}

        {view.shape === "clock" && (
          <div aria-hidden className="pointer-events-none absolute inset-0 grid place-content-center text-center">
            <span className="text-3xl font-medium tracking-[-0.03em]">
              {inPick(hover === null ? data.map((_, i) => i) : across.members[hoveredGroup])}
            </span>
            <span className="text-xs text-muted-foreground">{hover !== null ? across.labels[hoveredGroup] : pick ? `of ${data.length} picked` : noun}</span>
          </div>
        )}

        {box && <div aria-hidden className="pointer-events-none absolute border border-foreground/60 bg-foreground/5" style={box} />}
        {hover !== null && layout && hover < data.length && (
          <p
            aria-hidden
            className="pointer-events-none absolute z-10 w-max max-w-60 rounded-xs bg-foreground px-2.5 py-1.5 text-xs/4.5 text-pretty text-background"
            style={{
              left: clamp(layout.x[hover], 120, Math.max(120, width - 120)),
              top: layout.y[hover],
              translate: layout.y[hover] < 90 || (view.shape === "clock" && layout.y[hover] > height / 2) ? "-50% 18px" : "-50% calc(-100% - 16px)",
            }}
          >
            {describe ? describe(data[hover]) : `${kinds.labels[kinds.of[hover]]}, ${across.labels[hoveredGroup]}`}
          </p>
        )}
      </div>

      <div ref={legend} role="group" aria-label="Colours" className="mt-6 flex flex-wrap gap-x-5 gap-y-1">
        {kinds.labels.map((name, k) => (
          <button
            key={name}
            type="button"
            aria-label={`${name}: ${tag(kinds.members[k])}`}
            aria-pressed={pick?.name === name}
            onClick={(e) => choose(kinds.members[k], name, [color], e.shiftKey)}
            className={cn(
              "flex cursor-pointer items-center gap-2 py-1.5 text-xs text-muted-foreground transition-[color,opacity] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/50 aria-pressed:text-foreground",
              pick && !inPick(kinds.members[k]) && "opacity-45",
            )}
          >
            <span data-swatch className="size-2.5 rounded-[1px]" style={{ background: kinds.swatches[k] }} />
            {name}
          </button>
        ))}
      </div>

      {down && (
        // In a box, as a table would not shrink and could widen the page.
        <div className="sr-only">
          <table>
            <caption>{view.ask}</caption>
            <thead>
              <tr>
                <td />
                {across.labels.map((name) => (
                  <th key={name} scope="col">{name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {down.labels.map((name, row) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  {across.members.map((members, col) => (
                    <td key={col}>{members.filter((i) => down.of[i] === row).length}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

const fieldOf = <T,>(field: Extract<keyof T, string> | TileField<T>): TileField<T> =>
  typeof field === "string" ? { key: field } : field;

function Count({ part, whole }: { part: number; whole: number }) {
  return (
    <span className="h-6 text-sm/6 font-medium text-foreground tabular-nums">
      {part}
      {part !== whole && <span className="font-normal text-muted-foreground">/{whole}</span>}
    </span>
  );
}
