"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createSilk, type Sewn } from "./silk";
import { BEAK, cos, GOLD, HEIGHT, hypot, max, min, PART, sew, sin, smooth, sqrt, STRIDE, type Picture } from "./stitches";

// A magpie, stitched in silk, has found the loose end of the sun. It pulls the gold thread out, loop by loop, and winds it
// into a nest. When the sun is gone it is night, and the nest glows. Then the thread runs back and the sun is whole again.
// Anything inside sits on top.
export function LooseThread({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => mountThread(boxRef.current!), []);

  return (
    <div ref={boxRef} className={`relative isolate w-full overflow-hidden bg-[#8a2131] ${className}`}>
      <div
        data-scene
        role="img"
        aria-label="An embroidered magpie pulls the gold thread out of a stitched sun to build its nest"
        className="pointer-events-none absolute inset-0 -z-10"
      />
      {children}
    </div>
  );
}

const { exp } = Math;
const START = 0.14; // how much of the sun is already pulled out when the scene opens
const KNOTS = 40; // points along the loose thread
const TICK = 1 / 120; // seconds in one step of the thread

type Act = "pull" | "sleep" | "return" | "rest";

// What happens: how much thread is out, and what the bird does about it.
function createStory() {
  let act: Act = "rest", since = 0, wait = 1.6, tug = -1, from = START, pulls = 0;
  const now = { out: START, body: 0, head: 0, tail: 0, lift: 0, eye: 1, taut: 0 };
  let blink = 2, peek = 0;

  function pull() {
    if (act !== "pull" || tug >= 0) return;
    tug = 0;
    from = now.out;
    pulls++;
  }
  function turnTo(next: Act) {
    act = next;
    since = 0;
    from = now.out;
  }

  return {
    now,
    // Someone else touched the thread: hold on to it. Asleep, it only opens an eye.
    startle() {
      if (act === "sleep") peek = 1.3;
      if (act === "rest" && since > 0.3) turnTo("pull");
      wait = 0;
      pull();
    },
    step(dt: number, look: number) {
      since += dt;
      let body = 0, head = look, tail = 0, lift = 0, eye = 1, taut = 0, speed = 7;
      if (act === "rest") {
        head -= 0.05;
        if (since > 2.6) turnTo("pull");
      } else if (act === "pull") {
        if (tug < 0) {
          wait -= dt;
          // Between two pulls it looks at its work, now one way, now the other.
          head += pulls % 3 === 1 ? 0.13 : -0.07;
          if (now.out >= 1) turnTo("sleep");
          else if (wait <= 0) pull();
        } else {
          tug += dt;
          if (tug < 0.42) {
            // Reaches out for a fresh hold.
            body = -0.12;
            head = -0.16;
            tail = -0.1;
            speed = 9;
          } else if (tug < 1.15) {
            // Heaves, with its whole weight.
            body = 0.17;
            head = 0.2;
            tail = 0.26;
            taut = 1;
            speed = 15;
            now.out = min(1, from + 0.0745 * smooth(0.46, 1.1, tug));
          } else if (tug > 1.5) {
            tug = -1;
            wait = 0.7 + 1.5 * ((pulls * 0.618) % 1);
          }
        }
      } else if (act === "sleep") {
        const deep = smooth(0.6, 3.4, since);
        body = -0.05 * deep;
        head = -0.3 * deep;
        tail = 0.05 * deep;
        lift = 15 * deep;
        peek -= dt;
        eye = peek > 0 ? 0.6 : 1 - smooth(1.4, 3, since);
        speed = 2.4;
        if (since > 15) turnTo("return");
      } else {
        // The thread runs away, and there is nothing to be done but watch it go.
        now.out = from + (START - from) * smooth(0.5, 11, since);
        body = -0.07 + 0.012 * sin(since * 31) * smooth(11, 8, since);
        head = -0.14;
        tail = 0.16 * smooth(1.6, 0.4, since);
        taut = 0.55;
        speed = 10;
        if (since > 12) turnTo("rest");
      }
      blink -= dt;
      if (blink < 0.14 && act !== "sleep") eye = 0;
      if (blink < 0) blink = 2.2 + 3.1 * ((since * 7.3) % 1);
      const ease = 1 - exp(-speed * dt);
      now.body += (body - now.body) * ease;
      now.head += (head - now.head) * ease;
      now.tail += (tail - now.tail) * (1 - exp(-speed * 0.6 * dt));
      now.lift += (lift - now.lift) * ease;
      now.eye += (eye - now.eye) * (1 - exp(-(act === "sleep" ? (peek > 0 ? 14 : 3) : 32) * dt));
      now.taut += (taut - now.taut) * (1 - exp(-12 * dt));
    },
  };
}

