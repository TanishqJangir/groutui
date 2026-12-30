"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A sunny square seen from straight above, late in the day. From up here people are only hats and shoulders, and it is
// their long shadows that tell who they are. The ground is a plain colour of your choice.
export function LongShadows({
  ground = "light-dark(#f4b942, #1d4f63)",
  people = 9,
  className = "min-h-[36rem]",
  children,
}: {
  ground?: string;
  people?: number;
  className?: string;
  children?: ReactNode;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<ReturnType<typeof openSquare>>(undefined);

  useEffect(() => {
    const view = openSquare(sceneRef.current!);
    viewRef.current = view;
    return () => view.stop();
  }, []);
  useEffect(() => viewRef.current?.look(), [ground]);
  useEffect(() => viewRef.current?.invite(people), [people]);

  return (
    <div style={{ backgroundColor: ground }} className={`relative isolate w-full overflow-clip ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Stays in the window while a long page scrolls over it, so it never needs more pixels than that. Its text
            colour is the colour of the shadows. */}
        <div
          ref={sceneRef}
          style={{
            color: `oklch(from ${ground} calc(l * .62) calc(c * .74 + .015) calc(h - 20))`,
            backgroundImage: "linear-gradient(20deg, rgb(255 244 214 / .14), transparent 55%)",
          }}
          className="sticky top-0 h-full max-h-dvh overflow-hidden"
        />
      </div>
      {children}
    </div>
  );
}

const { abs, acos, atan2, cos, hypot, max, min, PI, round, sin, sqrt } = Math;
const TURN = PI * 2;

// Lengths are in metres. In a person's own space x runs ahead, y to the left and z up.
const REACH = 2.15; // how many times longer than the person the shadow is
const SUN = -PI / 2 + 0.42; // the way the shadows fall, on the page
const FALL = { x: cos(SUN), y: sin(SUN) };
const THIN = 1 / hypot(1, REACH);
const EDGE = 4.2; // how far off the page people turn up and leave
const SPREAD = 3.7; // from the farthest lane to the nearest

type Point = [x: number, y: number, z: number];
// A limb, thicker at one end than the other, or a flat round, for a brim or an umbrella, when there is no `b`.
type Part = { a: Point; ra: number; b?: Point; rb: number; colour: string; panels?: string };

type Look = {
  legs: string;
  top: string;
  hair: string;
  skin?: string;
  shoes?: string;
  sleeve?: string;
  size?: number; // 1 for a grown-up
  runs?: boolean;
  skirt?: string;
  coat?: boolean;
  bun?: boolean;
  tail?: boolean;
  hat?: string;
  bag?: string;
  pack?: string;
  dog?: string;
  umbrella?: string;
  balloon?: string;
  pram?: string;
  kite?: string;
  ladder?: string;
  board?: string;
  bike?: string;
  scarf?: string;
  basket?: string;
};
// Who crosses together, how fast in metres a second (left if negative), and in which lane, 0 to 1 from far to near.
type Party = { speed: number; lane: number; who: (Look & { x?: number; y?: number })[] };

const PALE = "#e8b48f",
  TAN = "#c98f6b",
  BROWN = "#8a5a3c",
  DARK = "#5e3a28",
  METAL = "#2b2733";

const PARTIES: Party[] = [
  { speed: -2.7, lane: 0.5, who: [{ runs: true, legs: "#1f2a3a", top: "#ff7a3d", sleeve: DARK, skin: DARK, hair: "#15100e", shoes: "#ffffff" }] },
  { speed: -1.1, lane: 0.3, who: [{ legs: "#3d3b52", top: "#3467b2", hair: "#6a4328", skin: PALE, dog: "#8a4f2c" }] },
  {
    speed: 0.95,
    lane: 0.82,
    who: [
      { legs: "#5b5148", top: "#23856f", hair: "#1d1512", skin: TAN, tail: true },
      { x: -0.15, y: -0.72, size: 0.66, legs: "#2f5d8a", top: "#fbf6ea", hair: "#2a1a14", skin: TAN, balloon: "#e5392f" },
    ],
  },
  { speed: 0.9, lane: 0.42, who: [{ legs: "#2b2b38", top: "#6b3f7c", coat: true, hair: "#cfc8c0", skin: PALE, umbrella: "#fffaf0" }] },
  { speed: 1.15, lane: 0.12, who: [{ legs: BROWN, skin: BROWN, top: "#d8402f", skirt: "#d8402f", hair: "#2a1a16", hat: "#f8ecd0", bag: "#7d4a2a" }] },
  { speed: 3.3, lane: 0.7, who: [{ legs: "#2f4270", top: "#f6f1e6", hair: "#2a1a16", skin: PALE, bike: "#1c7a72", scarf: "#d8402f", basket: "#c49a62" }] },
  { speed: -1.0, lane: 0.02, who: [{ legs: "#22303f", top: "#f1eadc", hair: "#9a6531", skin: PALE, bun: true, pram: "#27507c" }] },
  { speed: 2.4, lane: 0.21, who: [{ size: 0.92, legs: "#d9cbb0", top: "#2a9d8f", hair: "#3b2418", skin: TAN, board: "#e5392f" }] },
  { speed: 2.0, lane: 0.92, who: [{ size: 0.7, runs: true, legs: "#3b3f63", top: "#e65a86", hair: "#6a4328", skin: PALE, kite: "#ffffff" }] },
  { speed: -1.2, lane: 0.6, who: [{ legs: "#345a86", top: "#e9b23a", hair: "#1c1512", skin: BROWN, ladder: "#e9e2d2" }] },
  {
    speed: 1.05,
    lane: 0.36,
    who: [
      { legs: "#2c3850", top: "#f6f1e6", hair: "#1c1512", skin: DARK, pack: "#e5392f" },
      { y: -0.62, legs: "#8c7a63", top: "#7fa7c9", hair: "#a86b34", skin: PALE, tail: true },
    ],
  },
  { speed: -1.25, lane: 0.68, who: [{ legs: "#26222c", top: "#26222c", coat: true, hair: "#26222c", skin: PALE, hat: "#26222c", bag: "#8a4f2c" }] },
];

// The joint between two limbs of the same length, bent ahead or, for an elbow, back.
function joint(a: Point, b: Point, length: number, bend: number): Point {
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    far = min(hypot(dx, dz), length * 2 - 0.001),
    out = sqrt(length * length - (far * far) / 4) * bend;
  return [(a[0] + b[0]) / 2 - (dz / far) * out, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + (dx / far) * out];
}

// The whole of a person, in limbs. The same limbs are drawn twice, from above and along the light, so that a shadow is
// always the shadow of what stands there. `gone` is how far they have walked, `wave` goes to 1 when they stop to wave.
function build(look: Look, gone: number, time: number, wave: number): Part[] {
  const parts: Part[] = [];
  const limb = (a: Point, ra: number, b: Point, rb: number, colour: string) => parts.push({ a: [...a], ra, b: [...b], rb, colour });
  const round = (a: Point, ra: number, colour: string) => parts.push({ a, ra, rb: 0, colour });
  const wheel = (x: number, y: number, r: number, thick: number) => {
    for (let i = 0; i < 18; i++) {
      const p = (i / 18) * TURN,
        q = ((i + 1) / 18) * TURN;
      limb([x + cos(p) * r, y, r + thick + sin(p) * r], thick, [x + cos(q) * r, y, r + thick + sin(q) * r], thick, METAL);
    }
  };
  const { legs, top, hair, skin = TAN, shoes = METAL, sleeve = top, size = 1, runs, bike, board } = look;
  gone /= size;
  const stride = (runs ? 0.44 : 0.34) * (1 - wave),
    beat = gone * (runs ? 3.4 : 4.6),
    lean = bike ? 0.07 : (runs ? 0.13 : 0.03) * (1 - wave),
    back = bike ? -0.2 : 0,
    hip = bike ? 0.95 : board ? 0.96 : 0.89 + 0.02 * cos(beat * 2);

  for (const side of [-1, 1]) {
    const step = beat + (side > 0 ? PI : 0);
    let foot: Point = [stride * cos(step) - (runs ? 0.05 : 0), side * 0.09, 0.07 + max(0, -sin(step)) * (runs ? 0.36 : 0.13) * (1 - wave)];
    if (board) foot = [side * 0.27, side * 0.03, 0.16];
    if (bike) foot = [-0.06 + cos(gone * 1.3 + (side > 0 ? PI : 0)) * 0.16, side * 0.1, 0.36 - sin(gone * 1.3 + (side > 0 ? PI : 0)) * 0.16];
    const from: Point = [back, side * 0.09, hip],
      knee = joint(from, foot, 0.445, 1);
    limb(from, 0.088, knee, 0.062, legs);
    limb(knee, 0.06, foot, 0.04, legs);
    limb([foot[0] - 0.03, foot[1], foot[2]], 0.045, [foot[0] + 0.16, foot[1], max(0.04, foot[2] - 0.02)], 0.036, shoes);

    // Arms swing against the legs, unless they have something to hold.
    const shoulder: Point = [back + lean + (bike ? 0.15 : 0), side * 0.19, 1.42];
    const swing = -cos(step) * (runs ? 0.75 : 0.42) * (1 - wave) + 0.05,
      bent = swing + (runs ? 1.5 : 0.35);
    let elbow: Point = [shoulder[0] + sin(swing) * 0.28, side * 0.24, 1.42 - cos(swing) * 0.28];
    let hand: Point = [elbow[0] + sin(bent) * 0.26, side * 0.23, elbow[2] - cos(bent) * 0.26];
    const hold = (e: Point, h: Point) => {
      elbow = e;
      hand = h;
    };
    if (bike) hold([0.17, side * 0.26, 1.19], [0.33, side * 0.23, 1.05]);
    if (board) hold([shoulder[0] + side * 0.22, side * 0.3, 1.3], [shoulder[0] + side * 0.45, side * 0.4, 1.38 + 0.04 * sin(time * 2 + side)]);
    if (look.pram) hold([0.16, side * 0.24, 1.18], [0.42, side * 0.2, 1.05]);
    if (side > 0 && look.ladder) hold([0.1, 0.3, 1.2], [0.2, 0.27, 1.46]);
    if (side > 0 && look.umbrella) hold([0.16, 0.24, 1.2], [0.24, 0.14, 1.44]);
    if (side > 0 && (look.balloon || look.kite)) hold([0.13, 0.27, 1.32], [0.26, 0.27, 1.56]);
    if (side < 0 && wave) {
      // The free arm goes up, and waves across the light, where the shadow shows it best.
      const up: Point = [shoulder[0] + 0.2, -0.3, 1.56],
        high: Point = [shoulder[0] + 0.24 + 0.18 * sin(time * 8), -0.3, 1.93];
      const ease = (from: Point, to: Point) => from.map((v, i) => v + (to[i] - v) * wave) as Point;
      hold(ease(elbow, up), ease(hand, high));
    }
    limb(shoulder, 0.057, elbow, 0.046, top);
    limb(elbow, 0.044, hand, 0.034, sleeve);
    limb(hand, 0.038, hand, 0.038, skin);
  }

  const sway = 0.05 * sin(beat) * (1 - wave);
  if (look.skirt) {
    limb([0, 0, 1.04], 0.13, [sway - 0.02, 0, 0.6], 0.25, look.skirt);
    limb([0, 0, 1.04], 0.13, [sway - 0.08, 0, 0.52], 0.2, look.skirt);
  }
  if (look.coat) limb([0, 0, 1.05], 0.16, [-0.03 + sway * 0.6, 0, 0.6], 0.2, top);
  const chest = back + lean + (bike ? 0.15 : 0);
  limb([back, -0.05, hip + 0.04], 0.12, [back, 0.05, hip + 0.04], 0.12, legs);
  limb([back, 0, 1.0], 0.135, [chest, 0, 1.3], 0.15, top);
  limb([chest, -0.14, 1.39], 0.088, [chest, 0.14, 1.39], 0.088, top);
  const head = chest + 0.03 + (runs ? 0.04 : 0);
  limb([chest, 0, 1.44], 0.055, [head, 0, 1.58], 0.055, skin);
  limb([head + 0.045, 0, 1.63], 0.08, [head + 0.05, 0, 1.66], 0.08, skin);
  limb([head - 0.025, 0, 1.67], 0.1, [head + 0.01, 0, 1.69], 0.096, hair);
  if (look.bun) limb([head - 0.13, 0, 1.75], 0.06, [head - 0.14, 0, 1.75], 0.06, hair);
  if (look.tail) limb([head - 0.1, 0, 1.72], 0.05, [head - 0.29, sway, 1.52 + abs(sway)], 0.02, hair);
  if (look.hat) {
    round([head, 0, 1.74], 0.29, look.hat);
    limb([head - 0.02, 0, 1.77], 0.105, [head + 0.01, 0, 1.8], 0.1, look.hat);
  }

  if (look.pack) limb([-0.19, 0, 1.36], 0.13, [-0.2, 0, 1.08], 0.15, look.pack);
  if (look.bag) {
    limb([-0.13, 0.28, 0.7], 0.09, [0.14, 0.28, 0.7], 0.09, look.bag);
    limb([0, 0.18, 1.45], 0.013, [0, 0.27, 0.78], 0.013, look.bag);
  }
  if (look.scarf) {
    const fly = 0.06 * sin(time * 7);
    limb([chest, 0, 1.49], 0.075, [chest - 0.32, fly, 1.47 + fly * 0.5], 0.045, look.scarf);
    limb([chest - 0.32, fly, 1.47 + fly * 0.5], 0.045, [chest - 0.66, -fly, 1.42 - fly], 0.03, look.scarf);
  }
  if (look.umbrella) {
    limb([0.24, 0.14, 1.4], 0.012, [0.1, 0.04, 2.5], 0.014, METAL);
    for (let i = 0; i < 12; i++) round([0.1, 0.04, 1.9 + 0.4 * sin((i / 12) * (PI / 2))], 0.6 * cos((i / 12) * (PI / 2)), look.umbrella);
    parts.push({ a: [0.1, 0.04, 2.3], ra: 0.6, rb: 0, colour: look.umbrella, panels: "#e5392f" });
  }
  if (look.balloon) {
    const x = -0.35 + 0.08 * sin(time * 1.1),
      y = 0.3 + 0.08 * cos(time * 0.9);
    limb([0.26, 0.27, 1.56], 0.008, [x, y, 3.2], 0.008, "#fff7");
    limb([x, y, 3.42], 0.17, [x, y, 3.56], 0.25, look.balloon);
  }
  if (look.kite) {
    const x = -2.5 + 0.12 * sin(time * 1.3),
      z = 2.75 + 0.15 * sin(time * 0.9),
      y = 0.5;
    limb([0.26, 0.27, 1.56], 0.007, [x, y, z], 0.007, "#fff7");
    limb([x - 0.1, y, z - 0.55], 0.01, [x, y, z + 0.12], 0.36, look.kite);
    limb([x, y, z + 0.12], 0.36, [x + 0.05, y, z + 0.6], 0.02, look.kite);
    let from: Point = [x - 0.1, y, z - 0.55];
    for (let i = 1; i < 7; i++) {
      const to: Point = [x - 0.1 - i * 0.17, y + 0.05 * sin(time * 4 - i), z - 0.55 - i * 0.05 + 0.08 * sin(time * 5 - i * 1.1)];
      limb(from, 0.022, to, i % 2 ? 0.055 : 0.022, "#e5392f");
      from = to;
    }
  }
  if (look.ladder) {
    for (const z of [1.3, 1.62]) limb([-1.35, 0.27, z], 0.03, [1.45, 0.27, z], 0.03, look.ladder);
    for (let i = 0; i < 9; i++) limb([-1.2 + i * 0.32, 0.27, 1.3], 0.02, [-1.2 + i * 0.32, 0.27, 1.62], 0.02, look.ladder);
  }
  if (look.pram) {
    for (const side of [-0.2, 0.2]) {
      limb([0.42, side, 1.05], 0.018, [1.08, side, 0.3], 0.018, METAL);
      limb([0.95, side, 0.62], 0.018, [0.55, side, 0.16], 0.018, METAL);
      wheel(0.55, side * 1.15, 0.13, 0.018);
      wheel(1.12, side, 0.13, 0.018);
    }
    limb([0.42, -0.2, 1.05], 0.02, [0.42, 0.2, 1.05], 0.02, METAL);
    limb([0.7, 0, 0.7], 0.19, [1.12, 0, 0.7], 0.19, "#f6f1e6");
    limb([0.66, 0, 0.8], 0.21, [0.84, 0, 0.96], 0.19, look.pram);
    limb([0.7, 0, 0.62], 0.2, [1.12, 0, 0.6], 0.2, look.pram);
  }
  if (board) {
    limb([-0.4, 0, 0.11], 0.035, [0.4, 0, 0.11], 0.035, board);
    limb([-0.4, 0, 0.11], 0.035, [-0.52, 0, 0.16], 0.03, board);
    limb([0.4, 0, 0.11], 0.035, [0.52, 0, 0.16], 0.03, board);
    for (const x of [-0.3, 0.3]) limb([x, -0.08, 0.04], 0.035, [x, 0.08, 0.04], 0.035, "#f6f1e6");
  }
  if (bike) {
    const seat: Point = [-0.17, 0, 0.78],
      crank: Point = [-0.06, 0, 0.36],
      neck: Point = [0.36, 0, 0.84];
    for (const x of [-0.54, 0.54]) {
      wheel(x, 0, 0.32, 0.02);
      for (let i = 0; i < 8; i++) {
        const turn = (i / 8) * TURN - gone / 0.34;
        limb([x, 0, 0.34], 0.005, [x + cos(turn) * 0.32, 0, 0.34 + sin(turn) * 0.32], 0.005, METAL);
      }
    }
    for (const [a, b] of [[crank, seat], [crank, neck], [seat, neck], [[-0.54, 0, 0.34], crank], [[-0.54, 0, 0.34], seat], [[0.54, 0, 0.34], [0.34, 0, 1]]] as Point[][])
      limb(a, 0.019, b, 0.019, bike);
    limb([-0.32, 0, 0.88], 0.05, [-0.1, 0, 0.88], 0.03, METAL);
    limb([0.33, -0.25, 1.01], 0.018, [0.33, 0.25, 1.01], 0.018, METAL);
    if (look.basket) for (const z of [0.78, 0.92]) limb([0.56, -0.12, z], 0.1, [0.56, 0.12, z], 0.1, look.basket);
  }
  if (look.dog) {
    const fur = look.dog,
      x = 1.55,
      y = 0.3 + 0.05 * sin(gone * 1.5);
    limb([x - 0.2, y, 0.42], 0.105, [x + 0.2, y, 0.45], 0.125, fur);
    limb([x + 0.24, y, 0.52], 0.075, [x + 0.37, y, 0.66], 0.06, fur);
    limb([x + 0.38, y, 0.69], 0.078, [x + 0.55, y, 0.65], 0.042, fur);
    limb([x - 0.28, y, 0.47], 0.03, [x - 0.44, y + 0.09 * sin(time * 11), 0.7], 0.018, fur);
    for (const side of [-0.06, 0.06]) {
      limb([x + 0.35, y + side, 0.75], 0.032, [x + 0.3, y + side * 1.6, 0.62], 0.028, "#4b2a1a");
      for (const end of [-1, 1]) {
        const step = beat * 2 + (side * end > 0 ? 0 : PI),
          paw = x + end * 0.2 + 0.12 * cos(step) * (1 - wave);
        limb([x + end * 0.2, y + side, 0.38], 0.048, [paw - 0.03 * end, y + side, 0.2], 0.028, fur);
        limb([paw - 0.03 * end, y + side, 0.2], 0.027, [paw, y + side, 0.03 + max(0, -sin(step)) * 0.08 * (1 - wave)], 0.023, fur);
      }
    }
    limb([0.2, 0.24, 0.95], 0.009, [x + 0.24, y, 0.56], 0.009, "#c22f25");
  }
  if (size !== 1)
    for (const part of parts) {
      part.a = part.a.map((v) => v * size) as Point;
      part.b = part.b?.map((v) => v * size) as Point | undefined;
      part.ra *= size;
      part.rb *= size;
    }
  return parts;
}

// Two rounds of different sizes with a skin stretched over them.
function limbPath(pen: CanvasRenderingContext2D, ax: number, ay: number, ra: number, bx: number, by: number, rb: number) {
  const far = hypot(bx - ax, by - ay);
  if (far <= abs(ra - rb) + 1e-4) {
    const [x, y, r] = ra > rb ? [ax, ay, ra] : [bx, by, rb];
    pen.moveTo(x + r, y);
    pen.arc(x, y, r, 0, TURN);
    return;
  }
  const way = atan2(by - ay, bx - ax),
    open = acos((ra - rb) / far);
  pen.moveTo(ax + cos(way + open) * ra, ay + sin(way + open) * ra);
  pen.arc(ax, ay, ra, way + open, way - open + TURN);
  pen.arc(bx, by, rb, way - open, way + open);
  pen.closePath();
}

function openSquare(scene: HTMLDivElement) {
  const root = scene.parentElement!.parentElement!;
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const pen = canvas.getContext("2d")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  // `at` is where they are on their way across, `wave` eases to 1 while they wave, `until` is when a tapped one stops.
  const walkers = PARTIES.map((party, i) => ({ party, at: 0, gone: i * 1.7, wave: 0, until: 0 }));
  let guests = 9,
    count = 0,
    time = 4,
    last = 0,
    raf = 0,
    entered = 0, // when somebody last came onto the page
    visible = false,
    placed = false,
    shade = "";
  let metre = 1, // how many CSS pixels a metre has
    far = 0, // where the farthest lane is, down the page
    deep = SPREAD, // from there to the nearest one
    span = 0; // the length of everyone's way, off the page and back on
  let hand: { x: number; y: number } | undefined;

  const laneOf = (party: Party) => far + party.lane * deep;

  // Whoever the cursor points at, by the body or anywhere along the shadow.
  function pointed(hand: { x: number; y: number }) {
    let best: (typeof walkers)[number] | undefined,
      least = 0.42;
    for (const walker of walkers.slice(0, count))
      for (const who of walker.party.who) {
        const tall = 1.7 * (who.size ?? 1) * REACH,
          x = hand.x - (walker.at - EDGE) - (who.x ?? 0) * (walker.party.speed < 0 ? -1 : 1),
          y = hand.y - laneOf(walker.party) - (who.y ?? 0);
        const along = min(tall, max(0, x * FALL.x + y * FALL.y)),
          off = hypot(x - FALL.x * along, y - FALL.y * along);
        if (off < least) {
          least = off;
          best = walker;
        }
      }
    return best;
  }

  function paint() {
    const ratio = canvas.width / scene.clientWidth,
      m = metre * ratio;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    // Whoever is off the page, with everything they carry and its shadow, is not built.
    const near = walkers.slice(0, count).filter(({ at }) => at > EDGE - 3.6 && at < span - EDGE + 3.6);
    const seen = near.flatMap(({ party, at, gone, wave }) =>
      party.who.map((who, i) => {
        const way = party.speed < 0 ? -1 : 1,
          x = at - EDGE + (who.x ?? 0) * way,
          y = laneOf(party) + (who.y ?? 0);
        const parts = build(who, gone + i * 0.4, time + i, wave);
        // Turning round is a half turn seen from above.
        for (const { a, b } of parts)
          for (const p of b ? [a, b] : [a]) {
            p[0] = x + p[0] * way;
            p[1] = y - p[1] * way;
          }
        return parts;
      }),
    );

    // Along the light first. A ball throws a long round, so the pen is stretched the way the shadows fall. Everything
    // is one flat colour: where two shadows cross, the ground gets no darker.
    pen.setTransform(-FALL.y * m, FALL.x * m, (FALL.x * m) / THIN, (FALL.y * m) / THIN, 0, 0);
    pen.fillStyle = shade;
    const cast = (p: Point) => [FALL.x * p[1] - FALL.y * p[0], (p[0] * FALL.x + p[1] * FALL.y + p[2] * REACH) * THIN] as const;
    for (const parts of seen) {
      pen.beginPath();
      for (const { a, ra, b, rb, panels } of parts) {
        if (panels) continue;
        const [ax, ay] = cast(a);
        if (b) limbPath(pen, ax, ay, ra, ...cast(b), rb);
        else {
          pen.moveTo(ax + ra, ay);
          pen.ellipse(ax, ay, ra, ra * THIN + 0.012, 0, 0, TURN);
        }
      }
      pen.fill();
    }

    // Then from above, from the ground up. What is higher is nearer, so it leans away from the middle of the page.
    pen.setTransform(m, 0, 0, m, 0, 0);
    const midX = scene.clientWidth / metre / 2,
      midY = scene.clientHeight / metre / 2;
    const above = ([x, y, z]: Point) => [x + (x - midX) * z * 0.018, y + (y - midY) * z * 0.018] as const;
    for (const parts of seen) {
      const top = (part: (typeof parts)[number]) => max(part.a[2] + part.ra * (part.b ? 1 : 0), part.b ? part.b[2] + part.rb : 0);
      for (const part of parts.sort((p, q) => top(p) - top(q))) {
        const { a, ra, b, rb, colour, panels } = part;
        const [ax, ay] = above(a),
          [bx, by] = b ? above(b) : [ax, ay];
        if (panels) {
          // Eight panels, every other one in the second colour, and those away from the sun darker.
          for (let i = 0; i < 8; i++) {
            const from = (i / 8) * TURN + 0.2;
            for (const colour of [i % 2 ? panels : part.colour, `rgb(36 16 63 / ${0.13 + 0.13 * cos(from + PI / 8 - SUN)})`]) {
              pen.fillStyle = colour;
              pen.beginPath();
              pen.moveTo(ax, ay);
              pen.arc(ax, ay, ra, from, from + TURN / 8 + (colour === panels ? 0 : 0.004));
              pen.fill();
            }
          }
          continue;
        }
        const shape = (thin: number, dx: number, dy: number) => {
          pen.beginPath();
          limbPath(pen, ax + dx * ra, ay + dy * ra, ra * thin, bx + dx * (b ? rb : ra), by + dy * (b ? rb : ra), (b ? rb : ra) * thin);
          pen.fill();
        };
        pen.fillStyle = colour;
        shape(1, 0, 0);
        if (ra < 0.05 && rb < 0.05) continue;
        // The side away from the sun is darker.
        pen.fillStyle = "rgb(36 16 63 / .24)";
        shape(1, 0, 0);
        pen.fillStyle = colour;
        shape(b ? 0.8 : 0.9, -FALL.x * (b ? 0.2 : 0.1), -FALL.y * (b ? 0.2 : 0.1));
      }
    }
  }

  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const passed = last ? min((now - last) / 1000, 0.05) : 0;
    last = now;
    time += passed;
    const called = hand && pointed(hand);
    for (const walker of walkers.slice(0, count)) {
      const { party } = walker;
      const waves = walker === called || time < walker.until;
      walker.wave += ((waves ? 1 : 0) - walker.wave) * (1 - 0.002 ** passed);
      if (!waves && walker.wave < 0.002) walker.wave = 0;
      // On wheels they roll on, only slower.
      const rolls = party.who.some((who) => who.bike || who.board);
      const step = abs(party.speed) * passed * (1 - walker.wave * (rolls ? 0.75 : 1));
      walker.gone += step;
      const next = walker.at + step * (party.speed < 0 ? -1 : 1);
      if (next >= 0 && next < span) walker.at = next;
      // They come back from the other side, but not all at once: whoever is early waits off the page.
      else if (time - entered > (span / count) * 0.45) {
        walker.at = (next + span) % span;
        entered = time;
      }
    }
    paint();
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    if (visible && !calm.matches) raf = requestAnimationFrame(loop);
    else if (placed) paint();
  }
  function size() {
    const W = scene.clientWidth,
      H = scene.clientHeight;
    if (!W || !H) return;
    metre = min(96, max(44, H / 14.5));
    // Everyone keeps to the lower part, and lower still on a low page, to leave 380 pixels for a heading, a line or two
    // and a button above the tallest shadow. Then some pass below the page and only their shadows come into it.
    far = max(H * 0.75, min(H + metre * 1.5, 380 + metre * 3.6)) / metre;
    deep = min(SPREAD, max(1.4, H / metre + 0.5 - far));
    const before = span;
    span = W / metre + EDGE * 2;
    count = min(walkers.length, max(1, round(guests * (0.4 + (0.6 * span) / 32))));
    walkers.forEach((walker, i) => {
      if (placed) walker.at *= span / before;
      else walker.at = (((i + 0.5) / count + 0.04 * sin(i * 5)) % 1) * span;
    });
    placed = true;
    const ratio = min(devicePixelRatio || 1, 2);
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    paint();
  }
  function look() {
    shade = getComputedStyle(scene).color;
    if (placed) paint();
  }
  function invite(people: number) {
    guests = people;
    placed = false;
    size();
  }

  const events = new AbortController();
  const { signal } = events;
  const place = (event: PointerEvent) => {
    const box = scene.getBoundingClientRect();
    return { x: (event.clientX - box.left) / metre, y: (event.clientY - box.top) / metre };
  };
  root.addEventListener("pointermove", (event) => (hand = event.pointerType === "touch" ? undefined : place(event)), { signal, passive: true });
  root.addEventListener("pointerleave", () => (hand = undefined), { signal });
  root.addEventListener(
    "pointerdown",
    (event) => {
      const walker = event.pointerType === "touch" && pointed(place(event));
      if (walker) walker.until = time + 2.5;
    },
    { signal, passive: true },
  );
  calm.addEventListener("change", play, { signal });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", look, { signal });
  // A page that fades between its themes has the real colour only at the end.
  root.addEventListener("transitionend", (event) => (event.target === root || event.target === scene) && look(), { signal });
  // Theme switches set one of these on <html>.
  const theme = new MutationObserver(look);
  theme.observe(document.documentElement, { attributeFilter: ["class", "style", "data-theme"] });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(scene);
  const resized = new ResizeObserver(size);
  resized.observe(scene);
  scene.append(canvas);
  look();

  const stop = () => {
    cancelAnimationFrame(raf);
    events.abort();
    theme.disconnect();
    seen.disconnect();
    resized.disconnect();
    canvas.remove();
  };
  return { look, invite, stop };
}
