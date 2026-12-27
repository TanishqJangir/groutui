"use client";

import { useEffect, useRef, type ReactNode } from "react";

const PAPER = [244, 244, 242];
// The shade at each depth, in cells below the line where the colour is purest: 1 is white, 0 the colour itself, -1 black.
const RAMP: [depth: number, shade: number][] = [
  [-3, 0.84],
  [-2, 0.68],
  [-1, 0.47],
  [-0.4, 0.22],
  [0.2, 0],
  [1, -0.15],
  [2, -0.32],
  [3, -0.48],
  [4, -0.62],
  [5, -0.79],
  [6, -0.87],
  [7.5, -0.91],
];
const ROWS = 44;
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="200" height="200" filter="url(#n)"/></svg>',
)}")`;

// A valley of square pixels: clean paper at the top, coloured slopes at the sides and near black at the foot.
// The cells shimmer slowly. Anything inside sits on top.
export function PixelValley({
  color = "#3369d4",
  speed = 2,
  className = "h-96",
  children,
}: {
  color?: string;
  speed?: number;
  className?: string;
  children?: ReactNode;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const valley = useRef<ReturnType<typeof mountValley>>(null);

  useEffect(() => {
    valley.current = mountValley(canvasRef.current!);
    return () => valley.current?.stop();
  }, []);
  useEffect(() => valley.current?.show(color, speed), [color, speed]);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#f4f4f2] ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <canvas ref={canvasRef} className="absolute top-0 left-1/2 h-full max-w-none -translate-x-1/2 [image-rendering:pixelated]" />
        <div className="absolute inset-0 opacity-25 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      </div>
      {children}
    </div>
  );
}

const { abs, ceil, max, min, sin, imul } = Math;
const clamp = (v: number) => max(0, min(1, v));

// 0 to 1, and always the same for the same cell, so a resize does not reshuffle the picture.
function hash(x: number, y: number, seed: number) {
  let n = imul(x, 374761393) + imul(y, 668265263) + imul(seed, 1274126177);
  n = imul(n ^ (n >>> 13), 1274126177);
  n = imul(n ^ (n >>> 15), 1597334677);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function mix(a: number[], b: number[], by: number) {
  return a.map((v, i) => v + (b[i] - v) * by);
}

function shadeAt(depth: number) {
  const next = RAMP.findIndex(([at]) => at > depth);
  if (next === 0) return RAMP[0][1];
  if (next < 0) return RAMP[RAMP.length - 1][1];
  const [from, a] = RAMP[next - 1];
  const [to, b] = RAMP[next];
  return a + ((b - a) * (depth - from)) / (to - from);
}

function mountValley(canvas: HTMLCanvasElement) {
  const root = canvas.parentElement!;
  const ctx = canvas.getContext("2d")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let ink = [0, 0, 0],
    pace = 0,
    time = 0,
    last = 0,
    raf = 0,
    visible = false;

  const shaded = (shade: number) => mix(ink, shade > 0 ? [255, 255, 255] : [0, 0, 0], abs(shade));

  // One canvas pixel for each cell; the browser scales them up into squares.
  function draw() {
    const cols = canvas.width;
    const pale = shaded(0.89);
    const image = ctx.createImageData(cols, ROWS);
    for (let col = 0; col < cols; col++) {
      const x = col - (cols - 1) / 2; // from the middle, so a wider page only adds cells at the sides
      const side = abs((2 * x) / cols) ** 1.4;
      const line = ROWS * (0.835 - 0.25 * side) + 0.5 * sin(x * 0.16 + time * 0.35);
      for (let row = 0; row < ROWS; row++) {
        // Each cell swings at its own pace.
        const swing = (seed: number) => sin(time * (0.3 + 0.5 * hash(x * 2, row, seed)) + 6.283 * hash(x * 2, row, seed + 1));
        const depth = (row + 0.5 - line) / (1 + 0.85 * side) + 0.5 * swing(1);
        let colour = PAPER;
        if (depth > -3) {
          // A few cells are missing where the colour begins.
          const hole = depth < -1.3 ? clamp((hash(x * 2, row, 5) + 0.06 * swing(6) - 0.84) * 25) : 0;
          colour = mix(shaded(shadeAt(depth)), PAPER, hole);
        } else if (depth > -10) {
          // Loose pale cells, fewer the higher they are.
          const chance = 0.85 * (1 + (depth + 3) / 7) ** 1.4;
          colour = mix(PAPER, pale, clamp((chance - hash(x * 2, row, 8) + 0.08 * swing(9)) * 8));
        }
        image.data.set([...colour, 255], (row * cols + col) * 4);
      }
    }
    ctx.putImageData(image, 0, 0);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    // The shimmer is slow, so 30 pictures a second are plenty.
    if (last && now - last < 32) return;
    if (last) time += min(0.1, (now - last) / 1000) * pace;
    last = now;
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    if (visible && !calm.matches && pace) raf = requestAnimationFrame(loop);
    else draw();
  }
  function size() {
    const cell = root.clientHeight / ROWS;
    if (!cell) return;
    const cols = ceil(root.clientWidth / cell);
    canvas.width = cols;
    canvas.height = ROWS;
    canvas.style.width = `${cols * cell}px`;
    draw();
  }

  calm.addEventListener("change", play);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(root);
  const resized = new ResizeObserver(size);
  resized.observe(root);

  return {
    // `color` is "#rrggbb".
    show(color: string, speed: number) {
      ink = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
      pace = speed;
      size();
      play();
    },
    stop() {
      cancelAnimationFrame(raf);
      calm.removeEventListener("change", play);
      seen.disconnect();
      resized.disconnect();
    },
  };
}
