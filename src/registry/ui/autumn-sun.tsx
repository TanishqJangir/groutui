"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

const { ceil, cos, max, min, PI, random, sin, sqrt } = Math;
const SRC = "/demo/autumn-sun/";

// The scene was painted 1672 by 941. A unit is one pixel of that painting.
const W = 1672;
const H = 941;
const NARROW = 760; // the fewest units a tall box shows across

// An autumn morning on paper: the sun comes up behind green hills while a branch sways and lets go of its leaves.
// Anything inside sits on top.
export function AutumnSun({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountScene(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#ebd4b6] bg-[url(/demo/autumn-sun/paper.webp)] bg-size-[512px] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="@container-size pointer-events-none absolute inset-0 -z-10">
        {/* The land stands on the bottom edge. The canvas holds the branch to the top right corner, so no window crops either. */}
        <div
          className="absolute bottom-0 left-1/2 h-[calc(941*var(--u))] w-[calc(1672*var(--u))] -translate-x-1/2"
          style={{ "--u": `max(100cqw / ${W}, min(100cqh / ${H}, 100cqw / ${NARROW}))` } as CSSProperties}
        >
          <Layer name="sky" x={0} y={0} width={W} className="[mask-image:linear-gradient(transparent,#000_18%)]" />
          <Layer name="sun" x={700} y={692} width={273} />
          <Layer name="cloud-left" x={0} y={520} width={776} className="origin-left" />
          <Layer name="cloud-right" x={950} y={524} width={722} className="origin-right" />
          <Layer name="hills" x={0} y={690} width={W} />
        </div>
      </div>
      {children}
    </div>
  );
}

function Layer({ name, x, y, width, className = "" }: { name: string; x: number; y: number; width: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free
    <img
      src={`${SRC}${name}.webp`}
      alt=""
      data-layer={name}
      className={`absolute max-w-none ${className}`}
      style={{ left: `calc(${x} * var(--u))`, top: `calc(${y} * var(--u))`, width: `calc(${width} * var(--u))` }}
    />
  );
}

// The gold lines over the hills: points, how thick each is, and where it fades at its ends.
const THREADS: { at: number[][]; thick: number; ends: [number, number] }[] = [
  { at: [[-20, 870], [60, 852], [142, 822], [200, 806], [250, 797], [300, 794], [350, 796], [400, 803], [450, 814], [500, 828], [550, 843], [600, 859], [655, 876]], thick: 3.4, ends: [0, 1] },
  { at: [[780, 862], [836, 873], [900, 886], [975, 901], [1020, 912], [1090, 925]], thick: 1.6, ends: [1, 1] },
  { at: [[-20, 799], [60, 806], [142, 822], [200, 838], [300, 875], [400, 915], [500, 947]], thick: 2.6, ends: [0, 1] },
  { at: [[550, 878], [620, 894], [700, 907], [770, 912], [836, 910], [900, 902], [1000, 900], [1100, 906], [1200, 911], [1330, 904], [1450, 881], [1550, 854], [1640, 836], [1700, 829]], thick: 2.4, ends: [1, 0] },
  { at: [[1150, 954], [1240, 913], [1300, 884], [1400, 843], [1450, 831], [1500, 827], [1550, 831], [1600, 839], [1700, 861]], thick: 2.8, ends: [0, 0] },
];
// The thin line on the right, over the clouds.
const BOW = [[1700, 443], [1600, 455], [1530, 478], [1470, 510], [1410, 553], [1370, 590], [1318, 665], [1275, 733], [1225, 790], [1150, 848]];
// The thin line on the left is part of a circle, and a small moon travels along it.
const ORBIT = { x: 586, y: 424, r: 499.5 };
const [RISE, SET] = [PI * 1.038, PI * 1.42];

// Each loose leaf: where the painting has it, and its place on the sheet of leaves. The first two hang by the branch.
const LOOSE = [[1067, 153, 0], [1600, 279, 1], [1204, 453, 2], [1057, 549, 3], [392, 604, 4], [320, 639, 5], [163, 681, 6]];
// Where on the branch new ones come off.
const TWIGS = [[1090, 30], [1130, 160], [1210, 105], [1260, 150], [1355, 90], [1405, 190], [1450, 215], [1385, 315], [1320, 325], [1480, 45], [1630, 45]];
const LEAVES = 13;
const BRANCH = { x: 1030, width: 642, height: 366 };
const STRIP = 6; // the branch bends in strips this wide

// A smooth curve through points, as a list of close points.
function smooth(points: number[][], steps = 10) {
  return points.slice(1).flatMap((b, i) => {
    const a = points[i],
      before = points[i - 1] ?? a,
      after = points[i + 2] ?? b;
    return Array.from({ length: steps }, (_, k) => {
      const t = (k + (i === points.length - 2 ? k / (steps - 1) : 0)) / steps;
      return [0, 1].map((n) => {
        const p = (b[n] - before[n]) / 2,
          q = (after[n] - a[n]) / 2;
        return a[n] + t * (p + t * (3 * (b[n] - a[n]) - 2 * p - q + t * (p + q - 2 * (b[n] - a[n]))));
      });
    });
  });
}
const threads = THREADS.map((thread) => ({ ...thread, at: smooth(thread.at) }));
const bow = smooth(BOW);

type Leaf = { x: number; y: number; kind: number; turn: number; spin: number; phase: number; weight: number; age: number };

// The wind, from 0 to 1: long quiet stretches with a gust now and then.
const windAt = (t: number) => (0.5 + 0.5 * sin(t * 0.37 + 1.6 * sin(t * 0.13))) ** 2;

function mountScene(scene: HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const ctx = canvas.getContext("2d")!;
  scene.append(canvas);
  const [branch, sheet] = ["branch", "leaves"].map((name) => {
    const picture = new Image();
    picture.src = `${SRC}${name}.webp`;
    return picture;
  });

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let unit = 1, // pixels of the canvas to a unit
    wide = W, // the box, in units
    high = H,
    clock = 0,
    last = 0,
    raf = 0,
    ready = false,
    visible = false;
  let leaves: Leaf[] = [];

  function letGo(leaf: Leaf) {
    const [x, y] = TWIGS[(random() * TWIGS.length) | 0];
    Object.assign(leaf, { x: x + wide - W, y, age: 0, kind: (random() * 7) | 0, turn: (random() - 0.5) * 2, spin: (random() - 0.5) * 1.2 });
  }
  function scatter() {
    leaves = Array.from({ length: LEAVES }, (_, i) => {
      const [x, y, kind] = LOOSE[i] ?? [0, 0, 0];
      const leaf = { x: 0, y: 0, kind, turn: 0, spin: (random() - 0.5) * 0.8, phase: random() * 6.3, weight: 0.8 + random() * 0.5, age: 9 };
      if (i < 2) Object.assign(leaf, { x: x + wide - W, y });
      else if (i < LOOSE.length) Object.assign(leaf, { x: x + (wide - W) / 2, y: (y * high) / H });
      else {
        letGo(leaf);
        leaf.age = -random() * 14; // it still has to fall
      }
      return leaf;
    });
  }

  function ribbon(points: number[][], thick: number, [from, to]: [number, number], sway: number, t: number) {
    const end = points.length - 1;
    const edge = points.map(([x, y], i) => {
      const taper = (from ? min(1, i / (end * 0.3)) : 1) * (to ? min(1, (end - i) / (end * 0.45)) : 1);
      return [x, y + sway * (sin(x * 0.0065 - t * 0.55) + 0.5 * sin(x * 0.013 - t * 0.8)), (thick / 2) * (0.25 + 0.75 * taper)];
    });
    ctx.beginPath();
    for (const [x, y, half] of edge) ctx.lineTo(x, y - half);
    for (const [x, y, half] of edge.reverse()) ctx.lineTo(x, y + half);
    ctx.fill();
  }

  function draw() {
    if (!ready || !canvas.width) return;
    const still = calm.matches;
    const t = still ? 0 : clock;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // What belongs to the land: from the bottom, in the middle.
    ctx.setTransform(unit, 0, 0, unit, ((wide - W) / 2) * unit, (high - H) * unit);
    const line = ctx.createLinearGradient(0, -50, 0, 60); // it fades above the painting
    line.addColorStop(0, "#b98a5500");
    line.addColorStop(1, "#b98a55");
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.1;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(ORBIT.x, ORBIT.y, ORBIT.r, RISE, SET);
    ctx.stroke();
    const way = (0.45 + t / 48) % 1;
    const angle = RISE + (SET - RISE) * way;
    ctx.globalAlpha = min(1, way * 12, (1 - way) * 12);
    ctx.fillStyle = "#c08a50";
    ctx.beginPath();
    ctx.arc(ORBIT.x + ORBIT.r * cos(angle), ORBIT.y + ORBIT.r * sin(angle), 5.2, 0, 2 * PI);
    ctx.fill();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = "#d3a469";
    ribbon(bow, 1.5, [0, 1], 0, t);
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = "#d9b078";
    threads.forEach(({ at, thick, ends }, i) => ribbon(at, thick, ends, still ? 0 : 5, t + i * 2.3));

    // The branch, from the top right corner. It only ever lifts, as the painting ends at its top.
    const left = BRANCH.x + wide - W;
    const size = branch.naturalWidth / BRANCH.width;
    ctx.globalAlpha = 1;
    ctx.setTransform(unit, 0, 0, unit, 0, 0);
    for (let x = 0; x < BRANCH.width; x += STRIP) {
      const out = 1 - x / BRANCH.width; // from the trunk to the tips
      const lift = still ? 0 : out * out * (5 + 7 * windAt(t - out * 0.5) + 4 * sin(t * 1.1 - out * 2.2)) + out * (1 + sin(t * 2.7 - out * 7)) * windAt(t);
      const width = min(STRIP + 1, BRANCH.width - x); // one more, to hide the seam
      ctx.drawImage(branch, x * size, 0, width * size, branch.naturalHeight, left + x, -max(0, lift), width, BRANCH.height);
    }

    for (const leaf of leaves) {
      if (leaf.age < 0) continue;
      const grow = min(1, leaf.age / 0.8);
      const roll = still ? 1 : 0.62 + 0.38 * cos(clock * 1.5 * leaf.weight + leaf.phase); // it shows its edge as it tumbles
      ctx.setTransform(unit, 0, 0, unit, leaf.x * unit, leaf.y * unit);
      ctx.rotate(leaf.turn);
      ctx.scale(grow, grow * roll);
      ctx.drawImage(sheet, leaf.kind * 64, 0, 64, 64, -32, -32, 64, 64);
    }
  }

  function step(dt: number) {
    clock += dt;
    const wind = windAt(clock);
    for (const leaf of leaves) {
      leaf.age += dt;
      if (leaf.age < 0) continue;
      const swing = clock * 1.3 * leaf.weight + leaf.phase;
      leaf.x -= (16 + 70 * wind + 26 * cos(swing)) * dt;
      leaf.y += (24 * leaf.weight + 13 * sin(swing * 2) - 8 * wind) * dt * min(1, leaf.age);
      leaf.turn += (leaf.spin * (0.4 + wind) + 0.5 * sin(swing)) * dt;
      if (leaf.y > high + 40 || leaf.x < -40) letGo(leaf);
    }
  }

  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    if (last) step(min(0.05, (now - last) / 1000));
    last = now;
    draw();
  }

  // The sun and the clouds are moved by the browser itself. The clouds draw back from the sun, never over it.
  const layer = (name: string) => scene.querySelector(`[data-layer="${name}"]`)!;
  const drift = { duration: 17000, direction: "alternate", easing: "ease-in-out", iterations: Infinity } as const;
  const moves = calm.matches
    ? []
    : [
        layer("sun").animate({ translate: ["0 55%", "0 0"] }, { duration: 5200, easing: "cubic-bezier(.16,.7,.25,1)", fill: "backwards" }),
        layer("sun").animate({ filter: ["brightness(1)", "brightness(1.07)"] }, { ...drift, duration: 4500, delay: 5200 }),
        layer("cloud-left").animate({ scale: ["1 1", "0.965 0.985"] }, drift),
        layer("cloud-right").animate({ scale: ["0.97 0.988", "1 1"] }, { ...drift, duration: 21000 }),
      ];

  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    const going = ready && visible && !calm.matches;
    for (const move of moves) {
      if (calm.matches) move.cancel();
      else if (move.playState === "finished") continue;
      else if (going) move.play();
      else move.pause();
    }
    if (going) raf = requestAnimationFrame(loop);
    else draw();
  }
  function size() {
    const width = scene.clientWidth,
      height = scene.clientHeight;
    if (!width || !height) return;
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if the branch looks soft.
    const ratio = min(devicePixelRatio || 1, 2, sqrt(5000000 / (width * height)));
    canvas.width = ceil(width * ratio);
    canvas.height = ceil(height * ratio);
    const css = max(width / W, min(height / H, width / NARROW));
    const before = [wide, high];
    unit = css * ratio;
    wide = width / css;
    high = height / css;
    if (!leaves.length) scatter();
    else for (const leaf of leaves) Object.assign(leaf, { x: leaf.x + wide - before[0], y: (leaf.y * high) / before[1] });
    draw();
  }

  let stopped = false;
  Promise.all([branch.decode(), sheet.decode()]).then(
    () => {
      if (stopped) return;
      ready = true;
      canvas.animate({ opacity: [0, 1] }, 500);
      play();
    },
    () => {}, // a picture is missing: the land stays
  );
  calm.addEventListener("change", play);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(scene);
  const resized = new ResizeObserver(size);
  resized.observe(scene);

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    calm.removeEventListener("change", play);
    seen.disconnect();
    resized.disconnect();
    for (const move of moves) move.cancel();
    canvas.remove();
  };
}
