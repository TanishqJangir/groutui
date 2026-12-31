"use client";

import { useEffect, useRef } from "react";

const { exp, max, min, sin } = Math;

export type ElasticFooterLink = { label: string; href: string };

// ---------- The letters ----------
// Drawn as lines of one thickness, `s`, so a letter can be any width and height and never looks stretched.
// The line runs from `l` to `r` and from `t` to `b`; `m` is the waist all letters share. Curves are `x` wide, and
// `y` high at full height, `u` above the waist and `d` below it. `e` is how far a loose end goes past its curve.
type Box = Record<"w" | "h" | "s" | "l" | "r" | "t" | "b" | "m" | "x" | "y" | "u" | "d" | "e", number>;
const box = (w: number, h: number, s: number, waist: number): Box => {
  const [l, r, t, b, m] = [s / 2, w - s / 2, s / 2, h - s / 2, h * waist];
  const x = min((r - l) / 2, h * 0.3);
  // Hardly taller than wide, or the inside of a narrow curve comes to a point.
  const tall = x * 1.15;
  return { w, h, s, l, r, t, b, m, x, y: min((b - t) / 2, h * 0.3, tall), u: min((m - t) / 2, tall), d: min((b - m) / 2, tall), e: s * 0.15 };
};
// A quarter of a curve to a point, turning right or left.
const turn = (x: number, y: number, right: 0 | 1, toX: number, toY: number) => `A${x} ${y} 0 0 ${right} ${toX} ${toY}`;
const round = ({ l, r, t, b, x, y }: Box) =>
  `M${l + x} ${t}H${r - x}${turn(x, y, 1, r, t + y)}V${b - y}${turn(x, y, 1, r - x, b)}H${l + x}${turn(x, y, 1, l, b - y)}V${t + y}${turn(x, y, 1, l + x, t)}Z`;
// From the left at the top, round the upper half on the right, and back to the left at the waist.
const bowl = ({ l, r, t, m, x, u }: Box) => `H${r - x}${turn(x, u, 1, r, t + u)}V${m - u}${turn(x, u, 1, r - x, m)}H${l}`;
// From the waist round the lower half on the right, to the bottom.
const belly = ({ r, b, m, x, d }: Box) => `H${r - x}${turn(x, d, 1, r, m + d)}V${b - d}${turn(x, d, 1, r - x, b)}`;
const leg = ({ h, r, m, x, d }: Box) => `M${r - x} ${m}${turn(x, d, 1, r, m + d)}V${h}`;
const arch = ({ h, l, r, t, x, y }: Box) => `M${l} ${h}V${t}H${r - x}${turn(x, y, 1, r, t + y)}V${h}`;

