"use client";

import { useEffect, useRef, type ReactNode } from "react";

const PLACE = "/demo/flock-home";

// By day the light comes in low from the left. By night it is the moon that does the same.
const DAY = {
  sky: ["#bfd8df", "#dfe5da", "#f1edde"],
  wool: ["#fffdf6", "#d3d6c9"],
  shaded: ["#dbe4dc", "#95aea6"],
  black: ["#5b5550", "#2b2a2c"],
  coat: "#23211f",
  skin: "#3a3431",
  shadow: "rgb(16 58 46 / .34)",
};
const NIGHT: typeof DAY = {
  sky: ["#0a1530", "#1c3152", "#395878"],
  wool: ["#e6f1f8", "#94b0c8"],
  shaded: ["#94afc6", "#52708d"],
  black: ["#3c4a5e", "#161f2d"],
  coat: "#101a2a",
  skin: "#121b29",
  shadow: "rgb(3 10 22 / .45)",
};

// A flock on its way home. It winds down through soft green hills in one long white line, with a dog that keeps an eye
// on it and runs along the flock to wherever your cursor is. On a dark page the moon is out. Your page goes inside it.
export function FlockHome({ sheep = 460, className = "min-h-[36rem]", children }: { sheep?: number; className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountFlock(sceneRef.current!, sheep), [sheep]);

  const sky = DAY.sky.map((day, i) => `light-dark(${day}, ${NIGHT.sky[i]})`);
  return (
    <div className={`relative isolate w-full overflow-clip text-[light-dark(#17281f,#f2f7fa)] ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Stays in the window while a long page scrolls over it. --skyline is where the hills begin. */}
        <div
          ref={sceneRef}
          style={{ background: `linear-gradient(${sky[0]}, ${sky[1]} calc(var(--skyline, 40%) * .62), ${sky[2]} var(--skyline, 40%))` }}
          className="sticky top-0 h-full max-h-dvh overflow-hidden"
        />
      </div>
      {children}
    </div>
  );
}

const { abs, cos, floor, hypot, max, min, PI, round, sin, sqrt } = Math;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (t: number) => min(1, max(0, t));

// The hills are a picture, 2.56 times as wide as it is high. It is the lower part of a view that also has the sky, and
// lengths on the trail are in heights of that view.
const VIEW = 1.6,
  SKYLINE = 0.405,
  PICTURE_TOP = 0.375;

// One step of the trail: across from the middle and down, the size of a metre there, where a metre to the side takes
// you, how far the trail runs across our view (-1 to 1), how much sun it gets, and how much haze lies in front.
type Step = [x: number, y: number, metre: number, sideX: number, sideY: number, across: number, sun: number, haze: number];
const STEP = 6; // metres
const PACE = 1.7; // metres a second
const LONG = 3.5; // a sheep, in metres. Larger than life, so that you can tell what it is.

// Sprites: each kind of animal in rows, seen from 9 sides and in 4 strides.
const SIDES = 9,
  STRIDES = 4,
  KINDS = 6; // white, white in the shade, black, black in the shade, dog, dog in the shade
const CELL = 112;

function paintSprites(look: typeof DAY) {
  const sheet = document.createElement("canvas");
  sheet.width = CELL * SIDES * STRIDES;
  sheet.height = CELL * KINDS;
  const c = sheet.getContext("2d")!;
  const oval = (x: number, y: number, rx: number, ry: number, turn = 0) => {
    c.beginPath();
    c.ellipse(x, y, rx, ry, turn, 0, PI * 2);
    c.fill();
  };
  for (let kind = 0; kind < KINDS; kind++)
    for (let i = 0; i < SIDES * STRIDES; i++) {
      const across = (floor(i / STRIDES) / (SIDES - 1)) * 2 - 1;
      const facing = sqrt(1 - across * across);
      const swing = sin(((i % STRIDES) / STRIDES) * PI * 2);
      const dog = kind > 3,
        dim = kind % 2 === 1;
      c.save();
      // One unit is the length of the animal, from where it stands.
      c.translate((i % (SIDES * STRIDES)) * CELL + CELL * 0.42, kind * CELL + CELL * 0.84);
      c.scale(CELL * 0.6, CELL * 0.6);
      if (!dim) {
        c.fillStyle = look.shadow;
        oval(0.34, 0.0, 0.62, 0.075, 0.03);
      }
      const fleece = kind < 2 ? (dim ? look.shaded : look.wool) : look.black;
      const half = dog ? 0.12 + 0.24 * abs(across) : 0.29 + 0.15 * abs(across);
      c.strokeStyle = dog ? look.coat : look.skin;
      c.lineCap = "round";
      c.lineWidth = dog ? 0.06 : 0.065;
      for (const [end, side] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const x = end * (half - 0.1) * abs(across) + side * 0.12 * facing;
        c.beginPath();
        c.moveTo(x, -0.3);
        c.lineTo(x + end * side * swing * (dog ? 0.2 : 0.08) * (abs(across) + 0.15), -max(0, end * side * swing * facing) * 0.07);
        c.stroke();
      }
      if (dog) {
        // A collie: black, with a white collar, chest and tip of the tail.
        c.fillStyle = look.coat;
        oval(0, -0.36, half, 0.13);
        c.beginPath();
        c.lineWidth = 0.075;
        c.moveTo(-across * half * 0.9, -0.38);
        c.quadraticCurveTo(-across * (half + 0.16), -0.36, -across * (half + 0.24) - 0.05 * swing, -0.5);
        c.stroke();
        c.fillStyle = dim ? look.shaded[0] : look.wool[0];
        oval(across * half * 0.72, -0.38 + 0.03 * facing, 0.115, 0.145);
        oval(-across * (half + 0.24) - 0.05 * swing, -0.5, 0.05, 0.05);
        c.fillStyle = look.coat;
        const x = across * (half + 0.12);
        oval(x, -0.54, 0.1 + 0.03 * abs(across), 0.09);
        oval(x + across * 0.1, -0.51 + facing * 0.04, 0.07, 0.05);
        for (const ear of [-1, 1]) oval(x - across * 0.05 + ear * 0.07 * facing + ear * 0.02, -0.63, 0.035, 0.06, ear * 0.3);
      } else {
        const wool = c.createLinearGradient(-0.3, -0.78, 0.24, -0.2);
        wool.addColorStop(0.2, fleece[0]);
        wool.addColorStop(1, fleece[1]);
        c.fillStyle = wool;
        oval(0, -0.47, half, 0.25);
        for (let puff = 0; puff < 11; puff++) {
          const turn = (puff / 11) * PI * 2 + kind;
          oval(cos(turn) * (half - 0.05), -0.47 + sin(turn) * 0.2, 0.095 + 0.02 * sin(puff * 5), 0.095);
        }
        // The head hangs lower as it comes towards us.
        const x = across * (half + 0.05),
          y = -0.6 + 0.1 * facing;
        c.fillStyle = look.skin;
        for (const ear of [-1, 1]) oval(x + ear * (0.05 + 0.08 * facing) - across * 0.04, y - 0.04, 0.075, 0.032, ear * 0.35);
        oval(x + across * 0.03, y + 0.03, 0.085, 0.125, -across * 0.55);
        c.fillStyle = fleece[0];
        oval(x - across * 0.04, y - 0.09, 0.09, 0.06);
      }
      c.restore();
    }
  // Smaller copies, so that sheep far away stay soft instead of sparkling.
  const sheets = [sheet];
  for (let n = 0; n < 3; n++) {
    const half = document.createElement("canvas");
    half.width = sheets[n].width / 2;
    half.height = sheets[n].height / 2;
    half.getContext("2d")!.drawImage(sheets[n], 0, 0, half.width, half.height);
    sheets.push(half);
  }
  return sheets;
}

function mountFlock(scene: HTMLDivElement, count: number) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const pen = canvas.getContext("2d")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const { signal } = events;
  const hills: Partial<Record<"day" | "night", HTMLImageElement>> = {};
  let trail: Step[] = [];
  let sprites: HTMLCanvasElement[] = [];
  let dark: boolean | undefined;
  let ratio = 1,
    view = 0, // the height of the view, and where its top and middle are, in canvas pixels
    top = 0,
    middle = 0;
  let time = 0,
    last = 0,
    raf = 0,
    visible = false;

  // The same flock every time. They walk in loose bunches.
  let seed = 7;
  const luck = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const flock = Array.from({ length: max(0, round(count)) }, (_, i) => {
    const at = i / count;
    return {
      at: at + 0.011 * sin(at * 58) + 0.006 * sin(at * 131) + (luck() - 0.5) * 0.006,
      side: (luck() + luck() - 1) * 5.4,
      size: 0.88 + luck() * 0.24,
      beat: luck() * 9,
      black: i % 97 === 40,
      s: 0,
      push: 0,
    };
  });
  const dog = { s: 610, side: 9, speed: 0, wantS: 610, wantSide: 9, beat: 0, called: -99 };

  const stepAt = (s: number, part: number) => {
    const i = min(trail.length - 2, max(0, floor(s / STEP)));
    return mix(trail[i][part], trail[i + 1][part], s / STEP - i);
  };
  function drawAnimal(s: number, side: number, size: number, stride: number, kind: number, across: number, fade: number) {
    const metre = stepAt(s, 2) * view;
    const x = middle + (stepAt(s, 0) + stepAt(s, 3) * side) * view,
      y = top + (stepAt(s, 1) + stepAt(s, 4) * side) * view;
    const cell = (size * metre) / 0.6;
    if (x < -cell || x > canvas.width + cell || y > canvas.height + cell) return;
    const facing = round((min(1, max(-1, across)) + 1) * 0.5 * (SIDES - 1));
    const level = cell > CELL * 0.7 ? 0 : cell > CELL * 0.35 ? 1 : cell > CELL * 0.17 ? 2 : 3;
    const from = CELL / 2 ** level;
    const column = facing * STRIDES + (((floor(stride) % STRIDES) + STRIDES) % STRIDES);
    const sun = stepAt(s, 6);
    const stamp = (row: number, alpha: number) => {
      pen.globalAlpha = alpha;
      pen.drawImage(sprites[level], column * from, row * from, from, from, x - cell * 0.42, y - cell * 0.84, cell, cell);
    };
    const seen = fade * (1 - stepAt(s, 7) * 0.45);
    // The shaded one below, the sunny one over it by as much as the sun reaches.
    if (sun < 0.98) stamp(kind + 1, seen);
    if (sun > 0.02) stamp(kind, seen * sun);
  }

  function draw() {
    if (!trail.length || !sprites.length || !view) return;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    if (dark) {
      pen.fillStyle = "#e8f1f8";
      const low = top + SKYLINE * view;
      for (let i = 0; i < 90; i++) {
        const y = ((i * 0.7548777) % 1) * low;
        const spark = 0.5 + 0.5 * sin(time * (0.5 + (i % 7) * 0.13) + i * 2.4);
        pen.globalAlpha = (0.25 + 0.55 * spark * ((i % 5) / 4)) * (1 - y / low);
        const size = (0.7 + (i % 3) * 0.35) * ratio;
        pen.fillRect(((i * 0.5698403) % 1) * canvas.width, y, size, size);
      }
    }
    const length = (trail.length - 1) * STEP;
    for (const one of flock) one.s = (((one.at + (time * PACE) / length) % 1) + 1) % 1 * length;
    flock.sort((a, b) => a.s - b.s);
    let dogDrawn = false;
    const drawDog = () => {
      dogDrawn = true;
      // It looks where it runs: down the trail, or back up.
      const across = stepAt(dog.s, 5) * (dog.speed < -0.5 ? -1 : 1);
      drawAnimal(dog.s, dog.side, LONG * 1.12, dog.beat, 4, across, 1);
    };
    for (const one of flock) {
      if (!dogDrawn && one.s > dog.s) drawDog();
      const side = one.side + 0.7 * sin(time * 0.23 + one.beat * 5) + one.push;
      const s = one.s + 0.8 * sin(time * 0.31 + one.beat * 3);
      drawAnimal(max(0, s), side, LONG * one.size, time * 4.2 + one.beat, one.black ? 2 : 0, stepAt(one.s, 5), clamp(one.s / 40));
    }
    if (!dogDrawn) drawDog();
    pen.globalAlpha = 1;
  }

  function move(step: number) {
    time += step;
    // Left alone, it trots up and down beside the flock.
    if (time - dog.called > 6) {
      const length = (trail.length - 1) * STEP;
      dog.wantS = length * (0.67 + 0.13 * sin(time * 0.09));
      dog.wantSide = 9;
    }
    const gap = dog.wantS - dog.s;
    const pace = max(-85, min(85, gap * 1.3)); // quick, as it has a long way to go
    dog.speed += (pace - dog.speed) * (1 - Math.exp(-step * 5));
    dog.s = max(0, dog.s + dog.speed * step);
    dog.side += (dog.wantSide - dog.side) * (1 - Math.exp(-step * 2.2));
    dog.beat += step * (3 + min(14, abs(dog.speed) * 0.5));
    // Sheep close to the dog edge over to the far side of the trail.
    for (const one of flock) {
      const near = Math.exp(-(((one.s - dog.s) / 13) ** 2)) * (1 - abs(dog.side) / 24);
      one.push += (-Math.sign(dog.side) * near * 4.2 - one.push) * (1 - Math.exp(-step * 2.5));
    }
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    move(last ? min(0.1, (now - last) / 1000) : 0);
    last = now;
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    if (trail.length && visible && !calm.matches) raf = requestAnimationFrame(loop);
    else draw();
  }

  function size() {
    const W = scene.clientWidth,
      H = scene.clientHeight;
    if (!W || !H) return;
    // The hills cover the width and lie along the foot. On a tall page there is more sky above them, and on a very wide
    // one the foot is cut off, so that the skyline stays below your headline.
    const high = max(W / VIEW, H * 0.86);
    const up = max(H - high, H * 0.42 - high * SKYLINE);
    ratio = min(devicePixelRatio || 1, 2);
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    view = high * ratio;
    top = up * ratio;
    middle = (W * ratio) / 2;
    scene.style.setProperty("--skyline", `${up + high * SKYLINE}px`);
    for (const picture of Object.values(hills)) lay(picture, W, high, up);
    draw();
  }
  function lay(picture: HTMLImageElement, W: number, high: number, up: number) {
    picture.style.width = `${high * VIEW}px`;
    picture.style.left = `${(W - high * VIEW) / 2}px`;
    picture.style.top = `${up + high * PICTURE_TOP}px`;
  }
  function light() {
    const scheme = getComputedStyle(scene).colorScheme;
    const now = scheme.includes("dark") && (!scheme.includes("light") || matchMedia("(prefers-color-scheme: dark)").matches);
    if (now === dark) return;
    dark = now;
    sprites = paintSprites(now ? NIGHT : DAY);
    const name = now ? "night" : "day";
    if (!hills[name]) {
      const picture = new Image();
      picture.alt = "";
      picture.style.cssText = "position:absolute;max-width:none;height:auto;aspect-ratio:2.56;opacity:0;transition:opacity .6s ease-out";
      picture.src = `${PLACE}/${name}.webp`;
      hills[name] = picture;
      scene.insertBefore(picture, canvas);
      picture.decode().then(show, () => console.error(`FlockHome: no picture at ${picture.src}`));
    }
    show();
    size();
  }
  function show() {
    for (const [name, picture] of Object.entries(hills))
      picture.style.opacity = picture.complete && (name === "night") === dark ? "1" : "0";
  }

  // The dog goes to the part of the trail that is nearest to the cursor.
  addEventListener(
    "pointermove",
    (event) => {
      if (!visible || !trail.length || calm.matches) return;
      const box = canvas.getBoundingClientRect();
      const x = ((event.clientX - box.left) * ratio - middle) / view,
        y = ((event.clientY - box.top) * ratio - top) / view;
      if (y < SKYLINE) return;
      let best = 0,
        close = Infinity;
      trail.forEach((step, i) => {
        const away = hypot(step[0] - x, (step[1] - y) * 1.3);
        if (away < close && step[1] < (canvas.height - top) / view) [best, close] = [i, away];
      });
      dog.wantS = best * STEP;
      const [atX, atY, , sideX, sideY] = trail[best];
      dog.wantSide = (x - atX) * sideX + (y - atY) * sideY < 0 ? -9 : 9;
      dog.called = time;
    },
    { signal, passive: true },
  );
  calm.addEventListener("change", play, { signal });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", light, { signal });
  // Theme switches set one of these on <html>.
  const theme = new MutationObserver(light);
  theme.observe(document.documentElement, { attributeFilter: ["class", "style", "data-theme"] });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(scene);
  const resized = new ResizeObserver(size);
  resized.observe(scene);
  scene.append(canvas);
  light();
  fetch(`${PLACE}/trail.json`, { signal })
    .then((answer) => (answer.ok ? answer.json() : Promise.reject(new Error(`FlockHome: no trail at ${PLACE}/trail.json`))))
    .then(
      (steps: Step[]) => {
        trail = steps;
        play();
      },
      (error) => signal.aborted || console.error(error),
    );

  return () => {
    cancelAnimationFrame(raf);
    events.abort();
    theme.disconnect();
    seen.disconnect();
    resized.disconnect();
    scene.replaceChildren();
  };
}
