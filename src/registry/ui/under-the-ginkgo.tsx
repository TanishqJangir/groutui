"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A dark pond on the day a ginkgo drops its leaves, with long-finned koi passing under the gold. Drawn entirely in code.
export function UnderTheGinkgo({
  fish = 6,
  leaves = 1,
  leaf = "#f2b90f",
  water = "#0a1c2b",
  sky = "#a3b1dc",
  ripple = 1,
  speed = 1,
  startle = true,
  className = "h-96",
  children,
}: {
  fish?: number;
  leaves?: number;
  leaf?: string;
  water?: string;
  sky?: string;
  ripple?: number;
  speed?: number;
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
  useEffect(
    () => pondRef.current?.set({ fish, leaves, leaf: rgb(leaf), water: rgb(water), sky: rgb(sky), ripple, speed, startle }),
    [fish, leaves, leaf, water, sky, ripple, speed, startle],
  );

  return (
    <div ref={rootRef} className={`relative isolate w-full overflow-clip text-[#f6f1e4] ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" style={{ background: water }}>
        {/* Stays in the window while a long page scrolls over it, so it never needs more pixels than that. */}
        <div ref={sceneRef} className="sticky top-0 h-full max-h-dvh overflow-hidden" />
      </div>
      {children}
    </div>
  );
}

type Settings = {
  fish: number;
  leaves: number;
  leaf: number[];
  water: number[];
  sky: number[];
  ripple: number;
  speed: number;
  startle: boolean;
};
type Point = [x: number, y: number];

const { PI, sin, cos, hypot, atan2, min, max, abs, floor, sqrt, exp, round } = Math;
const TAU = PI * 2;
const clamp = (v: number, lo: number, hi: number) => max(lo, min(hi, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
// "#rrggbb" as three numbers from 0 to 1.
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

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
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d")!;
}

/* ------------------------------ Painted textures ----------------------------- */

const CELL = 256;
const KINDS = 8;

// Eight ginkgo leaves. Red holds light and shade, green how lime a spot is, blue how withered:
// the shader turns those into colours, so the leaves can take any.
function paintLeaves() {
  const ctx = paper(CELL * 4, CELL * 2);
  for (let kind = 0; kind < KINDS; kind++) {
    const random = seeded(kind * 97 + 11);
    ctx.save();
    ctx.translate((kind % 4) * CELL, floor(kind / 4) * CELL);
    ctx.beginPath();
    ctx.rect(0, 0, CELL, CELL);
    ctx.clip();
    // The blade opens upwards from here.
    ctx.translate(CELL / 2, 172);
    const half = 0.98 + random() * 0.42;
    const cleft = kind % 3 === 2 ? 0.06 : 0.2 + random() * 0.4;
    const lean = (random() - 0.5) * 0.16;
    const waves = [random() * TAU, random() * TAU, random() * TAU];
    const rim = (a: number) => {
      const u = a / half;
      const wavy = 1 + 0.035 * sin(a * 7 + waves[0]) + 0.022 * sin(a * 17 + waves[1]) + 0.012 * sin(a * 39 + waves[2]);
      return 138 * wavy * (1 - 0.2 * abs(u) ** 2.6) * (1 - cleft * exp(-(((a - lean) / 0.075) ** 2)));
    };
    const at = (a: number, r: number): Point => [sin(a) * r, -cos(a) * r];
    const blade = new Path2D();
    blade.moveTo(0, 4);
    blade.quadraticCurveTo(...at(-half * 0.86, 52), ...at(-half, rim(-half)));
    for (let i = 1; i <= 90; i++) {
      const a = -half + (i / 90) * 2 * half;
      blade.lineTo(...at(a, rim(a)));
    }
    blade.quadraticCurveTo(...at(half * 0.86, 52), 0, 4);
    blade.closePath();

    // The stalk, long and a little curved.
    const bend = (random() - 0.5) * 60;
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgb(200,90,30)";
    for (const [width, to] of [[5.5, 0.4], [3.6, 1]]) {
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(bend * 0.1, 40 * to, bend * to, 76 * to);
      ctx.stroke();
    }

    ctx.save();
    ctx.clip(blade);
    const tone = ctx.createRadialGradient(0, 0, 8, 0, 0, 142);
    tone.addColorStop(0, "rgb(168,120,0)");
    tone.addColorStop(0.4, "rgb(196,46,0)");
    tone.addColorStop(0.85, "rgb(214,8,0)");
    tone.addColorStop(1, "rgb(205,0,40)");
    ctx.fillStyle = tone;
    ctx.fillRect(-CELL, -CELL, CELL * 2, CELL * 2);
    // The blade is pleated, not flat: broad soft folds fanning out.
    for (let i = 0; i < 9; i++) {
      const a = (random() * 2 - 1) * half;
      const wide = 0.05 + random() * 0.13;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(...at(a - wide, 170));
      ctx.lineTo(...at(a + wide, 170));
      ctx.fillStyle = i % 2 ? "rgba(255,20,0,.13)" : "rgba(92,20,10,.13)";
      ctx.fill();
    }
    // Veins fork as they go out, and never meet again.
    const vein = (a: number, from: number, spread: number, deep: number) => {
      const to = deep ? from + 26 + random() * 34 : 160;
      ctx.beginPath();
      ctx.moveTo(...at(a, from));
      ctx.lineTo(...at(a + spread * 0.4, to));
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = random() < 0.5 ? "rgba(120,30,0,.34)" : "rgba(255,30,0,.42)";
      ctx.stroke();
      if (deep) for (const side of [-1, 1]) vein(a + spread * 0.4, to, side * 0.035 + spread * 0.2, deep - 1);
    };
    for (let i = 0; i < 26; i++) vein((i / 12.5 - 1) * half, 6, 0, 2);
    // Withered along the rim, more on some than on others.
    const old = [0.25, 0.1, 0.55, 0.15, 0.35, 0.9, 0.1, 0.45][kind];
    for (let i = 0; i < 70 * old; i++) {
      const a = (random() * 2 - 1) * half;
      const r = rim(a) - random() ** 2 * 26;
      ctx.beginPath();
      ctx.arc(...at(a, r), 2 + random() * 8, 0, TAU);
      ctx.fillStyle = "rgba(120,0,190,.2)";
      ctx.fill();
    }
    for (let i = 0; i < 5 * old; i++) {
      ctx.beginPath();
      ctx.arc(...at((random() * 2 - 1) * half, 40 + random() * 80), 1 + random() * 3, 0, TAU);
      ctx.fillStyle = "rgba(90,0,220,.5)";
      ctx.fill();
    }
    ctx.restore();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "rgba(255,10,0,.4)";
    ctx.stroke(blade);
    ctx.restore();
  }
  return ctx.canvas;
}

const SKIN_W = 1024;
const SKIN_H = 192;

type Breed = { back: string; flank: string; head: string; net: number; fin: number[]; size: number };
// Each is a real variety. Ochiba is named after autumn leaves fallen on water.
const BREEDS: Breed[] = [
  { back: "#8b979e", flank: "#b9c1c2", head: "#b7bfbf", net: 0.5, fin: [0.72, 0.72, 0.68], size: 1 }, // ochiba
  { back: "#f4ecd8", flank: "#e0d6c0", head: "#fbf4e2", net: 0.12, fin: [0.96, 0.93, 0.85], size: 1.2 }, // platinum
  { back: "#f1e9d8", flank: "#ddd5c4", head: "#f7f0e0", net: 0.13, fin: [0.86, 0.85, 0.82], size: 0.94 }, // shiro utsuri
  { back: "#e7b750", flank: "#cf9334", head: "#f3cd74", net: 0.32, fin: [0.96, 0.8, 0.48], size: 0.78 }, // yamabuki
  { back: "#5f7485", flank: "#bd6a42", head: "#c5d0d2", net: 0.75, fin: [0.86, 0.6, 0.44], size: 0.88 }, // asagi
  { back: "#2a2f36", flank: "#454a50", head: "#343a41", net: 0.3, fin: [0.74, 0.76, 0.78], size: 0.7 }, // hajiro
];

// The koi's backs, unrolled: nose at the left, tail root at the right, one below the other.
function paintSkins() {
  const ctx = paper(SKIN_W, SKIN_H * BREEDS.length);
  BREEDS.forEach((breed, id) => {
    const random = seeded(id * 31 + 5);
    ctx.save();
    ctx.translate(0, id * SKIN_H);
    ctx.beginPath();
    ctx.rect(0, 0, SKIN_W, SKIN_H);
    ctx.clip();
    const across = ctx.createLinearGradient(0, 0, 0, SKIN_H);
    across.addColorStop(0, breed.flank);
    across.addColorStop(0.28, breed.back);
    across.addColorStop(0.72, breed.back);
    across.addColorStop(1, breed.flank);
    ctx.fillStyle = across;
    ctx.fillRect(0, 0, SKIN_W, SKIN_H);

    // A marking with an uneven edge. Drawn three times, so the edge is soft like pigment under scales.
    const patch = (x: number, y: number, rx: number, ry: number, colour: string) => {
      const turn = [random() * TAU, random() * TAU, random() * TAU];
      ctx.fillStyle = colour;
      for (const grow of [1.05, 1, 0.94]) {
        ctx.globalAlpha = grow === 0.94 ? 0.9 : 0.4;
        ctx.beginPath();
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * TAU;
          const r = grow * (1 + 0.17 * sin(a * 2 + turn[0]) + 0.12 * sin(a * 3 + turn[1]) + 0.06 * sin(a * 7 + turn[2]));
          ctx.lineTo(x + cos(a) * rx * r, SKIN_H / 2 + y + sin(a) * ry * r);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    if (id === 0) {
      for (const [x, y, rx, ry] of [[250, -22, 78, 62], [430, 30, 96, 52], [600, -34, 72, 48], [745, 14, 58, 60], [905, -8, 44, 46]]) {
        patch(x, y, rx, ry, "#8a4f22");
        patch(x + 6, y - 4, rx * 0.66, ry * 0.6, "#b06c2c");
      }
      patch(108, 6, 34, 26, "#94592a");
    }
    if (id === 2) {
      for (const [x, y, rx, ry] of [[120, 46, 62, 42], [330, -44, 92, 66], [500, 52, 74, 58], [690, -26, 72, 74], [880, 34, 56, 58]]) patch(x, y, rx, ry, "#1b1d22");
    }
    if (id === 5) patch(20, 0, 46, 60, "#dcd8cc");

    // Overlapping scales from behind the head to the tail, each with a dark root and a light rim.
    ctx.lineWidth = 2;
    for (let x = 246; x < SKIN_W; x += 17) {
      const row = round((x - 246) / 17);
      for (let y = -8; y < SKIN_H + 16; y += 19) {
        const cy = y + (row % 2) * 9.5;
        const fade = smooth(246, 320, x) * breed.net;
        ctx.beginPath();
        ctx.arc(x, cy, 11, -1.25, 1.25);
        ctx.strokeStyle = `rgba(12,20,30,${0.62 * fade})`;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x - 3, cy, 10, -1, 1);
        ctx.strokeStyle = `rgba(255,250,235,${0.4 * fade + 0.03})`;
        ctx.stroke();
      }
    }
    // The head is bare skin: paler, smooth, and closed off by the gill covers.
    const face = ctx.createLinearGradient(0, 0, 270, 0);
    face.addColorStop(0, breed.head);
    face.addColorStop(0.7, breed.head);
    face.addColorStop(1, `${breed.head}00`);
    ctx.globalAlpha = id === 0 || id === 2 || id === 5 ? 0.3 : 0.85;
    ctx.fillStyle = face;
    ctx.fillRect(0, 0, 270, SKIN_H);
    ctx.globalAlpha = 1;
    for (const side of [-1, 1]) {
      const y = (v: number) => SKIN_H / 2 + v * side;
      ctx.beginPath();
      ctx.moveTo(196, y(96));
      ctx.quadraticCurveTo(262, y(74), 226, y(30));
      ctx.lineWidth = 7;
      ctx.strokeStyle = "rgba(20,16,20,.2)";
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "rgba(20,16,20,.32)";
      ctx.stroke();
      // Nostril.
      ctx.beginPath();
      ctx.ellipse(52, y(30), 6, 3.5, 0.5 * side, 0, TAU);
      ctx.fillStyle = "rgba(25,18,20,.5)";
      ctx.fill();
      // The eye sits low on the side of the head.
      ctx.beginPath();
      ctx.ellipse(104, y(76), 17, 13, 0, 0, TAU);
      ctx.fillStyle = "rgba(216,170,84,.9)";
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(104, y(78), 11.5, 10, 0, 0, TAU);
      ctx.fillStyle = "#0b0b0e";
      ctx.fill();
    }
    ctx.restore();
  });
  return ctx.canvas;
}

// Old leaves and silt on the floor of the pond.
function paintFloor(width: number, height: number, k: number, leafSheet: HTMLCanvasElement, drift: (x: number, y: number) => number) {
  const scale = 0.5;
  const ctx = paper(max(2, round(width * scale)), max(2, round(height * scale)));
  const random = seeded(77);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#4b4a3c";
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 160; i++) {
    const x = random() * width;
    const y = random() * height;
    const r = (60 + random() * 190) * k;
    const soft = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = random() < 0.5 ? "20,24,24" : "132,120,84";
    soft.addColorStop(0, `rgba(${tone},.2)`);
    soft.addColorStop(1, `rgba(${tone},0)`);
    ctx.fillStyle = soft;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Leaves of other years, turned to brown lace. Thickest where new ones gather, too.
  const sheets = ["#8f7436", "#6d5328", "#a78b4b", "#3a3020"].map((colour) => {
    const sheet = paper(leafSheet.width, leafSheet.height);
    sheet.drawImage(leafSheet, 0, 0);
    sheet.globalCompositeOperation = "source-atop";
    sheet.globalAlpha = 0.86;
    sheet.fillStyle = colour;
    sheet.fillRect(0, 0, leafSheet.width, leafSheet.height);
    return sheet.canvas;
  });
  const step = 40 * k;
  for (let y = 0; y < height + step; y += step)
    for (let x = 0; x < width + step; x += step) {
      const px = x + (random() - 0.5) * step * 2;
      const py = y + (random() - 0.5) * step * 2;
      if (random() > 0.16 + 0.75 * shallows(drift(px, py))) continue;
      const s = (30 + random() * 38) * k;
      const kind = floor(random() * KINDS);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(random() * TAU);
      ctx.globalAlpha = 0.35 + random() * 0.5;
      ctx.drawImage(sheets[floor(random() * 4)], (kind % 4) * CELL, floor(kind / 4) * CELL, CELL, CELL, -s / 2, -s / 2, s, s);
      ctx.restore();
    }
  return ctx.canvas;
}

// What the water mirrors: the tree overhead, nearly bare, against the evening sky.
function paintCanopy() {
  const size = 1024;
  const ctx = paper(size, size);
  const random = seeded(19);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, size, size);
  ctx.lineCap = "round";
  ctx.strokeStyle = ctx.fillStyle = "#000";
  const branch = (x: number, y: number, a: number, width: number, long: number) => {
    const steps = 9;
    for (let i = 0; i < steps; i++) {
      const nx = x + (cos(a) * long) / steps;
      const ny = y + (sin(a) * long) / steps;
      ctx.lineWidth = width * (1 - (i / steps) * 0.45);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      // Ginkgo twigs are short spurs, some still holding a tuft of leaves.
      if (width < 15 && random() < 0.7) {
        const b = a + (random() < 0.5 ? 1 : -1) * (0.9 + random() * 0.5);
        const reach = 8 + random() * 16;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.lineTo(nx + cos(b) * reach, ny + sin(b) * reach);
        ctx.stroke();
        if (random() < 0.35) {
          ctx.beginPath();
          ctx.ellipse(nx + cos(b) * (reach + 7), ny + sin(b) * (reach + 7), 10, 6, b, 0, TAU);
          ctx.fill();
        }
      }
      if (width > 3.5 && i > 1 && random() < 0.42) branch(nx, ny, a + (random() < 0.5 ? 1 : -1) * (0.45 + random() * 0.5), width * 0.55, long * (0.45 + random() * 0.25));
      x = nx;
      y = ny;
      a += (random() - 0.5) * 0.24;
    }
  };
  branch(-40, 40, 0.22, 30, 980);
  branch(420, -40, 1.1, 19, 520);
  branch(1064, 300, 2.75, 22, 700);
  branch(1064, 940, 3.6, 24, 620);
  return ctx.canvas;
}

/* ----------------------------------- Leaves ---------------------------------- */

// Where the wind has gathered the leaves: a crescent that runs down one side and thins out
// along the front. Points are x, y and half width; x and y in the scene, the width in its scale.
const SWEEP = {
  wide: [[0.6, -0.08, 0.09], [0.81, 0.03, 0.15], [0.965, 0.25, 0.17], [0.985, 0.55, 0.17], [0.88, 0.83, 0.17], [0.66, 0.985, 0.12], [0.4, 1.05, 0.08], [0.16, 1.06, 0.04]],
  tall: [[1.12, 0.4, 0.06], [1.04, 0.56, 0.13], [0.93, 0.72, 0.16], [0.7, 0.86, 0.17], [0.38, 0.95, 0.15], [0.02, 1.0, 0.12]],
};
const CORNER = { wide: [-0.02, 1.02, 0.12], tall: [1, -0.02, 0.13] };

// How far a point is from the middle of the drift: 1 is about where the leaves end.
function driftOver(W: number, H: number) {
  const shape = W > H ? "wide" : "tall";
  const unit = sqrt(W * H);
  const path = SWEEP[shape];
  const [cx, cy, cr] = CORNER[shape];
  return (x: number, y: number) => {
    let near = hypot(x - cx * W, y - cy * H) / (cr * unit);
    for (let i = 1; i < path.length; i++) {
      const [ax, ay, aw] = path[i - 1];
      const [bx, by, bw] = path[i];
      const dx = (bx - ax) * W;
      const dy = (by - ay) * H;
      const u = clamp(((x - ax * W) * dx + (y - ay * H) * dy) / (dx * dx + dy * dy), 0, 1);
      near = min(near, hypot(x - ax * W - dx * u, y - ay * H - dy * u) / ((aw + (bw - aw) * u) * unit));
    }
    // Bays and spits along the edge, so that it is not an even band.
    const s = 6.5 / unit;
    const ragged = sin(x * s * 1.9 + 2 * sin(y * s * 1.3)) * 0.13 + sin(y * s * 3.1 - x * s * 2.3 + 1) * 0.1 + sin(x * s * 6.7 + y * s * 5.1) * 0.07;
    return near + ragged;
  };
}

// How thickly leaves lie there, and how much shallower the water is, from 0 to 1.
const density = (near: number) => 1 - smooth(0.42, 1.32, near);
const shallows = (near: number) => 1 - smooth(0.3, 2.3, near);

type Leaf = {
  // Where it belongs, how far it has been pushed from there, and how fast it moves.
  hx: number; hy: number; x: number; y: number; vx: number; vy: number;
  angle: number; turn: number; spin: number;
  size: number; kind: number; tone: number;
  // Leaves that come down from the tree: seconds since it let go, or less than 0 while it waits.
  fall?: number;
};
const LEAF_FLOATS = 9;
const FALLERS = 5;
const FALL_SECONDS = 4.2;
const FLOAT_SECONDS = 40;

function gather(W: number, H: number, k: number, amount: number, drift: (x: number, y: number) => number) {
  const random = seeded(2024);
  const all: Leaf[] = [];
  const add = (x: number, y: number, size: number) =>
    all.push({ hx: x, hy: y, x, y, vx: 0, vy: 0, angle: random() * TAU, turn: 0, spin: 0, size, kind: floor(random() * KINDS), tone: random() });
  const step = 17 * k;
  for (let y = -step; y < H + step; y += step)
    for (let x = -step; x < W + step; x += step) {
      const px = x + (random() - 0.5) * step * 1.8;
      const py = y + (random() - 0.5) * step * 1.8;
      const near = drift(px, py);
      const thick = density(near);
      const roll = random();
      // Packed in the middle of the drift, a scatter at its edge, and a few strays not far off.
      if (roll < (0.03 * smooth(0, 0.15, thick) + 0.86 * thick ** 2.7) * amount || (roll > 0.9 && random() < 0.2 * exp(-1.1 * near) * amount)) add(px, py, (30 + 42 * random() ** 1.5) * k);
    }
  // Shuffled, so that no leaf lies on top just because it is lower on the page.
  for (let i = all.length - 1; i > 0; i--) {
    const j = floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  if (amount > 0)
    for (let i = 0; i < FALLERS; i++) {
      add(0, 0, (46 + 14 * random()) * k);
      all[all.length - 1].fall = -2 - i * 8.5;
    }
  return all;
}

/* ------------------------------------ Koi ------------------------------------ */

const BODY = 24; // joints from nose to tail root
const VEIL = 17; // and on through the tail fin
const JOINTS = BODY + VEIL;
const LENGTH = 178; // of the body
const STEP = LENGTH / (BODY - 1);
// Half the body's width along it: blunt nose, widest behind the gills, narrow before the tail.
const GIRTH = [0, 12, 16.4, 18.6, 19.6, 19.8, 19, 17.2, 14.6, 11.6, 8.6, 6.2, 5];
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
  const places = [[0.6, 0.36, -2.5], [0.4, 0.72, 0.25], [0.7, 0.66, -1.1], [0.27, 0.27, 2.6], [0.14, 0.62, 1.2], [0.42, 0.16, 2.9]];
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

function swim(shoal: Koi[], dt: number, t: number, W: number, H: number, k: number, lure: { x: number; y: number; rest: number }) {
  // Only the nearest koi comes to look at a hand held still over the water, and it soon loses interest.
  let curious = -1;
  if (lure.rest > 0.7 && lure.rest < 8) {
    let nearest = 420 * k;
    shoal.forEach((koi, id) => {
      const d = hypot(koi.x[0] - lure.x, koi.y[0] - lure.y);
      if (d < nearest && koi.fright < 0.05) [nearest, curious] = [d, id];
    });
  }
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
    want += 0.22 * toward(-(y - H * 0.5) * (W / H), (x - W * 0.5) * (H / W));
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
    let slow = 1;
    if (id === curious) {
      const d = hypot(lure.x - x, lure.y - y);
      // Once it is there it drifts on past, rather than turning on the spot.
      want = want * 0.4 + 1.2 * smooth(20 * k, 90 * k, d) * toward(lure.x - x, lure.y - y);
      slow = clamp(d / (130 * k), 0.25, 1);
    }
    koi.fright = max(0, koi.fright - dt / FRIGHT_SECONDS);
    // First the body snaps into a C, then the tail throws it forward.
    const snap = smooth(0.86, 1, koi.fright);
    const dash = smooth(0.2, 0.95, koi.fright);
    const middle = W * (W > H ? 0.49 : 0.5);
    // Near the edge, turning back outweighs the rest, or a crowd could push one out.
    const out = hypot((x - middle) / (W * 0.4), (y - H * 0.48) / (H * 0.41));
    const bank = clamp((out - 0.72) * 2.6, 0, 1);
    want = clamp(want, -1, 1) * (1 - bank) + 1.5 * bank * toward(middle - x, H * 0.48 - y);
    koi.turning += (want * (0.62 + 1.6 * dash * bank) - koi.turning) * min(1, dt * 2.6);
    // However much it wants to, it cannot turn tighter than its own body allows.
    const tightest = koi.pace / (LENGTH * 0.52 * size);
    koi.turning = clamp(koi.turning, -tightest, tightest);
    koi.heading += (koi.turning + 8.5 * snap * koi.veer) * dt;

    // Beat, beat, glide.
    koi.cycle += dt * (0.8 + 0.12 * (id % 3));
    const beating = smooth(0, 0.6, koi.cycle % 5.2) * (1 - smooth(2, 3.1, koi.cycle % 5.2));
    const effort = max((0.2 + 0.8 * beating) * (0.5 + 0.5 * slow), 0.45 * min(1, abs(koi.turning)), 1.7 * dash);
    koi.effort += (effort - koi.effort) * min(1, dt * (dash > 0.1 ? 9 : 2.4));
    const cruise = (16 + 66 * koi.effort * slow + 320 * dash * (1 - snap)) * (0.55 + 0.45 * (size / k)) * k;
    koi.pace += (cruise - koi.pace) * min(1, dt * (dash > 0.1 ? 7 : 1.3));
    koi.phase += dt * (1.5 + 3.4 * min(koi.effort, 1) + 13 * dash);
    const level = id === curious ? 0.02 : 0.32 + 0.26 * sin(t * 0.11 + id * 2.4) + 0.4 * dash;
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

// Per corner: x, y, then along and across the part (0 to 1, -1 to 1), the way across it on the page, which part, which koi's skin, depth.
const KOI_FLOATS = 9;
const FIN_STEPS = 7;
const MAX_KOI = 16;
const CORNERS_PER_KOI = (BODY - 1 + VEIL + 5 * FIN_STEPS) * 6;
const [IS_BODY, IS_VEIL, IS_FIN, IS_RIDGE] = [0, 1, 2, 3];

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
  strip(BODY - 1, JOINTS - 1, IS_VEIL, (u, side) => 4.6 + 34 * u ** 0.72 * (0.68 + 0.32 * fold * side));
  for (const side of [-1, 1]) fin(13, side, 38, 13, 0.6);
  for (const side of [-1, 1]) fin(6, side, 66, 27, 0.95);
  strip(0, BODY - 1, IS_BODY, (u) => girth(u));
  // The fin on the back is the height of FIN_STEPS joints.
  strip(9, 9 + FIN_STEPS, IS_RIDGE, (u) => 1.4 + 3 * (1 - u), 2.4 * sin(phase - 2.2));
  return n;
}

/* ---------------------------------- Shaders ---------------------------------- */

// Every texture has the top of the scene at 0, like a canvas. Only the last pass turns the picture over.
const FULL = `#version 300 es
out vec2 uv;
void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(uv * 2. - 1., 0., 1.); }`;

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}`;

const MAX_DROPS = 16;

// The surface itself: a sheet of water on a coarse grid. Red is its height, green how fast that changes.
const WAVES = `#version 300 es
precision highp float;
uniform sampler2D uWaves;
uniform vec2 uSize, uGrid;
uniform vec4 uDrops[${MAX_DROPS}]; // x, y, radius, strength
uniform int uCount;
in vec2 uv;
out vec4 next;
void main() {
  vec2 e = 1. / uGrid;
  vec2 here = texture(uWaves, uv).rg;
  float around = (texture(uWaves, uv + vec2(e.x, 0)).r + texture(uWaves, uv - vec2(e.x, 0)).r + texture(uWaves, uv + vec2(0, e.y)).r + texture(uWaves, uv - vec2(0, e.y)).r) * .2
    + (texture(uWaves, uv + e).r + texture(uWaves, uv - e).r + texture(uWaves, uv + vec2(e.x, -e.y)).r + texture(uWaves, uv + vec2(-e.x, e.y)).r) * .05;
  float v = (here.g + (around - here.r) * .62) * .987;
  float h = (here.r + v) * .9985;
  for (int i = 0; i < uCount; i++) {
    vec2 d = (uv * uSize - uDrops[i].xy) / uDrops[i].z;
    float r = dot(d, d);
    h += uDrops[i].w * (1. - r) * exp(-r); // pushed down in the middle, up around it: no water is lost
  }
  // Calms towards the edge, so waves leave the scene and do not come back.
  vec2 edge = smoothstep(vec2(0), e * 9., uv) * smoothstep(vec2(0), e * 9., 1. - uv);
  next = vec4(clamp(vec2(h, v) * mix(.9, 1., edge.x * edge.y), -4., 4.), 0, 1);
}`;

const KOI_VERTEX = `#version 300 es
layout(location = 0) in vec2 at;
layout(location = 1) in vec4 part; // along, across, and the way across on the page
layout(location = 2) in vec3 which; // part, skin, depth
uniform vec2 uSize;
out vec2 vPart;
out vec2 vSide;
flat out int vKind, vSkin;
out float vDepth;
void main() {
  vPart = part.xy; vSide = part.zw; vKind = int(which.x + .5); vSkin = int(which.y + .5); vDepth = which.z;
  gl_Position = vec4(at / uSize * 2. - 1., 0., 1.);
}`;

const KOI_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uSkins;
uniform vec3 uFins[${BREEDS.length}];
uniform vec3 uWater, uSky;
in vec2 vPart;
in vec2 vSide;
flat in int vKind, vSkin;
in float vDepth;
out vec4 colour;
${NOISE}
void main() {
  float u = vPart.x, v = vPart.y, alpha;
  vec3 seen, fin = uFins[vSkin];
  if (vKind == ${IS_BODY}) {
    seen = texture(uSkins, vec2(clamp(u, .002, .998), (float(vSkin) + clamp(v * .5 + .5, .02, .98)) / ${BREEDS.length}.)).rgb;
    // The snout: blunt, with the lips pushed out a little.
    float snout = pow(max(0., 1. - pow(1. - clamp(u / .083, 0., 1.), 2.3)), .52);
    v /= max(snout, .02);
    // Round in cross-section, lit from the upper left.
    vec3 n = normalize(vec3(vSide * v, sqrt(max(0., 1.02 - v * v)) + .04));
    float lit = dot(n, normalize(vec3(-.45, -.62, .85)));
    seen *= .2 + .98 * smoothstep(-.3, .98, lit);
    float gloss = pow(max(0., dot(n, normalize(vec3(-.26, -.36, 1.)))), 26.);
    seen += uSky * gloss * .3;
    alpha = smoothstep(1., 1. - max(fwidth(v) * 1.6, .02), abs(v));
  } else if (vKind == ${IS_VEIL}) {
    // Forked, with long soft lobes. Rays run the length of it and fray at the end.
    float ray = v * 9. + .35 * sin(u * 5. + v * 3.);
    float torn = noise(vec2(v * 15., 3.)) * .09;
    float end = .6 + .4 * pow(abs(v), 1.25) - torn;
    float rays = mix(.6, noise(vec2(ray * 2.2, u * 1.6)), smoothstep(1.4, .4, fwidth(ray * 2.2)));
    alpha = (1. - smoothstep(end - .16, end, u)) * smoothstep(1., .8, abs(v));
    alpha *= mix(.95, .42, smoothstep(0., .95, u)) * mix(.72, 1., rays);
    seen = fin * mix(.66, 1.08, rays);
  } else if (vKind == ${IS_FIN}) {
    // A paddle that opens into a fan.
    float ray = v * 14., rays = mix(.6, noise(vec2(ray, u * 1.4 + 5.)), smoothstep(1.4, .4, fwidth(ray)));
    float end = .98 - .42 * v * v - .06 * noise(vec2(v * 9., 7.));
    alpha = (1. - smoothstep(end - .12, end, u)) * smoothstep(1., .8, abs(v));
    alpha *= mix(.95, .46, smoothstep(.1, 1., u)) * mix(.7, 1., rays);
    seen = fin * mix(.64, 1.08, rays);
  } else {
    alpha = smoothstep(1., .35, abs(v)) * .55 * smoothstep(0., .08, u) * smoothstep(1., .5, u);
    seen = fin * (v * vSide.y > 0. ? .62 : .98);
  }
  // The water above it takes the light away, and its own colour in return.
  float sunk = .05 + .62 * vDepth;
  seen = mix(seen * (1. - .34 * vDepth), uWater * 1.5, sunk);
  alpha *= vKind == ${IS_BODY} ? 1. : 1. - .3 * vDepth;
  colour = vec4(seen, 1.) * alpha;
}`;

const LEAF_VERTEX = `#version 300 es
layout(location = 0) in vec4 place; // x, y, size, angle
layout(location = 1) in vec4 look; // kind, tone, lift, sunk
layout(location = 2) in float flip;
uniform vec2 uSize, uGrid;
uniform sampler2D uWaves;
out vec2 vAt;
out vec2 vShade; // which way its shadow falls, on the leaf
flat out float vKind;
out float vLight;
flat out vec3 vLook;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., middle = place.xy / uSize, e = 1.5 / uGrid;
  float c = cos(place.w), s = sin(place.w);
  mat2 turn = mat2(c, s, -s, c);
  // It rocks with the water: it leans, and slides a little down the slope.
  vec2 slope = vec2(textureLod(uWaves, middle + vec2(e.x, 0), 0.).r - textureLod(uWaves, middle - vec2(e.x, 0), 0.).r,
                    textureLod(uWaves, middle + vec2(0, e.y), 0.).r - textureLod(uWaves, middle - vec2(0, e.y), 0.).r) * (1. - min(look.z * 4., 1.));
  // Room for the shadow, which falls further away the higher the leaf is.
  float room = 1. + min(look.z * 2., .7);
  vec2 reach = corner * room * place.z * (1. + look.z * .5);
  reach.x *= flip;
  vec2 at = turn * reach;
  float lean = dot(normalize(at + 1e-4), slope);
  vLight = 1. - lean * 1.5 - dot(slope, vec2(-.6, -.8)) * 1.2;
  at += clamp(slope, -.5, .5) * -place.z * .22;
  vAt = corner * room;
  vShade = transpose(turn) * vec2(.045, .075) * (1. + min(look.z, .6) * 9.);
  vShade.x /= flip;
  vKind = look.x; vLook = look.yzw;
  gl_Position = vec4((place.xy + at) / uSize * 2. - 1., 0., 1.);
}`;

const LEAF_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uSheet;
uniform vec3 uLeaf, uWater;
in vec2 vAt;
in vec2 vShade;
flat in float vKind;
in float vLight;
flat in vec3 vLook; // tone, lift, sunk
out vec4 colour;
// The leaves do not fill their cells, so only a step out of the cell has to be caught.
vec4 leaf(vec2 at, float blur) {
  vec2 inside = step(abs(at), vec2(.98));
  return textureLod(uSheet, (vec2(mod(vKind, 4.), floor(vKind / 4.)) + at * .5 + .5) * vec2(.25, .5), blur) * inside.x * inside.y;
}
void main() {
  vec2 cell = vAt * vec2(.5) * 256.;
  float level = max(0., log2(max(length(dFdx(cell)), length(dFdy(cell)))) - .35);
  vec4 s = leaf(vAt, level);
  vec3 p = s.a > .003 ? s.rgb / s.a : vec3(0);
  float tone = vLook.x;
  // Most are gold, some lemon, some still lime at the heart, some gone to bronze.
  vec3 gold = mix(uLeaf, uLeaf * vec3(.93, .8, .55), smoothstep(.55, .95, tone));
  gold = mix(gold, mix(uLeaf, vec3(1., .95, .62), .34), smoothstep(.34, .0, tone));
  gold = mix(gold, uLeaf * vec3(.58, .82, .9), p.g * 1.15 * (.35 + .9 * fract(tone * 7.)));
  gold = mix(gold, uLeaf * vec3(.52, .4, .42), clamp(p.b * 1.25 + .7 * smoothstep(.9, .97, fract(tone * 13.)), 0., .92));
  vec3 lit = gold * (.1 + 1.12 * p.r) * (.72 + .36 * fract(tone * 5.)) * clamp(vLight, .55, 1.45);
  float sunk = vLook.z;
  lit = mix(lit, uWater, sunk * .85);
  float over = s.a * (1. - smoothstep(.6, 1., sunk));
  float shade = leaf(vAt - vShade, 3.2 + min(vLook.y, .6)).a * mix(.5, .0, min(vLook.y * 1.7, 1.)) * (1. - sunk);
  colour = vec4(lit * over + uWater * .22 * shade * (1. - over), over + shade * (1. - over));
}`;

const POND = `#version 300 es
precision highp float;
uniform sampler2D uWaves, uKoi, uTop, uFloor, uCanopy, uDepths;
uniform vec2 uSize, uGrid;
uniform vec3 uWater, uSky;
uniform float uTime, uScale, uRipple, uBlur;
in vec2 uv;
out vec4 colour;
${NOISE}
float height(vec2 at) { return texture(uWaves, at).r; }
// Air on the water: long low swells everywhere, a finer shiver only where a breath of wind touches.
float air(vec2 p) {
  vec2 q = p * .0065;
  float swell = noise(q * vec2(1., 1.7) + vec2(uTime * .09, uTime * .05)) + .5 * noise(q * vec2(2.3, 3.6) - vec2(uTime * .13, -uTime * .07));
  float breath = smoothstep(.52, .86, noise(p * .0021 + vec2(-uTime * .035, uTime * .012)));
  return swell * 1.5 + breath * .13 * noise(p * vec2(.035, .075) + vec2(uTime * .7, uTime * .4));
}
void main() {
  vec2 at = vec2(uv.x, 1. - uv.y), p = at * uSize / uScale, e = 1. / uGrid;
  float l = height(at - vec2(e.x, 0)), r = height(at + vec2(e.x, 0)), u = height(at - vec2(0, e.y)), d = height(at + vec2(0, e.y)), here = height(at);
  vec2 wave = vec2(r - l, d - u) * uRipple * 1.7;
  float bend = (l + r + u + d - 4. * here) * uRipple;
  float a0 = air(p);
  vec2 wind = vec2(air(p + vec2(3, 0)) - a0, air(p + vec2(0, 3)) - a0);
  vec2 slope = wave + wind * .9;

  // Shallow under the leaves, deep in the open.
  float drift = texture(uDepths, at).r;
  float depth = clamp(1.08 - .92 * drift - .3 * smoothstep(.4, .85, noise(p * .0032 + 4.)), .16, 1.);

  vec2 px = uScale / uSize;
  vec2 through = at + slope * depth * 62. * px;
  vec3 ground = textureLod(uFloor, through, .4 + depth * 2.1).rgb;
  // Light bent by the waves gathers on the floor under their crests.
  float focus = clamp(1. - bend * 3.4, .5, 2.4);
  float shade = textureLod(uTop, through - vec2(10, 24) * depth * px, uBlur + 3.).a;
  float under = textureLod(uKoi, through - vec2(13, 40) * depth * px, uBlur + 2.6).a;
  ground *= focus * (1. - .5 * shade) * (1. - .6 * under);
  vec3 seen = mix(ground * mix(vec3(1), uWater * 2.4 + .3, .55), uWater, 1. - exp(-depth * 1.75));
  seen *= .82 + .3 * noise(p * .0024 + 9.);

  vec4 koi = texture(uKoi, at + slope * 26. * px);
  float dim = 1. - .5 * textureLod(uTop, at - vec2(5, 12) * px, uBlur + 2.).a;
  seen = seen * (1. - koi.a) + koi.rgb * dim * mix(1., focus, .3);

  // The evening sky, and the bare tree standing in it. Brightest at the far side, gone by the near one.
  vec2 mirror = vec2(at.x * uSize.x, at.y * uSize.y) / max(uSize.x, uSize.y);
  float tree = textureLod(uCanopy, mirror * .92 + slope * .3 + vec2(.02, .03), 1. + 5. * length(slope)).r;
  float far = smoothstep(1.05, -.1, at.y + .28 * (1. - at.x) - slope.y * 1.7);
  float mirrored = (.035 + .46 * far * far) * (.1 + .9 * tree) + clamp(dot(slope, vec2(-.55, -.85)), 0., 1.) * .55;
  seen = mix(seen, mix(uSky, vec3(1, .86, .8), .34 * far * far), clamp(mirrored, 0., .8));
  // A crest catches the light on one side only.
  seen += uSky * pow(clamp(dot(slope, vec2(-.5, -.86)) * 2.6, 0., 1.), 3.) * .5;

  vec4 top = texture(uTop, at);
  // The water climbs a little up the edge of whatever floats on it, and shines there.
  float skin = clamp(textureLod(uTop, at + vec2(1, 1.6) * px, uBlur + .6).a - top.a, 0., 1.) * (1. - top.a);
  seen += uSky * skin * .07;
  // Light comes down through the branches in broad patches.
  float patch_ = textureLod(uCanopy, mirror * .55 + vec2(.42, .12), 5.6).r;
  float bright = smoothstep(.45, .98, patch_) * mix(1., .55, smoothstep(.4, 1.05, at.y));
  top.rgb *= mix(vec3(.66, .5, .46), vec3(1.14, 1.12, 1.1), bright);
  seen = seen * (1. - top.a) + top.rgb;
  colour = vec4(seen + (hash(gl_FragCoord.xy + 3.) - .5) * .016, 1.);
}`;

/* ----------------------------------- Scene ----------------------------------- */

const FALLBACK_LURE = { x: 0, y: 0, rest: 0 };
const RINGS = 8;
const RING_SECONDS = 4;

function mountPond(root: HTMLDivElement, scene: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .9s";
  scene.append(canvas);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const sheet = paintLeaves();
  let gpu: ReturnType<typeof makeGpu> = null;
  let set: Settings | undefined;
  let W = 0, H = 0;
  // Everything is sized for a 1440 by 900 scene; the koi shrink less than the rest, to stay easy to see on a phone.
  let k = 1, koiScale = 1;
  let drift = driftOver(1, 1);
  let leaves: Leaf[] = [];
  const shoal: Koi[] = [];
  let leafData = new Float32Array(0);
  const koiData = new Float32Array(MAX_KOI * CORNERS_PER_KOI * KOI_FLOATS);
  const drops = new Float32Array(MAX_DROPS * 4);
  let dropCount = 0;
  // Rings that push the leaves: x, y, when, strength.
  const rings = Array.from({ length: RINGS }, () => [0, 0, -99, 0]);
  let ringAt = 0;
  const hand = { ...FALLBACK_LURE, seen: false };
  let clock = 0, owed = 0, last = 0, raf = 0, visible = false;

  const drop = (x: number, y: number, radius: number, strength: number) => {
    if (dropCount === MAX_DROPS) return;
    drops.set([x, y, radius, strength], dropCount++ * 4);
  };
  function splash(x: number, y: number, strength: number) {
    drop(x, y, 21 * k, -1.5 * strength);
    const ring = rings[ringAt++ % RINGS];
    ring[0] = x; ring[1] = y; ring[2] = clock; ring[3] = strength;
  }

  function float(dt: number) {
    const reach = 95 * k;
    for (const leaf of leaves) {
      if (leaf.fall !== undefined && !falling(leaf, dt)) continue;
      // A slow stir through the whole drift, so it is never quite still.
      const tx = leaf.hx + sin(clock * 0.13 + leaf.hy * 0.006 / k) * 7 * k;
      const ty = leaf.hy + cos(clock * 0.11 + leaf.hx * 0.005 / k) * 5 * k;
      let ax = (tx - leaf.x) * 0.55;
      let ay = (ty - leaf.y) * 0.55;
      let twist = -leaf.turn * 0.4;
      for (const ring of rings) {
        const age = clock - ring[2];
        if (age > RING_SECONDS) continue;
        const dx = leaf.x - ring[0];
        const dy = leaf.y - ring[1];
        const r = hypot(dx, dy) + 1;
        const behind = r - age * WAVE_SPEED * k;
        if (abs(behind) > 40 * k) continue;
        const push = (ring[3] * (1 - age / RING_SECONDS) * (1 - abs(behind) / (40 * k)) * 170 * k) / (1 + r / (150 * k));
        ax += (dx / r) * push;
        ay += (dy / r) * push;
        twist += (leaf.tone - 0.5) * (push / k) * 0.05;
      }
      // A koi close below shoulders them aside.
      for (const koi of shoal) {
        if (koi.depth > 0.5 && koi.fright < 0.1) continue;
        for (let j = 2; j < BODY; j += 9) {
          const dx = leaf.x - koi.x[j];
          const dy = leaf.y - koi.y[j];
          if (abs(dx) > reach || abs(dy) > reach) continue;
          const r = hypot(dx, dy) + 1;
          const near = 1 - r / (46 * koi.size);
          if (near <= 0) continue;
          const push = near * (0.6 - 0.5 * koi.depth + koi.fright) * koi.pace * 0.9;
          ax += (dx / r) * push;
          ay += (dy / r) * push;
          twist += (leaf.tone - 0.5) * near * 0.9;
        }
      }
      const drag = exp(-1.7 * dt);
      leaf.vx = (leaf.vx + ax * dt) * drag;
      leaf.vy = (leaf.vy + ay * dt) * drag;
      leaf.spin = (leaf.spin + twist * dt) * drag;
      leaf.x += leaf.vx * dt;
      leaf.y += leaf.vy * dt;
      leaf.turn += leaf.spin * dt;
    }
  }
  // Moves a leaf that comes from the tree. True once it floats like the others.
  function falling(leaf: Leaf, dt: number) {
    const before = leaf.fall!;
    leaf.fall = before + dt;
    if (before < 0) {
      if (leaf.fall < 0) return false;
      // Mostly round the edge of the drift, sometimes out on open water.
      for (let i = 0; i < 12; i++) {
        leaf.hx = W * (0.2 + Math.random() * 0.75);
        leaf.hy = H * (0.1 + Math.random() * 0.85);
        const thick = density(drift(leaf.hx, leaf.hy));
        if (thick > 0.02 && thick < 0.6) break;
      }
      leaf.vx = leaf.vy = leaf.spin = leaf.turn = 0;
      leaf.angle = Math.random() * TAU;
    }
    if (leaf.fall < FALL_SECONDS) {
      // It swings from side to side on the way down, less and less.
      const left = 1 - leaf.fall / FALL_SECONDS;
      const swing = sin(leaf.fall * 2.7 + leaf.tone * 6);
      leaf.x = leaf.hx + (swing * 55 - 70) * left * k;
      leaf.y = leaf.hy - 120 * left * k;
      leaf.turn = swing * 0.7 * left + left * 1.4;
      return false;
    }
    if (before < FALL_SECONDS) splash(leaf.x, leaf.y, 0.22);
    if (leaf.fall > FALL_SECONDS + FLOAT_SECONDS) leaf.fall = -Math.random() * 6;
    return true;
  }

  // One step of the whole pond, always the same length, so it behaves the same on every screen.
  function step() {
    clock += TICK;
    hand.rest = hand.seen ? hand.rest + TICK : 0;
    swim(shoal, TICK, clock, W, H, koiScale, hand);
    // Tails and noses near the surface leave a trace on it.
    for (const koi of shoal) {
      const strong = (1 - koi.depth) ** 2 * koi.effort * 0.05 + koi.fright ** 2 * 0.11;
      const side = sin(koi.phase - 3.7);
      if (strong > 0.012) drop(koi.x[BODY - 1], koi.y[BODY - 1], 13 * koi.size, strong * side);
    }
    float(TICK);
    gpu?.ripple(drops, dropCount, W, H);
    dropCount = 0;
  }

  function draw() {
    if (!gpu || !set || !W) return;
    let n = 0;
    for (const leaf of leaves) {
      const { fall } = leaf;
      if (fall !== undefined && fall < 0) continue;
      const lift = fall === undefined ? 0 : max(0, 1 - fall / FALL_SECONDS);
      const sunk = fall === undefined ? 0 : smooth(FLOAT_SECONDS - 9, FLOAT_SECONDS, fall - FALL_SECONDS);
      leafData[n++] = leaf.x; leafData[n++] = leaf.y; leafData[n++] = leaf.size * 0.62; leafData[n++] = leaf.angle + leaf.turn;
      leafData[n++] = leaf.kind; leafData[n++] = leaf.tone; leafData[n++] = lift; leafData[n++] = sunk;
      // A falling leaf turns over, so it is seen on edge now and then.
      leafData[n++] = lift ? 1 - min(1, lift * 3) * (0.5 + 0.5 * sin(fall! * 5.4)) * 0.5 : 1;
    }
    let m = 0;
    for (const koi of shoal) m = buildKoi(koiData, m, koi);
    gpu.draw(koiData, m, leafData, n, set, clock, W, H, k);
    canvas.style.opacity = "1";
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    // Never more than three steps to catch up, or a slow machine would only fall further behind.
    owed = min(owed + ((now - last) / 1000) * max(0, set?.speed ?? 1), TICK * 3);
    last = now;
    if (owed < TICK) return;
    while (owed >= TICK) {
      step();
      owed -= TICK;
    }
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (!visible || !gpu || !set) return;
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
  function strew() {
    leaves = gather(W, H, k, clamp(set!.leaves, 0, 1.6), drift);
    leafData = new Float32Array(leaves.length * LEAF_FLOATS);
  }
  // Lets the koi find their curves and the leaves settle before anyone sees them.
  function settle() {
    for (let i = 0; i < 90; i++) swim(shoal, 1 / 45, clock + i / 45, W, H, koiScale, FALLBACK_LURE);
  }
  function layout() {
    const width = scene.clientWidth;
    const height = scene.clientHeight;
    if (!width || !height || !set) return;
    if (width !== W || height !== H || !leaves.length) {
      const oldW = W, oldH = H;
      W = width;
      H = height;
      k = clamp(sqrt(W * H) / 1138, 0.42, 1.7);
      const was = koiScale;
      koiScale = k ** 0.72;
      drift = driftOver(W, H);
      // A phone's address bar sliding away only stretches the drift. Anything more and the leaves are laid out again.
      if (leaves.length && W === oldW && abs(H / oldH - 1) < 0.25)
        for (const leaf of leaves) {
          leaf.hy *= H / oldH;
          leaf.y *= H / oldH;
        }
      else strew();
      if (shoal.length) {
        // A new size moves the koi along with the pond, so they swim on instead of starting over.
        for (const koi of shoal) {
          koi.size *= koiScale / was;
          for (let i = 0; i < JOINTS; i++) {
            koi.x[i] *= W / oldW;
            koi.y[i] *= H / oldH;
          }
        }
        swim(shoal, 0, clock, W, H, koiScale, FALLBACK_LURE);
      } else {
        stock();
        settle();
      }
    }
    // shortcut: past 2.6 million pixels it is drawn a little smaller and scaled up; raise it for strong GPUs.
    const ratio = min(devicePixelRatio || 1, 2, sqrt(2.6e6 / (W * H)));
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    gpu?.fit(W, H, k, ratio, paintFloor(W, H, k, sheet, drift), drift);
    draw();
  }

  const point = (event: PointerEvent): Point => {
    const box = scene.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  const events = new AbortController();
  const { signal } = events;
  root.addEventListener(
    "pointerdown",
    (event) => {
      if (!raf || !set) return;
      const [x, y] = point(event);
      splash(x, y, 1);
      hand.rest = 0;
      if (!set.startle) return;
      for (const koi of shoal) {
        let near = Infinity;
        for (let i = 0; i < JOINTS; i += 2) near = min(near, hypot(koi.x[i] - x, koi.y[i] - y));
        const hit = near < 30 * koi.size;
        // Its neighbours feel it too, a little.
        if (!hit && near > 95 * koi.size) continue;
        koi.fright = max(koi.fright, hit ? 1 : 0.42);
        koi.veer = sin(atan2(y - koi.y[0], x - koi.x[0]) - koi.heading) > 0 ? -1 : 1;
      }
    },
    { signal },
  );
  root.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch" || !raf) return;
      const [x, y] = point(event);
      const moved = hypot(x - hand.x, y - hand.y);
      // A fingertip drawn through the water: dents close enough together to make one wake.
      if (hand.seen && moved > 2) {
        const dents = min(10, Math.ceil(moved / (9 * k)));
        for (let i = 1; i <= dents && dropCount < MAX_DROPS - 2; i++)
          drop(hand.x + ((x - hand.x) * i) / dents, hand.y + ((y - hand.y) * i) / dents, 11 * k, -0.13 * min(moved / (12 * k), 1));
      }
      if (moved > 5) hand.rest = 0;
      hand.x = x;
      hand.y = y;
      hand.seen = true;
    },
    { signal, passive: true },
  );
  root.addEventListener("pointerleave", () => (hand.seen = false), { signal });
  calm.addEventListener("change", play, { signal });
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      gpu = null;
      canvas.style.opacity = "0";
      cancelAnimationFrame(raf);
      raf = 0;
    },
    { signal },
  );
  const start = () => {
    gpu = makeGpu(canvas, sheet);
    layout();
    play();
  };
  canvas.addEventListener("webglcontextrestored", start, { signal });
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  watch.observe(scene);
  const resized = new ResizeObserver(layout);
  resized.observe(scene);
  gpu = makeGpu(canvas, sheet);

  return {
    set(next: Settings) {
      const before = set;
      set = next;
      if (!before) layout();
      else if (W) {
        if (before.leaves !== next.leaves) strew();
        if (before.fish !== next.fish) stock();
      }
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

const TICK = 1 / 60;
// How far a wave travels in a second, in pixels of a 1440 by 900 scene. It follows from the grid and the stiffness in WAVES.
const WAVE_SPEED = 150;

/* ------------------------------------ GPU ------------------------------------ */

function makeGpu(canvas: HTMLCanvasElement, sheet: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  // Waves need textures that hold more than 256 steps.
  if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return null;

  const compile = (vertex: string, fragment: string) => {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader) ?? "UnderTheGinkgo: shader failed");
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program) ?? "UnderTheGinkgo: shader failed");
    const at: Record<string, WebGLUniformLocation | null> = {};
    for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const { name } = gl.getActiveUniform(program, i)!;
      at[name.replace("[0]", "")] = gl.getUniformLocation(program, name);
    }
    return { program, at };
  };
  const waves = compile(FULL, WAVES);
  const koi = compile(KOI_VERTEX, KOI_FRAGMENT);
  const leaf = compile(LEAF_VERTEX, LEAF_FRAGMENT);
  const pond = compile(FULL, POND);

  const texture = (filter: number, wrap: number = gl.CLAMP_TO_EDGE) => {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return made;
  };
  const picture = (image: HTMLCanvasElement, wrap?: number) => {
    const made = texture(gl.LINEAR_MIPMAP_LINEAR, wrap);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    return made;
  };
  const leafSheet = picture(sheet);
  const skins = picture(paintSkins());
  const canopy = picture(paintCanopy(), gl.MIRRORED_REPEAT);

  const layout = (data: number, sizes: number[], stride: number, each: number) => {
    const array = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data * 4, gl.DYNAMIC_DRAW);
    let offset = 0;
    sizes.forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, offset * 4);
      gl.vertexAttribDivisor(i, each);
      offset += size;
    });
    return { array, buffer };
  };
  const koiMesh = layout(MAX_KOI * CORNERS_PER_KOI * KOI_FLOATS, [2, 4, 3], KOI_FLOATS, 0);
  const leafMesh = layout(0, [4, 4, 1], LEAF_FLOATS, 1);
  const nothing = gl.createVertexArray();

  type Target = { texture: WebGLTexture; frame: WebGLFramebuffer };
  const target = (filter: number): Target => {
    const made = { texture: texture(filter), frame: gl.createFramebuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, made.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made.texture, 0);
    return made;
  };
  let sheets: [Target, Target] = [target(gl.LINEAR), target(gl.LINEAR)];
  const under = target(gl.LINEAR_MIPMAP_LINEAR);
  const top = target(gl.LINEAR_MIPMAP_LINEAR);
  const ground = texture(gl.LINEAR_MIPMAP_LINEAR);
  const depths = texture(gl.LINEAR);
  let gridW = 2, gridH = 2, width = 2, height = 2, sharp = 0;

  const bind = (what: { program: WebGLProgram; at: Record<string, WebGLUniformLocation | null> }, textures: Record<string, WebGLTexture>) => {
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
    fit(W: number, H: number, k: number, ratio: number, floorPicture: HTMLCanvasElement, drift: (x: number, y: number) => number) {
      width = canvas.width;
      height = canvas.height;
      // The blurs are meant for a scene of k = 1 on a plain screen.
      sharp = Math.log2(max(0.25, ratio * k));
      for (const { texture: made } of [under, top]) {
        gl.bindTexture(gl.TEXTURE_2D, made);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
      // About five pixels to a cell. New textures start flat.
      gridW = max(8, round(W / (4.6 * k)));
      gridH = max(8, round(H / (4.6 * k)));
      for (const { texture: made, frame } of sheets) {
        gl.bindTexture(gl.TEXTURE_2D, made);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, gridW, gridH, 0, gl.RGBA, gl.HALF_FLOAT, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.bindTexture(gl.TEXTURE_2D, ground);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, floorPicture);
      gl.generateMipmap(gl.TEXTURE_2D);
      const cells = 64;
      const map = new Uint8Array(cells * cells);
      for (let i = 0; i < map.length; i++) map[i] = 255 * shallows(drift((((i % cells) + 0.5) / cells) * W, ((floor(i / cells) + 0.5) / cells) * H));
      gl.bindTexture(gl.TEXTURE_2D, depths);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, cells, cells, 0, gl.RED, gl.UNSIGNED_BYTE, map);
    },
    ripple(drops: Float32Array, count: number, W: number, H: number) {
      const at = bind(waves, { uWaves: sheets[0].texture });
      gl.disable(gl.BLEND);
      gl.bindVertexArray(nothing);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sheets[1].frame);
      gl.viewport(0, 0, gridW, gridH);
      gl.uniform2f(at.uSize, W, H);
      gl.uniform2f(at.uGrid, gridW, gridH);
      gl.uniform4fv(at.uDrops, drops);
      gl.uniform1i(at.uCount, count);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      sheets = [sheets[1], sheets[0]];
    },
    draw(koiData: Float32Array, koiFloats: number, leafData: Float32Array, leafFloats: number, set: Settings, time: number, W: number, H: number, k: number) {
      gl.viewport(0, 0, width, height);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);

      let at = bind(koi, { uSkins: skins });
      gl.bindFramebuffer(gl.FRAMEBUFFER, under.frame);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(at.uSize, W, H);
      gl.uniform3fv(at.uFins, FIN_COLOURS);
      gl.uniform3fv(at.uWater, set.water);
      gl.uniform3fv(at.uSky, set.sky);
      gl.bindVertexArray(koiMesh.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, koiMesh.buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, koiData, 0, koiFloats);
      gl.drawArrays(gl.TRIANGLES, 0, koiFloats / KOI_FLOATS);

      at = bind(leaf, { uSheet: leafSheet, uWaves: sheets[0].texture });
      gl.bindFramebuffer(gl.FRAMEBUFFER, top.frame);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(at.uSize, W, H);
      gl.uniform2f(at.uGrid, gridW, gridH);
      gl.uniform3fv(at.uLeaf, set.leaf);
      gl.uniform3fv(at.uWater, set.water);
      gl.bindVertexArray(leafMesh.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, leafMesh.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, leafData, gl.DYNAMIC_DRAW, 0, leafFloats);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, leafFloats / LEAF_FLOATS);

      // Smaller copies of both layers are the soft shadows.
      for (const { texture: made } of [under, top]) {
        gl.bindTexture(gl.TEXTURE_2D, made);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
      at = bind(pond, { uWaves: sheets[0].texture, uKoi: under.texture, uTop: top.texture, uFloor: ground, uCanopy: canopy, uDepths: depths });
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindVertexArray(nothing);
      gl.uniform2f(at.uSize, W, H);
      gl.uniform2f(at.uGrid, gridW, gridH);
      gl.uniform3fv(at.uWater, set.water);
      gl.uniform3fv(at.uSky, set.sky);
      gl.uniform1f(at.uTime, time);
      gl.uniform1f(at.uScale, k);
      gl.uniform1f(at.uRipple, set.ripple);
      gl.uniform1f(at.uBlur, sharp);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

const FIN_COLOURS = BREEDS.flatMap(({ fin }) => fin);
