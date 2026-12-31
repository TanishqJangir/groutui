"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A garden pond in square pixels: koi under a cherry tree, a waterfall, lotus pads and a red bridge. Drawn entirely in code.
export function BlossomPond({
  fish = 6,
  speed = 1,
  pixelSize = 4,
  startle = true,
  className = "h-96",
  children,
}: {
  fish?: number;
  speed?: number;
  pixelSize?: number;
  startle?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const pondRef = useRef<ReturnType<typeof mountPond>>(undefined);

  useEffect(() => {
    const pond = mountPond(rootRef.current!, sceneRef.current!);
    pondRef.current = pond;
    return () => pond.stop();
  }, []);
  useEffect(() => pondRef.current?.set({ fish, speed, pixelSize, startle }), [fish, speed, pixelSize, startle]);

  return (
    <div ref={rootRef} className={`relative isolate w-full overflow-clip bg-[#1a7a64] text-[#fff6e2] ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Stays in the window while a long page scrolls over it. */}
        <div ref={sceneRef} className="sticky top-0 h-full max-h-dvh overflow-hidden" />
      </div>
      {children}
    </div>
  );
}

type Settings = { fish: number; speed: number; pixelSize: number; startle: boolean };
type Point = [x: number, y: number];
type Ctx = CanvasRenderingContext2D;

const { PI, sin, cos, hypot, atan2, min, max, abs, floor, ceil, sqrt, exp, round } = Math;
const TAU = PI * 2;
const clamp = (v: number, lo: number, hi: number) => max(lo, min(hi, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
// "#rrggbb" as three numbers from 0 to 255.
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// Seeded, so the pond is the same on every visit and every resize.
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let n = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

function paper(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = max(1, round(width));
  canvas.height = max(1, round(height));
  return canvas.getContext("2d")!;
}

/* ----------------------------------- Colours --------------------------------- */

const LEAVES = ["#0c241f", "#153f2c", "#286238", "#4f8c3e", "#a5c653"];
const FERN = ["#10291f", "#22502a", "#477a32", "#8bad42", "#dbe283"];
const BLOSSOM = ["#6d2a4c", "#b04a78", "#e887a4", "#ffc0cd", "#fff0ee"];
const STONE = ["#221f2c", "#453f50", "#7a7080", "#b5a7a4", "#efe2d0"];
const BARK = ["#24161a", "#4a2b20", "#7a4a2c", "#b07c4a"];
const LACQUER = ["#4a1220", "#8e1f28", "#cf3a2a", "#f4703a", "#ffb070"];
const JADE = ["#071d20", "#0b3a3a", "#0f5a50", "#1a7a64", "#2f9c7c", "#5bbd92", "#9adcb2", "#d6f5da"];
// The only colours that reach the screen. Everything is dithered down to these.
const PALETTE = [...JADE, ...LEAVES, ...FERN, ...BLOSSOM, ...STONE, ...BARK, ...LACQUER, "#fff3d8", "#f2cd9c", "#d99a62", "#2a8fa0", "#8fe0e0", "#ffffff", "#ffd45c", "#f0a030", "#5e3a1e"];

/* ----------------------------------- Garden ---------------------------------- */

// The still parts are painted at twice the size of the cells.
const FINE = 2;

type Garden = {
  water: HTMLCanvasElement;
  over: HTMLCanvasElement;
  mask: HTMLCanvasElement;
  // The waterfall: middle, lip, foot, half its width.
  fall: [x: number, lip: number, foot: number, half: number];
  // How far onto land a point is. Less than 0 is water.
  inland: (x: number, y: number) => number;
};

function layGround(W: number, H: number, k: number) {
  const wide = W > H;
  const fallX = W - (wide ? 104 : 50) * k;
  const inland = (x: number, y: number) => {
    const u = x / k;
    const v = y / k;
    const top = 25 + 4 * sin(u / 21 + 1) + 2.5 * sin(u / 8.7) + 17 * exp(-(((x - fallX) / (38 * k)) ** 2)) + 20 * exp(-((u / 52) ** 2)) - v;
    const right = u - W / k + 13 + 4 * sin(v / 14 + 2) + 2 * sin(v / 6.1);
    const left = 8 + 3 * sin(v / 17) + 2 * sin(v / 7.3 + 1) - u;
    const corner = 33 + 3 * sin(u / 6) - hypot(u + 3, v - H / k - 3);
    return max(top, right, left, corner) * k;
  };
  return { fallX, inland };
}

function paintGarden(W: number, H: number, k: number): Garden {
  const { fallX, inland } = layGround(W, H, k);
  const wide = W > H;
  const random = seeded(41);
  const near = (v: number, by: number) => v + (random() - 0.5) * 2 * by;
  const pick = <T,>(list: T[]) => list[floor(random() * list.length)];
  const fall: Garden["fall"] = [fallX, 9 * k, 47 * k, 13 * k];

  // Water, darker towards the banks, and the ground on land. Mask: blue is land, red floats, green sways, red on land falls.
  const water = paper(W, H);
  const land = paper(W, H);
  const mask = paper(W, H);
  const [wet, dry, how] = [water, land, mask].map((ctx) => ctx.createImageData(W, H));
  const tones = JADE.map(rgb);
  for (let y = 0, i = 0; y < H; y++)
    for (let x = 0; x < W; x++, i += 4) {
      const on = inland(x, y) / k;
      const cloud = sin(x / (31 * k) + 1.7 * sin(y / (23 * k))) * sin(y / (17 * k) + 1.3 * sin(x / (27 * k) + 2));
      const at = clamp(1.7 + 2.9 * smooth(0, 52, -on) + 0.45 * cloud, 0, 6);
      const a = tones[floor(at)];
      const b = tones[floor(at) + 1];
      for (let c = 0; c < 3; c++) {
        wet.data[i + c] = a[c] + (b[c] - a[c]) * (at % 1);
        dry.data[i + c] = [18, 40, 28][c];
      }
      wet.data[i + 3] = how.data[i + 3] = 255;
      dry.data[i + 3] = 255 * smooth(-0.5, 1.5, on);
      how.data[i + 2] = 255 * smooth(-1, 1, on);
    }
  water.putImageData(wet, 0, 0);
  land.putImageData(dry, 0, 0);
  mask.putImageData(how, 0, 0);
  mask.globalCompositeOperation = "lighter";

  const over = paper(W * FINE, H * FINE);
  over.scale(FINE, FINE);
  over.lineCap = over.lineJoin = "round";
  over.drawImage(land.canvas, 0, 0, W, H);

  const oval = (ctx: Ctx, x: number, y: number, rx: number, ry: number, angle: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
    ctx.fill();
  };
  const line = (points: Point[], width: number, colour: string) => {
    over.beginPath();
    for (const [x, y] of points) over.lineTo(x, y);
    over.lineWidth = width;
    over.strokeStyle = colour;
    over.stroke();
  };

  // Leaf shade thrown on the water along the banks, and pebbles that show through where it is shallow.
  for (let i = 0; i < (W * H) / (9 * k * k); i++) {
    const x = random() * W;
    const y = random() * H;
    const out = -inland(x, y) / k;
    if (out < 0) continue;
    const patch = 0.5 + 0.5 * sin(x / (13 * k) + 2 * sin(y / (19 * k)));
    if (random() < 1.15 - out / (14 + 34 * patch)) oval(water, x, y, near(3.4, 1.4) * k, near(1.5, 0.5) * k, random() * PI, "rgba(7,40,42,.34)");
    else if (out < 34 && random() < 0.05) oval(water, x, y, near(2.6, 1.2) * k, near(1.8, 0.8) * k, 0, "rgba(154,220,178,.2)");
  }

  // A heap of leaves, or of blossom: dark at the bottom, lit from the upper left.
  const heap = (x: number, y: number, r: number, tone: string[], leaf = 3.1) => {
    const n = (r * r * 0.95) / (k * k);
    for (let i = 0; i < n; i++) {
      const layer = i / n;
      const a = random() * TAU;
      const far = sqrt(random()) * (1 - 0.25 * layer);
      const lit = layer * (tone === BLOSSOM ? 0.72 : 0.6) - (cos(a) * 0.17 + sin(a) * 0.32) * far + near(0.06, 0.24);
      const long = near(leaf, 0.8) * k;
      oval(over, x + cos(a) * far * r - layer * r * 0.1, y + sin(a) * far * r * 0.8 - layer * r * 0.28, long, long * (tone === BLOSSOM ? 0.8 : 0.42), a + near(0, 0.9), tone[clamp(floor(lit * tone.length), 0, tone.length - 1)]);
    }
    oval(mask, x, y - r * 0.15, r * 1.1, r, 0, "#0f0");
  };

  const rock = (x: number, y: number, rx: number, ry: number) => {
    const shape = new Path2D();
    const turn = random();
    for (let i = 0; i < 9; i++) {
      const a = ((i + turn) / 9) * TAU;
      const r = near(0.96, 0.12);
      shape.lineTo(x + cos(a) * rx * r, y + sin(a) * ry * r);
    }
    shape.closePath();
    over.fillStyle = STONE[0];
    over.fill(shape);
    over.save();
    over.clip(shape);
    // A flat top that catches the sun, and a face that falls away from it, in strokes along the grain.
    const ridge = near(0.05, 0.15);
    for (let i = 0; i < (rx * ry * 2.2) / (k * k); i++) {
      const u = near(0, 1);
      const v = near(0, 1);
      const over_ = ridge + 0.22 * sin(u * 4 + turn * 6) - v;
      const lit = (over_ > 0 ? 2.7 + over_ * 0.9 : 1.6 + over_ * 1.5) - u * 0.55 + near(0, 0.75);
      const run = near(2.4, 1) * k;
      line([[x + u * rx, y + v * ry], [x + u * rx + run, y + v * ry - run * 0.35]], near(1.5, 0.5) * k, STONE[clamp(round(lit), 0, 4)]);
    }
    if (turn > 0.45) for (let i = 0; i < 16; i++) oval(over, x + near(-rx * 0.25, rx * 0.55), y - ry * near(0.62, 0.3), near(1.8, 0.7) * k, k, 0, pick(LEAVES.slice(1, 4)));
    over.restore();
    oval(mask, x, y, rx, ry, 0, "#00f");
  };

  // Undergrowth over all the land, from the back to the front, with stones along the water.
  const step = 12 * k;
  for (let y = -step; y < H + step * 2; y += step)
    for (let x = -step; x < W + step; x += step) {
      const px = near(x, step * 0.5);
      const py = near(y, step * 0.4);
      const on = inland(px, py) / k;
      if (on < 1.5 || (abs(px - fallX) < 22 * k && py > 3 * k && py < 62 * k)) continue;
      if (on < 8 && random() < 0.42) rock(px, py, near(12, 5) * k, near(8, 3) * k);
      else heap(px, py, near(12, 3) * k, random() < 0.3 ? FERN : LEAVES);
    }

  // The waterfall comes over a ledge between tall stones. The shader makes it run.
  const [, lip, foot, half] = fall;
  rock(fallX - 7 * k, lip - 3 * k, 17 * k, 9 * k);
  rock(fallX + 13 * k, lip - 2 * k, 14 * k, 9 * k);
  for (const ctx of [over, mask]) {
    ctx.fillStyle = ctx === over ? JADE[3] : "#f0f";
    ctx.beginPath();
    ctx.moveTo(fallX - half * 0.78, lip);
    ctx.quadraticCurveTo(fallX, lip - 5 * k, fallX + half * 0.78, lip);
    ctx.lineTo(fallX + half, foot);
    ctx.lineTo(fallX - half, foot);
    ctx.fill();
  }
  rock(fallX - half - 12 * k, 21 * k, 14 * k, 13 * k);
  rock(fallX + half + 11 * k, 23 * k, 13 * k, 14 * k);
  rock(fallX - half - 8 * k, 40 * k, 11 * k, 8 * k);
  rock(fallX - half - 25 * k, 37 * k, 12 * k, 8 * k);
  rock(fallX + half + 8 * k, 43 * k, 11 * k, 8 * k);
  rock(fallX + half + 25 * k, 38 * k, 12 * k, 9 * k);
  heap(fallX - half - 27 * k, 22 * k, 11 * k, FERN);
  heap(fallX + half + 27 * k, 22 * k, 11 * k, FERN);

  // Lotus pads, in families. Each lies flat with a notch cut out, and rocks with the water.
  const pad = (x: number, y: number, r: number, flower: boolean) => {
    const notch = random() * TAU;
    const disc = (grow: number, colour: string, dy = 0) => {
      over.fillStyle = colour;
      over.beginPath();
      over.moveTo(x, y + dy);
      over.ellipse(x, y + dy, r * grow, r * grow * 0.8, 0, notch + 0.24, notch + TAU - 0.24);
      over.fill();
    };
    disc(1, LEAVES[1]);
    disc(0.94, LEAVES[2], -0.5 * k);
    disc(0.72, LEAVES[3], -0.7 * k);
    for (let i = 1; i < 9; i++) {
      const a = notch + (i / 9) * TAU;
      line([[x, y - 0.5 * k], [x + cos(a) * r * 0.82, y + sin(a) * r * 0.64 - 0.5 * k]], 0.55 * k, LEAVES[2]);
    }
    over.beginPath();
    over.ellipse(x, y, r * 0.93, r * 0.73, 0, PI * 1.02, PI * 1.65);
    over.lineWidth = 0.9 * k;
    over.strokeStyle = LEAVES[4];
    over.stroke();
    oval(mask, x, y, r * 1.25, r * 1.05, 0, "#f00");
    if (!flower) return;
    const s = r * 0.62;
    for (const [petals, grow, tone] of [[9, 1.1, BLOSSOM[1]], [8, 0.9, BLOSSOM[2]], [6, 0.6, BLOSSOM[3]], [4, 0.32, BLOSSOM[4]]] as const)
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * TAU + grow * 3;
        oval(over, x + cos(a) * s * grow * 0.75, y - r * 0.24 + sin(a) * s * grow * 0.6, s * 0.44, s * 0.24, atan2(sin(a) * 0.8, cos(a)), tone);
      }
    oval(over, x, y - r * 0.28, s * 0.24, s * 0.2, 0, "#ffd45c");
  };
  const families = wide
    ? [[0.105, 0.72, 5], [0.62, 0.9, 6], [0.93, 0.38, 3], [0.4, 0.2, 3]]
    : [[0.2, 0.86, 5], [0.88, 0.4, 3], [0.16, 0.34, 2]];
  for (const [u, v, count] of families) {
    const placed: [x: number, y: number, r: number][] = [];
    for (let tries = 0; placed.length < count && tries < 90; tries++) {
      const r = near(8, 3) * k;
      const x = near(u * W, 28 * k);
      const y = near(v * H, 17 * k);
      if (inland(x, y) > -r * 0.8 || placed.some(([ox, oy, or]) => hypot(ox - x, (oy - y) * 1.2) < (or + r) * 0.98)) continue;
      placed.push([x, y, r]);
      pad(x, y, r, placed.length === 1 || placed.length === 4);
    }
  }

  // A stone lantern on the far bank, with its light on.
  const lampX = W * (wide ? 0.47 : 0.4);
  const slab = (x: number, up: number, w: number, h: number, colour: string) => {
    over.fillStyle = colour;
    over.fillRect(lampX + (x - w / 2) * k, (31 - up) * k, w * k, h * k);
  };
  for (const [w, h, up] of [[13, 3, 3], [5, 8, 10], [11, 3, 13], [9, 7, 19], [17, 3, 22], [11, 2, 24], [4, 3, 27]]) {
    slab(0, up, w, h, STONE[2]);
    slab(w * 0.32, up, w * 0.36, h, STONE[1]);
    slab(-w * 0.12, up, w * 0.76, 0.9, STONE[4]);
  }
  slab(0, 18, 5, 5, "#f0a030");
  slab(0, 18, 3, 3.6, "#ffd45c");
  heap(lampX - 9 * k, 31 * k, 6 * k, FERN, 2.4);
  heap(lampX + 10 * k, 32 * k, 7 * k, LEAVES, 2.6);

  // The red bridge, high enough for the koi to pass below. It cuts off the near corner.
  const from: Point = [W + 9 * k, H - (wide ? 84 : 62) * k];
  const to: Point = [W - (wide ? 112 : 70) * k, H + 16 * k];
  const long = hypot(to[0] - from[0], to[1] - from[1]);
  const [ax, ay] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const deck = 12 * k;
  // A point on the bridge: along it from 0 to 1, across it from -1 to 1, and above it.
  const at = (u: number, across: number, up = 0): Point => [from[0] + ax * long * u - ay * deck * across, from[1] + ay * long * u + ax * deck * across - up * k - 9 * k * sin(u * PI)];
  const planks = ceil(long / (4.2 * k));
  for (let i = 0; i < planks; i++) {
    const [a, b] = [i / planks, (i + 1) / planks];
    over.beginPath();
    for (const [x, y] of [at(a, -1), at(b, -1), at(b, 1), at(a, 1)]) over.lineTo(x, y);
    over.fillStyle = BARK[1 + (i % 2) + (random() < 0.25 ? 1 : 0)] ?? BARK[2];
    over.fill();
    for (let j = 0; j < 4; j++) {
      const v = near(0, 0.8);
      line([at((a + b) / 2, v), at((a + b) / 2, v + 0.3)], 0.7 * k, pick([BARK[3], BARK[1]]));
    }
    line([at(b, -1), at(b, 1)], 0.8 * k, BARK[0]);
  }
  const rail = (side: number) => {
    const along = (up: number) => Array.from({ length: 25 }, (_, i) => at(i / 24, side, up));
    line(along(0), 3.4 * k, LACQUER[0]);
    line(along(0.8), 2 * k, LACQUER[1]);
    const posts = round(long / (21 * k));
    for (let i = 0; i <= posts; i++) {
      line([at(i / posts, side, 0), at(i / posts, side, 11)], 3.4 * k, LACQUER[1]);
      line([at(i / posts, side, 1), at(i / posts, side, 11)], 1.3 * k, LACQUER[2]);
    }
    line(along(5), 1.5 * k, LACQUER[1]);
    line(along(9.4), 3.6 * k, LACQUER[1]);
    line(along(10), 2.5 * k, LACQUER[2]);
    line(along(10.9), 1.1 * k, LACQUER[3]);
    for (let i = 0; i <= posts; i++) {
      const [x, y] = at(i / posts, side, 13);
      oval(over, x, y, 2.1 * k, 1.9 * k, 0, LACQUER[1]);
      oval(over, x - 0.5 * k, y - 0.6 * k, 1.1 * k, 0.9 * k, 0, "#ffd45c");
    }
  };
  rail(1);
  rail(-1);

  // An old cherry leans in from the corner, in full flower over the water.
  const branch = (points: Point[], width: number) => {
    const own = points.map(([x, y]): Point => [x * k, y * k]);
    line(own, width * k, BARK[0]);
    for (let i = 0; i < width * 1.6; i++) {
      const off = near(0, 0.36) * width * k;
      line(own.map(([x, y]): Point => [near(x + off * 0.5, 0.8 * k), near(y + off, 0.8 * k)]), near(1.1, 0.5) * k, BARK[off < 0 ? 2 + floor(random() * 2) : 1]);
    }
  };
  branch([[-8, 74], [6, 48], [30, 25], [62, 15], [98, 17]], 9);
  branch([[22, 32], [44, 42], [66, 45]], 5);
  branch([[62, 15], [84, 6], [118, 6]], 4);
  branch([[4, 52], [18, 66], [24, 80]], 4);
  for (const [x, y, r] of [[6, 8, 17], [30, 6, 16], [56, 3, 14], [2, 32, 13], [84, 5, 12], [112, 6, 12], [100, 18, 12], [40, 23, 9], [70, 20, 10], [120, 17, 8], [54, 41, 10], [70, 47, 11], [25, 80, 10], [14, 68, 8], [84, 33, 6]]) heap(x * k, y * k, r * k, BLOSSOM, 2.1);

  return { water: water.canvas, over: over.canvas, mask: mask.canvas, fall, inland };
}

/* ------------------------------------ Koi ------------------------------------ */

const CREAM = "#fff3d8";
const RED = "#f0561c";
const INK = "#241f2e";
const GOLD = "#ffbe3c";
type Mark = [x: number, y: number, rx: number, ry: number, colour: string];
// Their coats, nose at 0 and tail at 256, the middle of the back at 0. Each is a real variety.
const BREEDS: { size: number; base: string; marks: Mark[] }[] = [
  // Kohaku: three red steps down a white back.
  { size: 1.12, base: CREAM, marks: [[44, 2, 30, 20, RED], [116, -5, 28, 21, RED], [186, 6, 24, 17, RED]] },
  // Tancho: all white, with one red sun on its head.
  { size: 1, base: CREAM, marks: [[36, 0, 19, 13, "#e23a1c"]] },
  // Sanke: red, and drops of ink.
  { size: 1.04, base: CREAM, marks: [[40, -4, 26, 19, RED], [140, 6, 38, 18, RED], [88, 11, 9, 7, INK], [112, -13, 8, 6, INK], [176, -6, 10, 7, INK], [208, 6, 7, 6, INK]] },
  // Yamabuki: gold from nose to tail.
  { size: 0.86, base: GOLD, marks: [[120, 0, 90, 6, "#ffdf8a"]] },
  // Beni: nearly all red, with white cheeks.
  { size: 0.92, base: "#f0561c", marks: [[30, 15, 18, 7, CREAM], [30, -15, 18, 7, CREAM], [214, 0, 22, 20, CREAM]] },
  // Showa: ink with red and white showing through.
  { size: 0.9, base: INK, marks: [[30, 6, 22, 14, RED], [92, -10, 22, 13, CREAM], [128, 9, 24, 13, RED], [186, -5, 20, 12, CREAM]] },
];
const SKIN_W = 256;
const SKIN_H = 48;

function paintSkins() {
  const ctx = paper(SKIN_W, SKIN_H * BREEDS.length);
  BREEDS.forEach(({ base, marks }, id) => {
    const random = seeded(id * 7 + 2);
    ctx.save();
    ctx.translate(0, id * SKIN_H);
    ctx.beginPath();
    ctx.rect(0, 0, SKIN_W, SKIN_H);
    ctx.clip();
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, SKIN_W, SKIN_H);
    for (const [x, y, rx, ry, colour] of marks) {
      const turn = random() * TAU;
      ctx.beginPath();
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * TAU;
        const r = 1 + 0.14 * sin(a * 3 + turn) + 0.09 * sin(a * 5 - turn);
        ctx.lineTo(x + cos(a) * rx * r, SKIN_H / 2 + y + sin(a) * ry * r);
      }
      ctx.fillStyle = colour;
      ctx.fill();
    }
    // Scales: a net of light and shade behind the head.
    for (let x = 62; x < 244; x += 9)
      for (let y = 2; y < SKIN_H; y += 8) {
        ctx.fillStyle = "rgba(90,20,10,.2)";
        ctx.fillRect(x, y + (x % 2) * 4, 4, 3);
        ctx.fillStyle = "rgba(255,255,235,.26)";
        ctx.fillRect(x + 4, y + (x % 2) * 4, 3, 3);
      }
    ctx.fillStyle = "#150f16";
    for (const y of [5, SKIN_H - 5]) {
      ctx.beginPath();
      ctx.ellipse(27, y, 6.5, 4.6, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  });
  return ctx.canvas;
}

const BODY = 24; // joints from nose to tail root
const VEIL = 11; // and on through the tail fin
const JOINTS = BODY + VEIL;
const LENGTH = 178; // of the body
const STEP = LENGTH / (BODY - 1);
// Half the body's width along it: blunt nose, widest behind the gills, narrow before the tail.
const GIRTH = [0, 14.5, 20, 23, 24.4, 24.4, 23.2, 20.8, 17.4, 13.6, 10, 7.2, 5.8];
function girth(u: number) {
  // The snout is rounded off in the shader.
  if (u < 0.083) return GIRTH[1];
  const i = min(u * 12, 11.999);
  const j = floor(i);
  return GIRTH[j] + (GIRTH[j + 1] - GIRTH[j]) * (i - j);
}

type Koi = {
  breed: number;
  size: number;
  heading: number;
  turning: number;
  pace: number;
  // A koi beats its tail a few times, then glides: `effort` is how hard it beats just now.
  effort: number;
  phase: number;
  cycle: number;
  // 0 just under the surface, 1 near the floor.
  depth: number;
  fright: number;
  veer: number;
  x: Float32Array;
  y: Float32Array;
};

function makeKoi(id: number, W: number, H: number, k: number): Koi {
  const random = seeded(id * 13 + 3);
  const breed = id % BREEDS.length;
  // Chosen by hand, so that the first picture is a composition: the leader near the middle, the others trailing round it.
  const places = [[0.55, 0.5, -2.6], [0.38, 0.76, 0.2], [0.72, 0.56, -1.2], [0.3, 0.4, 2.7], [0.2, 0.62, 1.2], [0.5, 0.3, 0.3]];
  const [u, v, heading] = id < places.length ? places[id] : [0.15 + random() * 0.6, 0.15 + random() * 0.7, random() * TAU];
  const size = BREEDS[breed].size * (id < BREEDS.length ? 1 : 0.7 + random() * 0.3) * k;
  const x = new Float32Array(JOINTS);
  const y = new Float32Array(JOINTS);
  for (let i = 0; i < JOINTS; i++) {
    x[i] = u * W - cos(heading) * i * STEP * size;
    y[i] = v * H - sin(heading) * i * STEP * size;
  }
  return { breed, size, heading, turning: 0, pace: 30 * k, effort: 0.5, phase: id * 1.9, cycle: random() * 5, depth: 0.3, fright: 0, veer: 1, x, y };
}

const FRIGHT_SECONDS = 2.4;

// Rows of bank along the top, in the scale of the garden.
const BANK = 32;

function swim(shoal: Koi[], dt: number, t: number, W: number, H: number, k: number, top: number) {
  // The middle of the open water.
  const cx = W * 0.49;
  const cy = (top + H) / 2;
  for (let id = 0; id < shoal.length; id++) {
    const koi = shoal[id];
    const x = koi.x[0];
    const y = koi.y[0];
    const { size } = koi;
    // How sharply to turn to face (dx, dy): 1 is hard right, -1 hard left.
    const toward = (dx: number, dy: number) => {
      const off = atan2(dy, dx) - koi.heading;
      return clamp(atan2(sin(off), cos(off)) * 1.3, -1, 1);
    };
    // A slow wander, with a gentle pull round the open water.
    let want = 0.42 * sin(t * 0.31 + id * 2.1) + 0.3 * sin(t * 0.83 + id * 4.3);
    want += 0.22 * toward(-(y - cy) * (W / H), (x - cx) * (H / W));
    for (let o = 0; o < shoal.length; o++) {
      if (o === id) continue;
      const other = shoal[o];
      for (let j = 0; j < BODY; j += 8) {
        const dx = other.x[j] - x;
        const dy = other.y[j] - y;
        const gap = hypot(dx, dy) / (130 * size);
        if (gap < 1) want -= (1 - gap) * 1.15 * toward(dx, dy);
      }
    }
    koi.fright = max(0, koi.fright - dt / FRIGHT_SECONDS);
    // First the body snaps into a C, then the tail throws it forward.
    const snap = smooth(0.86, 1, koi.fright);
    const dash = smooth(0.2, 0.95, koi.fright);
    // Near the edge, turning back outweighs the rest, or a crowd could push one out.
    const out = hypot((x - cx) / (W * 0.36), (y - cy) / ((H - top) * 0.39));
    const bank = clamp((out - 0.72) * 2.6, 0, 1);
    want = clamp(want, -1, 1) * (1 - bank) + 1.5 * bank * toward(cx - x, cy - y);
    koi.turning += (want * (0.62 + 1.6 * dash * bank) - koi.turning) * min(1, dt * 2.6);
    // However much it wants to, it cannot turn tighter than its own body allows.
    const tightest = koi.pace / (LENGTH * 0.52 * size);
    koi.turning = clamp(koi.turning, -tightest, tightest);
    koi.heading += (koi.turning + 8.5 * snap * koi.veer) * dt;

    // Beat, beat, glide.
    koi.cycle += dt * (0.8 + 0.12 * (id % 3));
    const beating = smooth(0, 0.6, koi.cycle % 5.2) * (1 - smooth(2, 3.1, koi.cycle % 5.2));
    const effort = max((0.2 + 0.8 * beating), 0.45 * min(1, abs(koi.turning)), 1.7 * dash);
    koi.effort += (effort - koi.effort) * min(1, dt * (dash > 0.1 ? 9 : 2.4));
    const cruise = (16 + 66 * koi.effort + 320 * dash * (1 - snap)) * (0.55 + 0.45 * (size / k)) * k;
    koi.pace += (cruise - koi.pace) * min(1, dt * (dash > 0.1 ? 7 : 1.3));
    koi.phase += dt * (1.5 + 3.4 * min(koi.effort, 1) + 13 * dash);
    const level = 0.32 + 0.26 * sin(t * 0.11 + id * 2.4) + 0.4 * dash;
    koi.depth += (clamp(level, 0, 1) - koi.depth) * min(1, dt * 0.9);

    koi.x[0] = x + cos(koi.heading) * koi.pace * dt;
    koi.y[0] = y + sin(koi.heading) * koi.pace * dt;
    // The rest of the body is towed along behind the head.
    const reach = STEP * size;
    for (let i = 1; i < JOINTS; i++) {
      const dx = koi.x[i] - koi.x[i - 1];
      const dy = koi.y[i] - koi.y[i - 1];
      const d = hypot(dx, dy) || 1;
      koi.x[i] = koi.x[i - 1] + (dx / d) * reach;
      koi.y[i] = koi.y[i - 1] + (dy / d) * reach;
    }
  }
}

// Per corner: x, y, then along and across the part (0 to 1, -1 to 1), the way across it on the page, which part, which coat, depth.
const KOI_FLOATS = 9;
const FIN_STEPS = 7;
const MAX_KOI = 16;
const CORNERS_PER_KOI = (BODY - 1 + VEIL + 5 * FIN_STEPS) * 6;
const [IS_BODY, IS_VEIL, IS_FIN, IS_RIDGE, IS_PETAL] = [0, 1, 2, 3, 4];

// Reused by every koi on every frame.
const px = new Float32Array(JOINTS);
const py = new Float32Array(JOINTS);
const nx = new Float32Array(JOINTS);
const ny = new Float32Array(JOINTS);

function buildKoi(out: Float32Array, start: number, koi: Koi) {
  const { size, phase, breed, depth, x, y } = koi;
  let n = start;
  const corner = (cx: number, cy: number, u: number, v: number, wx: number, wy: number, part: number) => {
    out[n++] = cx; out[n++] = cy; out[n++] = u; out[n++] = v; out[n++] = wx; out[n++] = wy; out[n++] = part; out[n++] = breed; out[n++] = depth;
  };
  // The swimming wave, growing from almost nothing at the head to the tip of the tail.
  const beat = min(koi.effort, 1.5);
  for (let i = 0; i < JOINTS; i++) {
    const a = max(i - 1, 0);
    const b = min(i + 1, JOINTS - 1);
    const d = hypot(x[b] - x[a], y[b] - y[a]) || 1;
    const u = i / (BODY - 1);
    const sway = (0.9 + 13.5 * u * u) * (0.22 + 0.78 * beat) * sin(phase - u * 3.7) * size;
    px[i] = x[i] - ((y[b] - y[a]) / d) * sway;
    py[i] = y[i] + ((x[b] - x[a]) / d) * sway;
  }
  for (let i = 0; i < JOINTS; i++) {
    const a = max(i - 1, 0);
    const b = min(i + 1, JOINTS - 1);
    const d = hypot(px[b] - px[a], py[b] - py[a]) || 1;
    nx[i] = -(py[b] - py[a]) / d;
    ny[i] = (px[b] - px[a]) / d;
  }

  // A fin: a fan from its root, trailing back, its tip lagging behind as it sculls.
  const fin = (joint: number, side: number, long: number, wide: number, open: number) => {
    const root = girth(joint / (BODY - 1)) * 0.72 * size * side;
    const bx = px[joint] + nx[joint] * root;
    const by = py[joint] + ny[joint] * root;
    const back = atan2(-nx[joint], ny[joint]);
    let cx = bx;
    let cy = by;
    let lx = 0, ly = 0, rx = 0, ry = 0, pvx = 0, pvy = 0;
    for (let i = 0; i <= FIN_STEPS; i++) {
      const u = i / FIN_STEPS;
      // Held out for a glide or a brake, folded back for a dash. The back of a koi is where `back` points.
      const scull = 0.16 * sin(phase * 0.55 + side * 0.7 + joint - u * 1.5);
      const a = back + side * -(open * (1 - 0.45 * u) + scull) * (1 - 0.72 * min(1, koi.fright * 1.6));
      if (i) {
        cx += (cos(a) * long * size) / FIN_STEPS;
        cy += (sin(a) * long * size) / FIN_STEPS;
      }
      const half = wide * size * (0.16 + 0.84 * sin(min(1, u * 1.25) * PI * 0.5));
      const vx = -sin(a), vy = cos(a);
      const nlx = cx - vx * half, nly = cy - vy * half, nrx = cx + vx * half, nry = cy + vy * half;
      if (i) {
        const q = (i - 1) / FIN_STEPS;
        corner(lx, ly, q, -1, pvx, pvy, IS_FIN); corner(rx, ry, q, 1, pvx, pvy, IS_FIN); corner(nlx, nly, u, -1, vx, vy, IS_FIN);
        corner(nlx, nly, u, -1, vx, vy, IS_FIN); corner(rx, ry, q, 1, pvx, pvy, IS_FIN); corner(nrx, nry, u, 1, vx, vy, IS_FIN);
      }
      lx = nlx; ly = nly; rx = nrx; ry = nry; pvx = vx; pvy = vy;
    }
  };
  const strip = (from: number, to: number, part: number, half: (u: number, side: number) => number, shift = 0) => {
    for (let i = from; i < to; i++) {
      for (const [j, side] of [[i, -1], [i, 1], [i + 1, -1], [i + 1, -1], [i, 1], [i + 1, 1]]) {
        const u = (j - from) / (to - from);
        const reach = (half(u, side) * side + shift * sin(u * PI)) * size;
        corner(px[j] + nx[j] * reach, py[j] + ny[j] * reach, u, side, nx[j], ny[j], part);
      }
    }
  };

  // From the bottom up: tail, the fins under the belly, the big pair behind the gills, the body, and the fin on its back.
  // Seen from above the tail stands on edge, so it opens and closes as it folds from side to side.
  const fold = sin(phase - 4.6);
  strip(BODY - 1, JOINTS - 1, IS_VEIL, (u, side) => 5.4 + 29 * u ** 0.72 * (0.68 + 0.32 * fold * side));
  for (const side of [-1, 1]) fin(13, side, 38, 13, 0.6);
  for (const side of [-1, 1]) fin(6, side, 66, 27, 0.95);
  strip(0, BODY - 1, IS_BODY, (u) => girth(u));
  // The fin on the back is the height of FIN_STEPS joints.
  strip(9, 9 + FIN_STEPS, IS_RIDGE, (u) => 1.4 + 3 * (1 - u), 2.4 * sin(phase - 2.2));
  return n;
}

/* ---------------------------------- Petals ----------------------------------- */

const PETALS = 54;
type Petal = { x: number; y: number; vx: number; vy: number; angle: number; spin: number; size: number; tone: number };

/* ---------------------------------- Shaders ---------------------------------- */

// Every texture has the top of the scene at 0, like a canvas. Only the last pass turns the picture over.
const FULL = `#version 300 es
out vec2 uv;
void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(uv * 2. - 1., 0., 1.); }`;

const MAX_DROPS = 16;

// The surface itself, one cell of water for each cell on screen. Red is its height, green how fast that changes.
const WAVES = `#version 300 es
precision highp float;
uniform sampler2D uWaves, uMask;
uniform vec2 uSize;
uniform vec4 uDrops[${MAX_DROPS}]; // x, y, radius, strength
uniform int uCount;
in vec2 uv;
out vec4 next;
void main() {
  vec2 e = 1. / uSize;
  vec2 here = texture(uWaves, uv).rg;
  float around = (texture(uWaves, uv + vec2(e.x, 0)).r + texture(uWaves, uv - vec2(e.x, 0)).r + texture(uWaves, uv + vec2(0, e.y)).r + texture(uWaves, uv - vec2(0, e.y)).r) * .2
    + (texture(uWaves, uv + e).r + texture(uWaves, uv - e).r + texture(uWaves, uv + vec2(e.x, -e.y)).r + texture(uWaves, uv + vec2(-e.x, e.y)).r) * .05;
  float v = (here.g + (around - here.r) * .62) * .985;
  float h = (here.r + v) * .998;
  for (int i = 0; i < uCount; i++) {
    vec2 d = (uv * uSize - uDrops[i].xy) / uDrops[i].z;
    float r = dot(d, d);
    h += uDrops[i].w * (1. - r) * exp(-r); // pushed down in the middle, up around it: no water is lost
  }
  vec2 edge = smoothstep(vec2(0), e * 9., uv) * smoothstep(vec2(0), e * 9., 1. - uv);
  // It ends at the banks, and calms towards the sides of the scene, so waves do not come back from there.
  next = vec4(clamp(vec2(h, v) * mix(.9, 1., edge.x * edge.y) * (1. - texture(uMask, uv).b), -4., 4.), 0, 1);
}`;

const KOI_VERTEX = `#version 300 es
layout(location = 0) in vec2 at;
layout(location = 1) in vec4 part; // along, across, and the way across on the page
layout(location = 2) in vec3 which; // part, coat, depth
uniform vec2 uSize;
out vec2 vPart, vSide;
flat out int vKind, vCoat;
out float vDepth;
void main() {
  vPart = part.xy; vSide = part.zw; vKind = int(which.x + .5); vCoat = int(which.y + .5); vDepth = which.z;
  gl_Position = vec4(at / uSize * 2. - 1., 0., 1.);
}`;

const KOI_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uCoats;
in vec2 vPart, vSide;
flat in int vKind, vCoat;
in float vDepth;
out vec4 colour;
const vec3 LINE = vec3(.30, .15, .10);
void main() {
  float u = vPart.x, v = vPart.y, alpha = 1.;
  vec3 seen;
  if (vKind == ${IS_PETAL}) {
    if (length(vPart) > 1.) discard;
    seen = vCoat == 0 ? vec3(1., .94, .93) : vCoat == 1 ? vec3(1., .75, .8) : vec3(.91, .53, .64);
    colour = vec4(seen, 1.);
    return;
  }
  // Fins take a little of the coat's colour.
  vec3 fin = vCoat == 3 ? vec3(1., .86, .52) : vCoat == 5 ? vec3(.72, .7, .72) : vec3(1., .93, .78);
  if (vKind == ${IS_BODY}) {
    float snout = pow(max(0., 1. - pow(1. - clamp(u / .083, 0., 1.), 2.3)), .52);
    v /= max(snout, .02);
    if (abs(v) > 1.) discard;
    seen = texture(uCoats, vec2(clamp(u, .004, .996), (float(vCoat) + clamp(v * .5 + .5, .03, .97)) / ${BREEDS.length}.)).rgb;
    float lit = dot(vSide * v, vec2(-.45, -.8));
    seen = seen * (.94 + .2 * lit) + .06 * smoothstep(.1, .6, lit);
    seen = mix(seen, LINE, smoothstep(.8, .95, abs(v)) * .8);
  } else if (vKind == ${IS_VEIL}) {
    float end = .58 + .42 * pow(abs(v), 1.2);
    if (u > end) discard;
    seen = fin * (.78 + .22 * step(.45, fract(v * 4.5 + .25)));
    seen = mix(seen, LINE, .6 * max(smoothstep(.82, .95, abs(v)), smoothstep(end - .08, end, u)));
  } else if (vKind == ${IS_FIN}) {
    float end = .98 - .42 * v * v;
    if (u > end) discard;
    seen = fin * (.8 + .2 * step(.45, fract(v * 3.5 + .25)));
    seen = mix(seen, LINE, .6 * max(smoothstep(.8, .95, abs(v)), smoothstep(end - .1, end, u)));
  } else {
    seen = fin * (v * vSide.y > 0. ? .62 : 1.);
    alpha = .5 * smoothstep(1., .6, u);
  }
  // Deeper koi are a little greener.
  seen = mix(seen, vec3(.1, .48, .4), .22 * vDepth);
  colour = vec4(seen, 1.) * alpha;
}`;

const POND = `#version 300 es
precision highp float;
uniform sampler2D uWaves, uWater, uOver, uMask, uKoi;
uniform vec2 uSize;
uniform vec4 uFall;
uniform float uTime, uScale;
uniform vec3 uPalette[${PALETTE.length}];
out vec4 colour;

float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
// Thin threads of sunlight on the floor: where two drifting fields are level.
float threads(vec2 p) {
  float a = noise(p + vec2(uTime * .22, uTime * .1)) + .5 * noise(p * 2.1 - vec2(uTime * .16, -uTime * .2));
  float b = noise(p * 1.1 + vec2(40. - uTime * .15, uTime * .19)) + .5 * noise(p * 2.3 + vec2(uTime * .2, 9.));
  return smoothstep(.13, .0, abs(a - b));
}
const float BAYER[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);

void main() {
  vec2 cell = vec2(floor(gl_FragCoord.x), uSize.y - 1. - floor(gl_FragCoord.y));
  vec2 uv = (cell + .5) / uSize, e = 1. / uSize, p = cell / uScale;
  vec2 slope = vec2(texture(uWaves, uv + vec2(e.x, 0)).r - texture(uWaves, uv - vec2(e.x, 0)).r,
                    texture(uWaves, uv + vec2(0, e.y)).r - texture(uWaves, uv - vec2(0, e.y)).r);
  vec4 mask = texture(uMask, uv);
  vec2 fall = (cell - uFall.xy) / vec2(uFall.w, uFall.z - uFall.y);
  float land = mask.b, falls = step(.5, mask.r) * step(.5, land) * step(abs(fall.x), 1.1) * step(abs(fall.y - .4), .65), floats = mask.r * (1. - land);
  vec2 swell = vec2(sin(p.y * .21 + uTime * 1.1 + 1.5 * sin(p.x * .07 - uTime * .5)), cos(p.x * .13 - uTime * .8 + 1.4 * sin(p.y * .15 + uTime * .6)));

  // Water: what lies below bends with the waves.
  vec2 bend = (slope * 15. + swell * .75) * uScale * e;
  vec3 seen = texture(uWater, uv + bend).rgb;
  float bright = smoothstep(.2, .62, seen.g);
  float shade = textureLod(uOver, uv + bend - vec2(2.5, 6.) * uScale * e, 1.6).a;
  float under = texture(uKoi, uv + bend - vec2(3., 9.) * uScale * e).a;
  seen = mix(seen, vec3(.03, .2, .2), max(shade * .62, under * .58));
  float open = bright * (1. - .8 * shade);
  float light = threads((p + swell * 1.4) * vec2(.052, .085)) * smoothstep(.35, .65, noise(p * vec2(.03, .05) + uTime * .08));
  seen += vec3(.7, 1., .8) * open * (light * .2 + .17 * (hash(cell) - .5));
  // Short glints that come and go.
  vec2 spot = floor(vec2(cell.x + cell.y, cell.y) / vec2(5., 1.));
  float when = hash(spot + 5.);
  seen += open * step(.965, hash(spot + 19.)) * pow(max(0., sin(uTime * (.5 + when) + when * 90.)), 8.) * .5;

  vec4 koi = texture(uKoi, uv + bend * .5);
  seen = seen * (1. - koi.a) + koi.rgb * (1. - .3 * shade);
  // Waves catch the sun on one side and are dark on the other.
  float tilt = dot(slope, vec2(-.5, -.86));
  seen += vec3(.75, 1., .88) * clamp(tilt * 2.8, 0., .6) - vec3(.25, .22, .18) * clamp(-tilt * 2.8, 0., 1.);

  // Everything above the water. Leaves stir in the air; pads ride the waves.
  vec2 sway = vec2(sin(uTime * .9 + p.y * .08 + p.x * .05), .6 * cos(uTime * .75 + p.x * .07)) * mask.g * (1. - falls) * .85;
  vec4 top = texture(uOver, uv + (sway + slope * 9. * floats + swell * .35 * floats) * uScale * e);
  seen = seen * (1. - top.a) + top.rgb;

  if (falls > .5) {
    // Strands of water that speed up on the way down and turn white.
    float y = pow(clamp(fall.y, 0., 1.), .7), x = fall.x / (.78 + .22 * fall.y);
    float strand = .55 * noise(vec2(x * 9., y * 2.2 - uTime * 2.4)) + .45 * noise(vec2(x * 21. + 5., y * 4. - uTime * 4.2));
    strand += .16 * smoothstep(.35, 1., y) - .2 * smoothstep(.7, 1., abs(x)) + .3 * smoothstep(.09, .0, abs(fall.y - .42 - .05 * sin(x * 5.)));
    seen = mix(vec3(.05, .3, .3), vec3(.2, .62, .6), smoothstep(.2, .45, strand));
    seen = mix(seen, vec3(.62, .92, .9), smoothstep(.42, .58, strand));
    seen = mix(seen, vec3(1), smoothstep(.58, .72, strand));
  }
  // Foam where it lands, and spray on the water around it.
  vec2 foot = (cell - vec2(uFall.x, uFall.z + 1. * uScale)) / uScale;
  float boil = noise(foot * vec2(.32, .4) + vec2(sin(uTime * 1.7), -uTime * 3.4));
  float foam = 1. - smoothstep(.45, 1., length(foot / vec2(18., 6.)) + (boil - .5) * 1.1);
  float spray = step(.8, noise(foot * .9 + vec2(0, -uTime * 3.))) * smoothstep(34., 12., length(foot * vec2(1., 2.))) * step(0., foot.y) * (1. - land);
  seen = mix(seen, vec3(.95, 1., .98), max(foam * .95, spray * .7));

  // Nudged by a dither pattern, then the nearest colour of the palette.
  ivec2 b = ivec2(cell) & 3;
  seen += (BAYER[b.y * 4 + b.x] / 15. - .5) * .17;
  vec3 best = uPalette[0];
  float closest = 9.;
  for (int i = 0; i < ${PALETTE.length}; i++) {
    vec3 d = seen - uPalette[i];
    float far = dot(d * d, vec3(.32, .55, .2));
    if (far < closest) { closest = far; best = uPalette[i]; }
  }
  colour = vec4(best, 1.);
}`;

/* ------------------------------------ Scene ---------------------------------- */

const TICK = 1 / 60;
const MAX_CELLS = 400000;
// How many cells a ring travels in a second. It follows from the stiffness in WAVES.
const WAVE_SPEED = 33;

function mountPond(root: HTMLDivElement, scene: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;top:0;left:0;image-rendering:pixelated";
  scene.append(canvas);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let gpu = makeGpu(canvas);
  let set: Settings | undefined;
  let garden: Garden | undefined;
  // The scene in cells, the size of a cell, and the size of the garden's things. The koi shrink less, to stay easy to see on a phone.
  let W = 0, H = 0, cell = 0, k = 1, koiScale = 1;
  const shoal: Koi[] = [];
  const mesh = new Float32Array((MAX_KOI * CORNERS_PER_KOI + PETALS * 6) * KOI_FLOATS);
  const drops = new Float32Array(MAX_DROPS * 4);
  let dropCount = 0;
  let petals: Petal[] = [];
  const ring = { x: 0, y: 0, born: -99 };
  let clock = 0, owed = 0, last = 0, raf = 0, visible = false;

  const drop = (x: number, y: number, radius: number, strength: number) => {
    if (dropCount < MAX_DROPS) drops.set([x, y, radius, strength], dropCount++ * 4);
  };

  function strew() {
    const random = seeded(63);
    petals = Array.from({ length: PETALS }, () => {
      // Thickest below the tree, thinning out over the pond.
      let x = 0, y = 0;
      do {
        x = W * random() ** 1.5;
        y = H * random() ** 1.15;
      } while (garden!.inland(x, y) > -2 * k);
      return { x, y, vx: 0, vy: 0, angle: random() * TAU, spin: 0, size: (0.95 + 0.75 * random()) * max(k, 0.8), tone: floor(random() * 3) };
    });
  }
  function driftPetals() {
    const age = clock - ring.born;
    for (const petal of petals) {
      const dx = petal.x - ring.x;
      const dy = petal.y - ring.y;
      const r = hypot(dx, dy) + 1;
      const push = age < 3 ? max(0, 1 - abs(r - age * WAVE_SPEED) / 8) * (1 - age / 3) * 34 : 0;
      // A slow stream from the tree towards the open side.
      petal.vx += ((1.1 + 0.8 * sin(petal.y / (22 * k) + clock * 0.1)) * k - petal.vx) * TICK * 0.8 + (dx / r) * push * TICK;
      petal.vy += ((0.9 + 0.8 * cos(petal.x / (26 * k) - clock * 0.08)) * k - petal.vy) * TICK * 0.8 + (dy / r) * push * TICK;
      petal.spin += (0.12 * (petal.tone - 1) - petal.spin) * TICK + push * 0.004;
      petal.x += petal.vx * TICK;
      petal.y += petal.vy * TICK;
      petal.angle += petal.spin * TICK;
      if (petal.x > W + 3 || petal.y > H + 3 || garden!.inland(petal.x, petal.y) > 3 * k) {
        // Another one takes its place, out of sight below the blossom.
        petal.x = (56 + 16 * Math.random()) * k;
        petal.y = (40 + 8 * Math.random()) * k;
      }
    }
  }

  // One step of the whole pond, always the same length, so it behaves the same on every screen.
  function step() {
    clock += TICK;
    swim(shoal, TICK, clock, W, H, koiScale, BANK * k);
    for (const koi of shoal) {
      const strong = (1 - koi.depth) ** 2 * koi.effort * 0.04 + koi.fright ** 2 * 0.16;
      if (strong > 0.012) drop(koi.x[BODY - 1], koi.y[BODY - 1], 2.6 * k, strong * sin(koi.phase - 3.7));
    }
    // The waterfall never stops stirring the water.
    const [x, , foot, half] = garden!.fall;
    drop(x + (Math.random() - 0.5) * 2 * half, foot + (3 + 3 * Math.random()) * k, 2.4 * k, (Math.random() - 0.5) * 0.42);
    driftPetals();
    gpu?.ripple(drops, dropCount, W, H);
    dropCount = 0;
  }

  function draw() {
    if (!gpu || !garden) return;
    let n = 0;
    for (const koi of shoal) n = buildKoi(mesh, n, koi);
    for (const { x, y, angle, size, tone } of petals) {
      const [c, s] = [cos(angle) * size, sin(angle) * size];
      for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) {
        mesh.set([x + c * u * 1.25 - s * v * 0.8, y + s * u * 1.25 + c * v * 0.8, u, v, 0, 0, IS_PETAL, tone, 0], n);
        n += KOI_FLOATS;
      }
    }
    gpu.draw(mesh, n, clock, W, H, k, garden.fall);
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    // Never more than three steps to catch up, or a slow machine would only fall further behind.
    owed = min(owed + ((now - last) / 1000) * max(0, set!.speed), TICK * 3);
    last = now;
    if (owed < TICK) return;
    for (; owed >= TICK; owed -= TICK) step();
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (!visible || !gpu || !garden || !set) return;
    draw();
    if (calm.matches || set.speed <= 0) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stock() {
    const count = clamp(round(set!.fish), 0, MAX_KOI);
    shoal.length = min(shoal.length, count);
    while (shoal.length < count) shoal.push(makeKoi(shoal.length, W, H, koiScale));
  }
  function layout() {
    const { clientWidth: width, clientHeight: height } = scene;
    if (!width || !height || !set) return;
    // Finer in a small space, or there would be too few cells to draw a garden with.
    const wanted = max(1, round(set.pixelSize * (min(width, height) < 480 ? 0.75 : 1)));
    const size = max(wanted, ceil(sqrt((width * height) / MAX_CELLS)));
    const [oldW, oldH, oldScale] = [W, H, koiScale];
    if (size === cell && ceil(width / size) === W && ceil(height / size) === H) return;
    cell = size;
    W = ceil(width / cell);
    H = ceil(height / cell);
    k = clamp(sqrt(W * H) / 285, 0.4, 2.4);
    koiScale = 0.285 * k ** 0.75;
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = `${W * cell}px`;
    canvas.style.height = `${H * cell}px`;
    garden = paintGarden(W, H, k);
    if (oldW) {
      // A new size moves everyone along with the pond, so they swim on instead of starting over.
      for (const koi of shoal) {
        koi.size *= koiScale / oldScale;
        for (let i = 0; i < JOINTS; i++) {
          koi.x[i] *= W / oldW;
          koi.y[i] *= H / oldH;
        }
      }
      swim(shoal, 0, clock, W, H, koiScale, BANK * k);
    } else {
      stock();
      // Lets them find their curves before anyone sees them.
      for (let i = 0; i < 90; i++) swim(shoal, 1 / 45, clock + i / 45, W, H, koiScale, BANK * k);
    }
    strew();
    gpu?.fit(garden, W, H);
    draw();
  }

  const events = new AbortController();
  const { signal } = events;
  root.addEventListener(
    "pointerdown",
    (event) => {
      if (!raf || !set) return;
      const box = scene.getBoundingClientRect();
      const x = (event.clientX - box.left) / cell;
      const y = (event.clientY - box.top) / cell;
      if (garden!.inland(x, y) > 0) return;
      drop(x, y, 4.4 * k, -2.6);
      Object.assign(ring, { x, y, born: clock });
      if (!set.startle) return;
      for (const koi of shoal) {
        let near = Infinity;
        for (let i = 0; i < JOINTS; i += 2) near = min(near, hypot(koi.x[i] - x, koi.y[i] - y));
        const hit = near < 30 * koi.size;
        // Its neighbours feel it too, a little.
        if (!hit && near > 80 * koi.size) continue;
        koi.fright = max(koi.fright, hit ? 1 : 0.4);
        koi.veer = sin(atan2(y - koi.y[0], x - koi.x[0]) - koi.heading) > 0 ? -1 : 1;
      }
    },
    { signal },
  );
  calm.addEventListener("change", play, { signal });
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      gpu = null;
      cancelAnimationFrame(raf);
      raf = 0;
    },
    { signal },
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      gpu = makeGpu(canvas);
      if (garden) gpu?.fit(garden, W, H);
      play();
    },
    { signal },
  );
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  watch.observe(scene);
  const resized = new ResizeObserver(layout);
  resized.observe(scene);

  return {
    set(next: Settings) {
      set = next;
      layout();
      if (garden) stock();
      play();
    },
    stop() {
      cancelAnimationFrame(raf);
      events.abort();
      watch.disconnect();
      resized.disconnect();
      // Browsers allow only a few contexts at once: hand this one back.
      canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}

/* ------------------------------------- GPU ----------------------------------- */

function makeGpu(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  // Waves need textures that hold more than 256 steps.
  if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return null;

  const compile = (vertex: string, fragment: string) => {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader) ?? "BlossomPond: shader failed");
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program) ?? "BlossomPond: shader failed");
    const at: Record<string, WebGLUniformLocation | null> = {};
    for (let i = (gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) ?? 0) - 1; i >= 0; i--) {
      const { name } = gl.getActiveUniform(program, i)!;
      at[name.replace("[0]", "")] = gl.getUniformLocation(program, name);
    }
    return { program, at };
  };
  const waves = compile(FULL, WAVES);
  const koi = compile(KOI_VERTEX, KOI_FRAGMENT);
  const pond = compile(FULL, POND);

  const texture = (filter: number = gl.LINEAR) => {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return made;
  };
  const load = (into: WebGLTexture, image: HTMLCanvasElement, mips = false) => {
    gl.bindTexture(gl.TEXTURE_2D, into);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  };
  const coats = texture();
  load(coats, paintSkins());
  const [water, mask, over] = [texture(), texture(), texture(gl.LINEAR_MIPMAP_LINEAR)];

  const array = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  let offset = 0;
  [2, 4, 3].forEach((size, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, KOI_FLOATS * 4, offset * 4);
    offset += size;
  });
  const nothing = gl.createVertexArray();

  const target = () => {
    const made = { texture: texture(), frame: gl.createFramebuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, made.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made.texture, 0);
    return made;
  };
  let sheets = [target(), target()];
  const life = target();

  const bind = (what: typeof waves, textures: Record<string, WebGLTexture>) => {
    gl.useProgram(what.program);
    Object.entries(textures).forEach(([name, made], unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, made);
      gl.uniform1i(what.at[name], unit);
    });
    gl.activeTexture(gl.TEXTURE0);
    return what.at;
  };

  return {
    fit(garden: Garden, W: number, H: number) {
      load(water, garden.water);
      load(mask, garden.mask);
      load(over, garden.over, true);
      gl.bindTexture(gl.TEXTURE_2D, life.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W * FINE, H * FINE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const { texture: made, frame } of sheets) {
        gl.bindTexture(gl.TEXTURE_2D, made);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
    },
    ripple(drops: Float32Array, count: number, W: number, H: number) {
      const at = bind(waves, { uWaves: sheets[0].texture, uMask: mask });
      gl.disable(gl.BLEND);
      gl.bindVertexArray(nothing);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sheets[1].frame);
      gl.viewport(0, 0, W, H);
      gl.uniform2f(at.uSize, W, H);
      gl.uniform4fv(at.uDrops, drops);
      gl.uniform1i(at.uCount, count);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      sheets = [sheets[1], sheets[0]];
    },
    draw(mesh: Float32Array, floats: number, time: number, W: number, H: number, k: number, fall: Garden["fall"]) {
      let at = bind(koi, { uCoats: coats });
      gl.bindFramebuffer(gl.FRAMEBUFFER, life.frame);
      gl.viewport(0, 0, W * FINE, H * FINE);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2f(at.uSize, W, H);
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.DYNAMIC_DRAW, 0, floats);
      gl.drawArrays(gl.TRIANGLES, 0, floats / KOI_FLOATS);

      at = bind(pond, { uWaves: sheets[0].texture, uWater: water, uOver: over, uMask: mask, uKoi: life.texture });
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.bindVertexArray(nothing);
      gl.uniform2f(at.uSize, W, H);
      gl.uniform4f(at.uFall, ...fall);
      gl.uniform1f(at.uTime, time);
      gl.uniform1f(at.uScale, k);
      gl.uniform3fv(at.uPalette, PALETTE_FLOATS);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

const PALETTE_FLOATS = PALETTE.flatMap((hex) => rgb(hex).map((v) => v / 255));