// The loose thread: points that fall, held together, with one end at the sun and the other in the beak.
function createString() {
  const at = new Float32Array(KNOTS * 2), was = new Float32Array(KNOTS * 2);
  return {
    at,
    lay(x0: number, y0: number, x1: number, y1: number) {
      for (let i = 0; i < KNOTS; i++) {
        const t = i / (KNOTS - 1);
        was[i * 2] = at[i * 2] = x0 + (x1 - x0) * t;
        was[i * 2 + 1] = at[i * 2 + 1] = y0 + (y1 - y0) * t + 240 * t * (1 - t);
      }
    },
    step(x0: number, y0: number, x1: number, y1: number, slack: number) {
      for (let i = 2; i < KNOTS * 2 - 2; i++) {
        const v = (at[i] - was[i]) * 0.992;
        was[i] = at[i];
        at[i] += v + (i % 2 ? 900 * TICK * TICK : 0);
      }
      const link = (hypot(x1 - x0, y1 - y0) * slack) / (KNOTS - 1);
      for (let pass = 0; pass < 24; pass++) {
        at[0] = x0;
        at[1] = y0;
        at[KNOTS * 2 - 2] = x1;
        at[KNOTS * 2 - 1] = y1;
        for (let i = 0; i < KNOTS * 2 - 2; i += 2) {
          const dx = at[i + 2] - at[i], dy = at[i + 3] - at[i + 1], long = hypot(dx, dy) || 1, pull = ((long - link) / long) * 0.5;
          at[i] += dx * pull;
          at[i + 1] += dy * pull;
          at[i + 2] -= dx * pull;
          at[i + 3] -= dy * pull;
        }
      }
    },
    // Caught by something that passes: it takes on part of that speed. Gives back how hard it was caught.
    pluck(x0: number, y0: number, x1: number, y1: number) {
      const dx = x1 - x0, dy = y1 - y0, long = dx * dx + dy * dy;
      let force = 0;
      if (!long) return 0;
      for (let i = 2; i < KNOTS * 2 - 2; i += 2) {
        const t = min(1, max(0, ((at[i] - x0) * dx + (at[i + 1] - y0) * dy) / long));
        const near = exp(-((at[i] - x0 - dx * t) ** 2 + (at[i + 1] - y0 - dy * t) ** 2) / 420);
        if (near < 0.05) continue;
        const reach = min(1, 26 / sqrt(long)) * near * 0.3;
        was[i] -= dx * reach;
        was[i + 1] -= dy * reach;
        force += near * min(26, sqrt(long));
      }
      return force;
    },
  };
}