const glyphs: Record<string, (b: Box) => string> = {
  A: ({ h, l, r, t, m, x, y }) => `M${l} ${h}V${t + y}${turn(x, y, 1, l + x, t)}H${r - x}${turn(x, y, 1, r, t + y)}V${h}M${l} ${m}H${r}`,
  B: (b) => `M${b.l} ${b.m}V${b.t}${bowl(b)}V${b.b}H${b.r - b.x}${turn(b.x, b.d, 0, b.r, b.b - b.d)}V${b.m + b.d}${turn(b.x, b.d, 0, b.r - b.x, b.m)}`,
  C: ({ l, r, t, b, x, y, e }) =>
    `M${r} ${t + y + e}V${t + y}${turn(x, y, 0, r - x, t)}H${l + x}${turn(x, y, 0, l, t + y)}V${b - y}${turn(x, y, 0, l + x, b)}H${r - x}${turn(x, y, 0, r, b - y)}V${b - y - e}`,
  D: ({ l, r, t, b, x, y }) => `M${l} ${t}H${r - x}${turn(x, y, 1, r, t + y)}V${b - y}${turn(x, y, 1, r - x, b)}H${l}Z`,
  E: ({ w, l, t, b, m }) => `M${w} ${t}H${l}V${b}H${w}M${l} ${m}H${w * 0.88}`,
  F: ({ w, h, l, t, m }) => `M${w} ${t}H${l}V${h}M${l} ${m}H${w * 0.88}`,
  G: ({ w, s, l, r, t, b, m, x, y, e }) =>
    `M${r} ${t + y + e}V${t + y}${turn(x, y, 0, r - x, t)}H${l + x}${turn(x, y, 0, l, t + y)}V${b - y}${turn(x, y, 0, l + x, b)}H${r - x}${turn(x, y, 0, r, b - y)}V${min(max(m, t + y + s * 1.2), b - y)}H${w * 0.54}`,
  H: ({ h, l, r, m }) => `M${l} 0V${h}M${r} 0V${h}M${l} ${m}H${r}`,
  // A plain stem until there is room for its feet.
  I: ({ w, h, t, b }) => `M0 ${t}H${w}M0 ${b}H${w}M${w / 2} 0V${h}`,
  J: ({ l, r, b, x, y, e }) => `M${r} 0V${b - y}${turn(x, y, 1, r - x, b)}H${l + x}${turn(x, y, 1, l, b - y)}V${b - y - e}`,
  K: (b) => `M${b.l} 0V${b.h}M${b.r} 0V${b.m - b.u}${turn(b.x, b.u, 1, b.r - b.x, b.m)}H${b.l}${leg(b)}`,
  L: ({ w, l, b }) => `M${l} 0V${b}H${w}`,
  M: (b) => `${arch(b)}M${b.w / 2} ${b.t}V${b.h * 0.72}`,
  N: arch,
  O: round,
  P: (b) => `M${b.l} ${b.h}V${b.t}${bowl(b)}`,
  Q: (b) => `${round(b)}M${b.w / 2} ${b.b}H${b.w}`,
  R: (b) => `M${b.l} ${b.h}V${b.t}${bowl(b)}${leg(b)}`,
  S: ({ l, r, t, b, m, x, u, d }) =>
    `M${r} ${t + u}${turn(x, u, 0, r - x, t)}H${l + x}${turn(x, u, 0, l, t + u)}V${m - u}${turn(x, u, 0, l + x, m)}H${r - x}${turn(x, d, 1, r, m + d)}V${b - d}${turn(x, d, 1, r - x, b)}H${l + x}${turn(x, d, 1, l, b - d)}`,
  T: ({ w, h, t }) => `M0 ${t}H${w}M${w / 2} ${t}V${h}`,
  U: ({ l, r, b, x, y }) => `M${l} 0V${b - y}${turn(x, y, 0, l + x, b)}H${r - x}${turn(x, y, 0, r, b - y)}V0`,
  // The corner reaches further down than the line, by more the narrower it is.
  V: ({ w, h, s, l, r }) => `M${l} 0V${h * 0.35}L${w / 2} ${h - (s / 2) * Math.hypot(1, (h * 0.5) / (w / 2 - l))}L${r} ${h * 0.35}V0`,
  W: ({ w, h, l, r, b, x, y }) => `M${l} 0V${b}H${r - x}${turn(x, y, 0, r, b - y)}V0M${w / 2} ${h * 0.28}V${b}`,
  X: ({ h, l, r, m, x, u, d }) =>
    `M${l} 0V${m - u}${turn(x, u, 0, l + x, m)}H${r - x}${turn(x, u, 0, r, m - u)}V0M${l} ${h}V${m + d}${turn(x, d, 1, l + x, m)}H${r - x}${turn(x, d, 1, r, m + d)}V${h}`,
  Y: ({ w, h, l, r, m, x, u }) => `M${l} 0V${m - u}${turn(x, u, 0, l + x, m)}H${r - x}${turn(x, u, 0, r, m - u)}V0M${w / 2} ${m}V${h}`,
  Z: ({ w, s, t, b }) => `M0 ${t}H${w}M${w - s * 0.65} ${t}L${s * 0.65} ${b}M0 ${b}H${w}`,
  0: round,
  1: ({ w, h, t, b }) => `M0 ${t}H${w / 2}M${w / 2} 0V${h}M0 ${b}H${w}`,
  2: ({ w, l, r, t, b, m, x, u, d }) =>
    `M0 ${t}H${r - x}${turn(x, u, 1, r, t + u)}V${m - u}${turn(x, u, 1, r - x, m)}H${l + x}${turn(x, d, 0, l, m + d)}V${b}H${w}`,
  3: (b) => `M0 ${b.t}${bowl(b)}M${b.l} ${b.m}${belly(b)}H0`,
  4: ({ h, l, r, m }) => `M${l} 0V${m}H${r}M${r} 0V${h}`,
  5: (b) => `M${b.w} ${b.t}H${b.l}V${b.m}${belly(b)}H0`,
  6: (b) => `M${b.w} ${b.t}H${b.l + b.x}${turn(b.x, b.y, 0, b.l, b.t + b.y)}V${b.b - b.d}${turn(b.x, b.d, 0, b.l + b.x, b.b)}H${b.r - b.x}${turn(b.x, b.d, 0, b.r, b.b - b.d)}V${b.m + b.d}${turn(b.x, b.d, 0, b.r - b.x, b.m)}H${b.l}`,
  7: ({ h, r, t }) => `M0 ${t}H${r}V${h}`,
  8: (b) => `${round({ ...b, b: b.m, y: b.u })}${round({ ...b, t: b.m, y: b.d })}`,
  9: (b) => `M0 ${b.b}H${b.r - b.x}${turn(b.x, b.y, 0, b.r, b.b - b.y)}V${b.t + b.u}${turn(b.x, b.u, 0, b.r - b.x, b.t)}H${b.l + b.x}${turn(b.x, b.u, 0, b.l, b.t + b.u)}V${b.m - b.u}${turn(b.x, b.u, 0, b.l + b.x, b.m)}H${b.r}`,
  "-": ({ w, m }) => `M0 ${m}H${w}`,
  ".": ({ w, b }) => `M0 ${b}H${w}`,
};

