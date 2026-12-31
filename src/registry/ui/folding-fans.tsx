"use client";

import { useEffect, useRef, type ReactNode } from "react";

const papers = ["#d8262c", "light-dark(#6a0f2e, #7a1236)", "light-dark(#fff3ee, #f7b3c2)", "#f58a1f"];

// A wall of pleated paper fans, laid over one another like scales. They snap shut and open again with another print on
// them, one after the next. Behind your words the fans are blank paper.
export function FoldingFans({
  ground = "light-dark(#f8c8d1, #3b0a22)",
  colors = papers,
  size = 220,
  className = "min-h-[36rem]",
  children,
}: {
  ground?: string;
  colors?: string[];
  size?: number;
  className?: string;
  children?: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const wallRef = useRef<ReturnType<typeof fanWall>>(undefined);
  const paints = colors.join("|");

  useEffect(() => {
    const wall = fanWall(rootRef.current!, rootRef.current!.querySelector("canvas")!, size);
    wallRef.current = wall;
    return () => wall.stop();
  }, [size]);
  useEffect(() => wallRef.current?.dye(paints.split("|")), [paints, ground, size]);

  return (
    <div ref={rootRef} style={{ backgroundColor: ground }} className={`relative isolate w-full overflow-clip ${className}`}>
      <canvas aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full" />
      {children}
    </div>
  );
}

const { ceil, cos, hypot, max, min, PI, random, round, sin, sqrt } = Math;

// What is printed on a fan, from the rim in: how far out a band reaches, its colour, and the colour of every other pleat.
const PRINTS: [reach: number, colour: number, other?: number][][] = [
  [[1, 2], [0.93, 0], [0.62, 2], [0.56, 0], [0.3, 1]], // red with white lines
  [[1, 1], [0.93, 2, 0], [0.42, 1]], // rays
  [[1, 2], [0.95, 1], [0.6, 3], [0.34, 1]], // a low sun
  [[1, 0], [0.93, 2], [0.7, 0], [0.42, 2], [0.3, 0]], // white with red bands
];
const FACES = 26; // two to a pleat; an odd number of pleats, so that both ends match
const REST = 9; // seconds between one wave of fans and the next
const REACH = 950; // pixels a wave travels in a second
const TIME = 1.05; // seconds a fan takes to shut and open
const SHUT = 0.36; // how far into that it is shut
const STEPS = 64; // ways a fan is drawn between shut and open, close enough together to look smooth
const QUIET = 18; // pixels of blank paper round the words
const EDGE = 18; // room for the shadow round a fan

type Fan = {
  x: number;
  y: number; // where the sticks meet
  row: number;
  print: number;
  plain: boolean;
  time: number; // from 0 through SHUT to 1, which is open and at rest
  wait: number; // seconds until a wave gets here
};

function fanWall(root: HTMLElement, canvas: HTMLCanvasElement, wanted: number) {
  const ctx = canvas.getContext("2d")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let fans: Fan[] = [];
  let R = 0,
    ratio = 1,
    rest = REST,
    ground = "",
    given: string[] = [],
    paints: string[] = [];
  let raf = 0,
    last = 0,
    visible = false,
    under: Fan | undefined;
  // Fans with the same print, as far open, are all alike: each is drawn once and stamped. A wall in full motion
  // would otherwise be thousands of shapes a frame.
  const stamps = new Map<number, HTMLCanvasElement>();

  function lay() {
    const W = root.clientWidth,
      H = root.clientHeight;
    if (!W || !H) return;
    // Whole fans across, and at least two and a half on a phone.
    const across = max(1, round(W / min(wanted, W / 2.5)));
    R = W / across / 2;
    const old = fans;
    fans = [];
    for (let row = 0; row * R * 0.5 < H + R; row++)
      for (let i = 0; i < across + (row % 2); i++)
        fans.push({ x: (2 * i + 1 - (row % 2)) * R, y: row * R * 0.5, row, print: row, plain: false, time: calm.matches ? 1 : SHUT, wait: 0 });
    if (!old.length) wave(W / 2, H, true);
    else fans.forEach((fan, i) => Object.assign(fan, old.length === fans.length ? { print: old[i].print, time: old[i].time, wait: old[i].wait } : { time: 1 }));
    // shortcut: one canvas for the whole page, so it gets softer on a page over about 5 screens long
    ratio = min(devicePixelRatio || 1, 2, sqrt(16e6 / (W * H)), 16000 / H);
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    under = undefined;
    stamps.clear();
    clear();
  }

  // Sends the change out from a point. A wave already on its way to a fan still gets there, or quick presses would
  // keep putting off the far ones.
  function wave(x: number, y: number, all = false) {
    rest = REST;
    for (const fan of fans) if (all || !fan.plain) fan.wait = min(fan.wait > 0 ? fan.wait : Infinity, 0.01 + hypot(fan.x - x, fan.y - y) / REACH);
  }

  // The fan you see at a point. Lower rows lie over the ones above.
  const at = (x: number, y: number) => fans.findLast((fan) => y <= fan.y && hypot(x - fan.x, y - fan.y) <= R);

  // Finds the words and pictures and puts blank fans behind them.
  function clear() {
    if (!R) return;
    const box = root.getBoundingClientRect();
    for (const fan of fans) fan.plain = false;
    const keep = (rect: DOMRect) => {
      if (!rect.width || !rect.height) return;
      const w = rect.width + 2 * QUIET,
        h = rect.height + 2 * QUIET;
      const m = ceil(w / (R / 5)),
        n = ceil(h / (R / 5));
      for (let i = 0; i <= m; i++)
        for (let j = 0; j <= n; j++) {
          const fan = at(rect.left - box.left - QUIET + (w * i) / m, rect.top - box.top - QUIET + (h * j) / n);
          if (fan) fan.plain = true;
        }
    };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node instanceof Element) {
        if (node.matches("img, video, svg, input, button")) keep(node.getBoundingClientRect());
      } else if (node.textContent!.trim()) {
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) keep(rect);
      }
    }
    paint();
  }

  function paint() {
    if (!R || !paints.length) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, root.clientWidth, root.clientHeight);
    for (const fan of fans) {
      const print = fan.plain ? -1 : fan.print % PRINTS.length;
      const step = fan.time === 1 ? STEPS : round(spread(fan.time) * STEPS);
      const half = side(step);
      ctx.drawImage(stamp(print, step), fan.x - half, fan.y - R - EDGE, 2 * half, R + 2 * EDGE);
    }
  }

  // How far a fan reaches to either side, with its shadow. A shut one needs only a narrow stamp.
  const side = (step: number) => R * sin(min(1, step / STEPS) * (PI / 2)) + EDGE;

  function stamp(print: number, step: number) {
    const key = print * 2 * STEPS + step;
    let made = stamps.get(key);
    if (!made) {
      made = document.createElement("canvas");
      made.width = ceil(2 * side(step) * ratio);
      made.height = ceil((R + 2 * EDGE) * ratio);
      const pen = made.getContext("2d")!;
      pen.scale(made.width / (2 * side(step)), made.height / (R + 2 * EDGE));
      pen.translate(side(step), R + EDGE);
      draw(pen, print, step / STEPS);
      stamps.set(key, made);
    }
    return made;
  }

  // One fan, standing on the origin. `open` is 1 for a half circle.
  function draw(pen: CanvasRenderingContext2D, print: number, open: number) {
    const corner = (i: number, r: number) => {
      const angle = -PI / 2 + ((2 * i) / FACES - 1) * (PI / 2) * open;
      // Every other fold is further away, which gives the rim its teeth. Both are over 1, to close the gap under the fan above.
      const far = r * (i % 2 ? 1.03 : 1.01);
      return [cos(angle) * far, sin(angle) * far] as const;
    };
    const whole = (r: number) => {
      pen.beginPath();
      pen.moveTo(0, 0);
      for (let i = 0; i <= FACES; i++) pen.lineTo(...corner(i, r));
      pen.fill();
    };
    const faces = (r: number, pick: (i: number) => boolean) => {
      pen.beginPath();
      for (let i = 0; i < FACES; i++)
        if (pick(i)) {
          pen.moveTo(0, 0);
          pen.lineTo(...corner(i, r));
          pen.lineTo(...corner(i + 1, r));
        }
      pen.fill();
    };
    const blank = print < 0;
    pen.fillStyle = `rgb(30 0 12 / ${blank ? 0.018 : 0.06})`;
    for (const out of [10, 7, 4, 2]) whole(R + out);
    if (blank) {
      pen.fillStyle = ground;
      whole(R);
    } else
      for (const [reach, colour, other] of PRINTS[print]) {
        pen.fillStyle = paints[colour % paints.length];
        whole(R * reach);
        if (other === undefined) continue;
        pen.fillStyle = paints[other % paints.length];
        faces(R * reach, (i) => (i >> 1) % 2 === 1);
      }
    // One side of each pleat is in the light. The further it is folded, the more it shows.
    const deep = (blank ? 0.3 : 1) * (1 + 1.4 * max(0, 1 - open));
    pen.fillStyle = `rgb(30 0 12 / ${0.13 * deep})`;
    faces(R, (i) => i % 2 === 1);
    pen.fillStyle = `rgb(255 255 255 / ${0.07 * deep})`;
    faces(R, (i) => i % 2 === 0);
  }

  // Shuts softly, then opens with a flick that goes a hair too far.
  function spread(time: number) {
    if (time < SHUT) {
      const t = time / SHUT;
      return 1 - 0.95 * t * t * (3 - 2 * t);
    }
    const t = (time - SHUT) / (1 - SHUT) - 1;
    return 0.05 + 0.95 * (1 + 1.9 * t ** 3 + 0.9 * t ** 2);
  }

  function frame(now: number) {
    const step = min(0.04, max(0, now - last) / 1000);
    last = now;
    let busy = false;
    for (const fan of fans) {
      if (fan.wait > 0) {
        const shut = fan.time === SHUT; // as they all are before the first wave
        fan.wait -= step;
        if (shut && fan.wait > 0) continue;
        if (!shut && fan.wait <= 0) {
          if (fan.time === 1) fan.time = 0;
          else fan.wait = 0.001; // still moving, so it goes again once it is open
        }
      }
      if (fan.time === 1) continue;
      const was = fan.time;
      fan.time = min(1, was + step / TIME);
      if (was < SHUT && fan.time >= SHUT) fan.print++;
      busy = true;
    }
    if (busy) paint();
    else if ((rest -= step) < 0) wave(random() * root.clientWidth, random() < 0.5 ? 0 : root.clientHeight);
    raf = requestAnimationFrame(frame);
  }

  function play() {
    cancelAnimationFrame(raf);
    if (calm.matches) {
      for (const fan of fans) Object.assign(fan, { time: 1, wait: 0 });
      paint();
    } else if (visible) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  function dye(next: string[]) {
    given = next;
    look();
  }
  function look() {
    // The canvas has no text, so its text colour is free to work out what light-dark() comes to.
    // It must not fade there, or the colour read is the one it is leaving.
    canvas.style.transition = "none";
    paints = given.map((colour) => {
      canvas.style.color = colour;
      return getComputedStyle(canvas).color;
    });
    ground = getComputedStyle(root).backgroundColor;
    stamps.clear();
    paint();
  }

  const events = new AbortController();
  const { signal } = events;
  const pointed = (event: MouseEvent) => {
    const box = root.getBoundingClientRect();
    const fan = at(event.clientX - box.left, event.clientY - box.top);
    return fan?.plain ? undefined : fan;
  };
  root.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch" || calm.matches) return;
      const fan = pointed(event);
      if (fan && fan !== under && fan.time === 1) fan.time = 0;
      under = fan;
    },
    { signal, passive: true },
  );
  root.addEventListener("pointerleave", () => (under = undefined), { signal });
  root.addEventListener(
    "click",
    (event) => {
      const fan = pointed(event);
      if (!fan || (event.target as Element).closest("a, button, input, select, textarea, label")) return;
      if (calm.matches) {
        fan.print++;
        paint();
      } else wave(fan.x, fan.y);
    },
    { signal },
  );
  calm.addEventListener("change", play, { signal });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", look, { signal });
  // A page that fades between its themes has the real colour only at the end.
  root.addEventListener("transitionend", (event) => event.target === root && look(), { signal });
  // Theme switches set one of these on <html>.
  const theme = new MutationObserver(look);
  theme.observe(document.documentElement, { attributeFilter: ["class", "style", "data-theme"] });
  // Words that come, go or change get their blank fans too.
  const words = new MutationObserver(clear);
  words.observe(root, { childList: true, characterData: true, subtree: true });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(root);
  const resized = new ResizeObserver(lay);
  resized.observe(root);
  let gone = false;
  document.fonts.ready.then(() => gone || clear());

  const stop = () => {
    gone = true;
    cancelAnimationFrame(raf);
    events.abort();
    theme.disconnect();
    words.disconnect();
    seen.disconnect();
    resized.disconnect();
  };
  return { dye, stop };
}