// Runs the scene on a canvas of its own. Without WebGL 2 the plain cloth colour stays.
function mountThread(box: HTMLDivElement) {
  const holder = box.querySelector<HTMLDivElement>("[data-scene]")!;
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  holder.append(canvas);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const story = createStory(), string = createString();
  const SEGMENTS = KNOTS - 1 + 10;
  const loose = new Float32Array(SEGMENTS * STRIDE);
  const pointer = { x: 0, y: 0, lastX: 0, lastY: 0, over: false };
  const lamp: [number, number, number] = [0, 0, 0];

  let silk: ReturnType<typeof createSilk>, picture: Picture | undefined;
  let sewn: Record<"back" | "hills" | "gold" | "branch" | "nestBack" | "nestFront" | "magpie" | "wing" | "string", Sewn> | undefined;
  let time = 0, last = 0, raf = 0, behind = 0, visible = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  // Where the beak is, for the way the bird stands now. The shader turns the stitches the same way.
  function beak() {
    const { bird } = picture!, { body, head, lift } = story.now;
    const turn = (x: number, y: number, ox: number, oy: number, by: number) =>
      [ox + (x - ox) * cos(by) - (y - oy) * sin(by), oy + (x - ox) * sin(by) + (y - oy) * cos(by)] as const;
    const [hx, hy] = turn(BEAK[0], BEAK[1], -58, -132, head), [x, y] = turn(hx, hy, 0, -6, body);
    return [bird.x + x * bird.size, bird.y + (y + lift) * bird.size] as const;
  }
  const ends = () => [...picture!.spiral(picture!.total * (1 - story.now.out)), ...beak()] as [number, number, number, number];
  const slack = () => 1.16 - 0.15 * story.now.taut;

  function settle() {
    string.lay(...ends());
    for (let i = 0; i < 400; i++) string.step(...ends(), slack());
  }

  function build() {
    const { clientWidth: W, clientHeight: H } = holder;
    if (!silk || !W || !H) return;
    const width = Math.round((HEIGHT * min(4.5, max(0.3, W / H))) / 2) * 2;
    if (picture?.width === width && sewn) return;
    if (sewn) Object.values(sewn).forEach(silk.unpick);
    picture = sew(width);
    sewn = {
      back: silk.sew(picture.back.list),
      hills: silk.sew(picture.hills.list),
      gold: silk.sew(picture.gold.list),
      branch: silk.sew(picture.branch.list),
      nestBack: silk.sew(picture.nest.back.list),
      nestFront: silk.sew(picture.nest.front.list),
      magpie: silk.sew(picture.magpie.list),
      wing: silk.sew(picture.wing.list),
      string: silk.sew(loose, true),
    };
    silk.size(width);
    [lamp[0], lamp[1], lamp[2]] = rest();
    settle();
  }

  // How many stitches this much thread is enough for.
  function enough(needs: number[], thread: number) {
    let low = 0, high = needs.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (needs[middle] <= thread) low = middle + 1;
      else high = middle;
    }
    return low;
  }

  const rest = () => [picture!.width * (0.42 + 0.16 * sin(time * 0.19)), -160 + 60 * sin(time * 0.13), 620] as [number, number, number];

  function lace() {
    const { total, wind, goldWidth, bird } = picture!, { at } = string;
    const [bx, by] = beak(), [nx, ny] = wind(total * story.now.out);
    let along = 0;
    const put = (i: number, x0: number, y0: number, x1: number, y1: number) => {
      const long = hypot(x1 - x0, y1 - y0) || 1, over = 0.9 / long;
      loose.set([x0, y0, x1 + (x1 - x0) * over, y1 + (y1 - y0) * over, goldWidth * 1.05, 0, along, 0, ...GOLD.colour, GOLD.gloss, ...GOLD.shine, PART.raised, 0, 0, 0, 0], i * STRIDE);
      along += long;
    };
    for (let i = 0; i < KNOTS - 1; i++) put(i, at[i * 2], at[i * 2 + 1], at[i * 2 + 2], at[i * 2 + 3]);
    // From the beak down to the nest, hanging in front of the breast.
    const curve = (t: number) => {
      const cx = bx + 26 * bird.size, cy = max(by, ny) + 34 * bird.size;
      return [bx * (1 - t) ** 2 + 2 * cx * t * (1 - t) + nx * t * t, by * (1 - t) ** 2 + 2 * cy * t * (1 - t) + ny * t * t];
    };
    for (let i = 0; i < 10; i++) {
      const [x0, y0] = curve(i / 10), [x1, y1] = curve((i + 1) / 10);
      put(KNOTS - 1 + i, x0, y0, x1, y1);
    }
  }

  function draw() {
    if (!silk || !picture || !sewn || !canvas.width) return;
    const { bird, sun, total, goldEnds, nest } = picture, { now } = story;
    lace();
    silk.resew(sewn.string, loose);
    sewn.gold.count = enough(goldEnds, total * (1 - now.out));
    sewn.nestBack.count = enough(nest.backEnds, total * now.out);
    sewn.nestFront.count = enough(nest.frontEnds, total * now.out);
    const left = 1 - now.out, night = smooth(0.45, 1, now.out);
    silk.draw(
      [sewn.back, sewn.hills],
      sewn.gold,
      [sewn.branch, sewn.nestBack, sewn.magpie, sewn.nestFront, sewn.wing, sewn.string],
      time,
      {
        lamp,
        night,
        sun: [sun.x, sun.y, 0.42 * sqrt(left)],
        nest: [bird.x, bird.y + 14 * bird.size, now.out * (0.14 + 0.95 * night) * (1 + 0.05 * sin(time * 1.7) * night)],
      },
      { ...bird, body: now.body, head: now.head, tail: now.tail, lift: now.lift, breath: sin(time * (night > 0.9 ? 1.5 : 2.6)), eye: now.eye },
    );
  }

  function advance(dt: number) {
    time += dt;
    // The cursor carries the lamp, so the shine moves over the silk. Nothing else follows it.
    const still = rest(), ease = 1 - exp(-2.6 * dt);
    const goal = pointer.over ? [still[0] * 0.25 + pointer.x * 0.75, still[1] * 0.4 + (pointer.y - 260) * 0.6, 520] : still;
    for (let i = 0; i < 3; i++) lamp[i] += (goal[i] - lamp[i]) * ease;

    // The bird keeps an eye on a cursor that comes close.
    const [bx, by] = beak();
    const near = pointer.over ? exp(-((pointer.x - bx) ** 2 + (pointer.y - by) ** 2) / 90000) : 0;
    const look = near * max(-0.16, min(0.24, (by - pointer.y) * 0.0012));
    if (pointer.over && string.pluck(pointer.lastX, pointer.lastY, pointer.x, pointer.y) > 34) story.startle();
    pointer.lastX = pointer.x;
    pointer.lastY = pointer.y;
    behind += dt;
    while (behind >= TICK) {
      behind -= TICK;
      story.step(TICK, look);
      string.step(...ends(), slack());
    }
  }

  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    if (!sewn) return;
    if (last) advance(min(0.05, (now - last) / 1000));
    last = now;
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    if (calm.matches) draw();
    else if (visible) raf = requestAnimationFrame(loop);
  }

  function size() {
    const { clientWidth: W, clientHeight: H } = holder;
    if (!W || !H) return;
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it once the cloth is drawn less often than every frame.
    const ratio = min(devicePixelRatio || 1, 2, sqrt(3600000 / (W * H)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    // The old picture stretches a little until the drag ends.
    clearTimeout(timer);
    if (!sewn) build();
    else timer = setTimeout(() => {
      build();
      draw();
    }, 120);
    draw();
  }

  function start() {
    sewn = undefined;
    silk = createSilk(canvas);
    // An empty canvas would be black.
    canvas.hidden = !silk;
    size();
    play();
  }

  const events = new AbortController();
  const { signal } = events;
  function touch(event: PointerEvent) {
    if (!picture) return;
    const { left, top, width, height } = box.getBoundingClientRect();
    pointer.x = ((event.clientX - left) / width) * picture.width;
    pointer.y = ((event.clientY - top) / height) * HEIGHT;
    if (!pointer.over) {
      pointer.lastX = pointer.x;
      pointer.lastY = pointer.y;
    }
    pointer.over = true;
  }
  const leave = () => (pointer.over = false);
  // On the box, not the canvas, so it also answers through whatever is on top.
  box.addEventListener("pointermove", touch, { signal, passive: true });
  box.addEventListener("pointerdown", touch, { signal, passive: true });
  for (const end of ["pointerleave", "pointercancel"]) box.addEventListener(end, leave, { signal });
  box.addEventListener("pointerup", (event) => event.pointerType !== "mouse" && leave(), { signal });
  calm.addEventListener("change", play, { signal });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    silk = undefined;
    sewn = undefined;
  }, { signal });
  canvas.addEventListener("webglcontextrestored", start, { signal });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(box);
  const resized = new ResizeObserver(size);
  start();
  resized.observe(holder);

  return () => {
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    events.abort();
    seen.disconnect();
    resized.disconnect();
    // Browsers allow only a few contexts at once: hand this one back.
    silk?.gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
}