// How narrow each may get, in thicknesses of the line.
const least = (letter: string) => (letter === "I" || letter === "." ? 1 : letter === "-" ? 1.3 : letter === "M" || letter === "W" ? 3.9 : 2.35);

// The letters it can draw, each with whether a space comes before it.
const read = (name: string) => {
  const letters: { letter: string; apart: boolean }[] = [];
  let apart = false;
  // Accents come off their letters.
  for (const letter of name.normalize("NFD").toUpperCase()) {
    if (letter === " ") apart = letters.length > 0;
    else if (glyphs[letter]) {
      letters.push({ letter, apart });
      apart = false;
    }
  }
  return letters;
};
type Letters = ReturnType<typeof read>;

const GAP = 0.32;
const SPACE = 0.75;

// Lays the letters edge to edge over the full width: `open` says how much of the spare room each one takes.
function lay(letters: Letters, width: number, height: number, open: number[], rise: number[], waist: number) {
  const units = letters.reduce((sum, { letter, apart }) => sum + least(letter) + (apart ? SPACE : 0), GAP * (letters.length - 1));
  // Three quarters of the row at the most, so there is always room to open.
  const s = min(height * 0.19, (width * 0.75) / units);
  const share = letters.map(({ letter }, i) => (letter === "." ? 0 : letter === "I" ? max(open[i] - 0.12, 0) * 4.4 : 1 + max(open[i], -0.2) * 3.4));
  // A name of nothing but thin letters has no one to give the room to.
  const all = share.reduce((a, b) => a + b, 0) || 1;
  let x = 0;
  return letters.map(({ letter, apart }, i) => {
    if (apart) x += s * SPACE;
    const w = least(letter) * s + ((width - units * s) * share[i]) / all;
    const h = max(height * rise[i], s * 3.2);
    const at = `translate(${x} ${height - h})`;
    x += w + s * GAP;
    return { d: glyphs[letter](box(w, h, s, waist)), at, s };
  });
}

// ---------- The motion ----------

type Spring = { at: number; speed: number };
const pull = (spring: Spring, to: number, stiff: number, damp: number, step: number) => {
  spring.speed += ((to - spring.at) * stiff - spring.speed * damp) * step;
  spring.at += spring.speed * step;
};

// The name in letters that share one row: a slow wave opens them in turn, and the cursor opens those it is over.
function ElasticWord({ name, accent }: { name: string; accent: string }) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = ref.current!;
    const letters = read(name);
    const last = letters.length - 1;
    const paths = [...svg.querySelectorAll("path")];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const open = letters.map((): Spring => ({ at: 0, speed: 0 }));
    const rise = letters.map((): Spring => ({ at: still ? 1 : 0, speed: 0 }));
    const waist: Spring = { at: 0.54, speed: 0 };
    let size = { width: 0, height: 0 };
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;
    let before = 0;
    let time = 0;

    const draw = () => {
      if (!size.width) return;
      lay(letters, size.width, size.height, open.map((o) => o.at), rise.map((r) => r.at), min(max(waist.at, 0.4), 0.64)).forEach(({ d, at, s }, i) => {
        paths[i].setAttribute("d", d);
        paths[i].setAttribute("transform", at);
        paths[i].setAttribute("stroke-width", `${s}`);
        paths[i].style.setProperty("--warm", `${min(max(open[i].at * 1.4, 0), 1) * 100}%`);
      });
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const passed = min((now - before) / 1000, 0.05);
      before = now;
      time += passed;
      // Which letter is open, as a place along the row, so it glides from one to the next.
      const focus = pointer ? pointer.x * letters.length - 0.5 : last / 2 - (last / 2 + 0.6) * Math.cos(time * 0.55);
      // The wave waits until the letters stand.
      const reach = pointer ? 1 : 0.72 * min(max((time - 1.3) / 1.5, 0), 1);
      // Two short steps keep the springs steady when frames are late.
      for (let n = 0; n < 2; n++) {
        letters.forEach((_, i) => {
          pull(open[i], reach * exp(-((i - focus) ** 2) / 0.9), 70, 11, passed / 2);
          if (time > i * 0.09) pull(rise[i], 1, 95, 12.5, passed / 2);
        });
        pull(waist, pointer ? pointer.y : 0.54 + 0.05 * sin(time * 0.8), 60, 11, passed / 2);
      }
      draw();
    };

    const sizes = new ResizeObserver(() => {
      size = { width: svg.clientWidth, height: svg.clientHeight };
      if (!size.width) return;
      svg.setAttribute("viewBox", `0 0 ${size.width} ${size.height}`);
      draw();
    });
    sizes.observe(svg);

    const view = new IntersectionObserver(([{ isIntersecting }]) => {
      cancelAnimationFrame(frame);
      if (!isIntersecting) return;
      before = performance.now();
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.25 });

    const move = (event: PointerEvent) => {
      const box = svg.getBoundingClientRect();
      pointer = { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
    };
    const leave = () => {
      pointer = null;
    };
    if (!still) {
      view.observe(svg);
      svg.addEventListener("pointermove", move);
      svg.addEventListener("pointerdown", move);
      svg.addEventListener("pointerleave", leave);
      svg.addEventListener("pointercancel", leave);
    }
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      view.disconnect();
      svg.removeEventListener("pointermove", move);
      svg.removeEventListener("pointerdown", move);
      svg.removeEventListener("pointerleave", leave);
      svg.removeEventListener("pointercancel", leave);
    };
  }, [name]);

  const letters = read(name);
  const rest = lay(letters, 1304, 340, letters.map(() => 0), letters.map(() => 1), 0.54);
  return (
    <svg ref={ref} viewBox="0 0 1304 340" preserveAspectRatio="none" aria-hidden="true" fill="none" strokeMiterlimit={20} className="block h-[clamp(7.5rem,26cqw,24rem)] w-full overflow-visible">
      {/* So the gaps between the letters feel the cursor too. */}
      <rect width="100%" height="100%" pointerEvents="all" />
      {rest.map(({ d, at, s }, i) => (
        <path
          key={`${name}${i}`}
          d={d}
          transform={at}
          strokeWidth={s}
          style={{ stroke: `color-mix(in oklab, ${accent} var(--warm, 0%), currentColor)` }}
        />
      ))}
    </svg>
  );
}

// ---------- The footer ----------

/** Your links, and your name in letters as wide as the page that stretch to make room for one another. */
export function ElasticFooter({
  name,
  tagline,
  columns,
  note,
  accent = "light-dark(#ec5a29, #ff8a5c)",
  className = "",
}: {
  name: string;
  tagline?: string;
  columns: ElasticFooterLink[][];
  note?: string;
  accent?: string;
  className?: string;
}) {
  return (
    <footer className={`@container flex w-full flex-col bg-[light-dark(#fcfcfd,#09090a)] text-[light-dark(#111113,#f1f1f2)] ${className}`}>
      <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col px-5 pt-14 pb-8 @2xl:px-8 @5xl:px-12 @5xl:pt-20 @5xl:pb-10">
        <div className="grid gap-y-12 @5xl:grid-cols-2">
          <p className="max-w-[20ch] text-2xl leading-[1.2] font-medium tracking-[-0.03em] text-balance @5xl:text-[1.75rem]">{tagline}</p>
          <nav aria-label="Footer" className="grid auto-cols-fr grid-flow-col text-[15px]">
            {columns.map((links, i) => (
              <ul key={i} className="-my-1.5">
                {links.map(({ label, href }) => (
                  <li key={label}>
                    <a
                      href={href}
                      className="inline-block rounded-sm py-1.5 text-[light-dark(#67676e,#96969e)] transition-colors hover:text-[light-dark(#111113,#f1f1f2)] focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            ))}
          </nav>
        </div>
        <div className="mt-auto pt-16 @5xl:pt-24">
          <ElasticWord name={name} accent={accent} />
          {note && <p className="mt-6 text-sm text-[light-dark(#67676e,#96969e)]">{note}</p>}
        </div>
      </div>
    </footer>
  );
}
