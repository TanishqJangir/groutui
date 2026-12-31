"use client";

import { useEffect, useRef, type ReactNode } from "react";

const glazes = ["#f3f5f4", "light-dark(#0e4a3e, #f3b72f)", "#e9532f"];

// A tiled wall. Every tile holds a piece of a shape that only its neighbours complete, so when tiles turn, flowers come
// apart and join into something else. It leaves plain tiles wherever your words are.
export function TurningTiles({
  ground = "light-dark(#f3b72f, #0e4a3e)",
  colors = glazes,
  size = 104,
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
  const wallRef = useRef<ReturnType<typeof tileWall>>(undefined);
  const paints = colors.join("|");

  useEffect(() => {
    const wall = tileWall(rootRef.current!, rootRef.current!.querySelector("canvas")!, size);
    wallRef.current = wall;
    return () => wall.stop();
  }, [size]);
  useEffect(() => wallRef.current?.glaze(paints.split("|")), [paints, ground, size]);

  return (
    <div ref={rootRef} style={{ backgroundColor: ground }} className={`relative isolate w-full overflow-clip ${className}`}>
      <canvas aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full" />
      {children}
    </div>
  );
}

const { abs, ceil, floor, max, min, PI, round, sin, sqrt } = Math;

// Pieces of a pattern on a tile of 10 by 10, drawn for the top left of a square of four.
const PIECES = [
  "M0 0A10 10 0 0 1 10 10A10 10 0 0 1 0 0Z", // a petal
  "M3 0H7A7 7 0 0 1 0 7V3A3 3 0 0 0 3 0ZM10 3V7A3 3 0 0 0 7 10H3A7 7 0 0 1 10 3Z", // two bends
  "M10 0V10H0A10 10 0 0 1 10 0Z", // a quarter of a disc
  "M10 0V4A6 6 0 0 0 4 10H0A10 10 0 0 1 10 0ZM10 7V10H7A3 3 0 0 1 10 7Z", // a quarter of a ring round a dot
];
const REST = 5; // seconds between one wave of turns and the next
const SWEEP = 0.085; // seconds a wave takes to reach the next tile
const QUIET = 26; // pixels kept plain round the words

type Tile = {
  x: number;
  y: number;
  piece: number;
  paint: number;
  tone: number; // no two tiles leave the kiln quite alike
  plain: boolean;
  turn: number; // in quarters
  goal: number;
  speed: number;
  flip: number; // 1 while a new tile is going up, down to 0
};

function tileWall(root: HTMLElement, canvas: HTMLCanvasElement, wanted: number) {
  const ctx = canvas.getContext("2d")!;
  const shapes = PIECES.map((path) => new Path2D(path));
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let tiles: Tile[] = [];
  let columns = 0,
    side = 0,
    ratio = 1,
    ground = "",
    given: string[] = [],
    paints: string[] = [];
  let raf = 0,
    last = 0,
    clock = 0,
    visible = false,
    under: Tile | undefined;

  function lay() {
    const W = root.clientWidth,
      H = root.clientHeight;
    if (!W || !H) return;
    // An even number across, so that no flower is cut in half at the edge.
    columns = 2 * max(2, round(W / min(wanted, W / 5) / 2));
    side = W / columns;
    const old = tiles;
    tiles = Array.from({ length: columns * ceil(H / side) }, (_, i) => {
      const x = i % columns,
        y = floor(i / columns),
        across = floor(x / 2),
        down = floor(y / 2);
      const corner = [0, 1, 3, 2][(x % 2) + (y % 2) * 2];
      const odd = (across + down) % 2;
      return {
        x,
        y,
        piece: odd ? 1 : 0,
        paint: odd ? 1 : down % 2 ? 2 : 0,
        tone: abs(sin(x * 127.1 + y * 311.7) * 43758.5) % 1,
        plain: false,
        turn: corner,
        goal: corner,
        speed: 0,
        flip: 0,
      };
    });
    if (old.length === tiles.length) tiles = old;
    // shortcut: one canvas for the whole page, so it gets softer on a page over about 5 screens long
    ratio = min(devicePixelRatio || 1, 2, sqrt(16e6 / (W * H)), 16000 / H);
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    under = undefined;
    clear();
  }

  // Finds the words and pictures and takes the pattern off the tiles behind them, from the first to the last in each row.
  function clear() {
    if (!side) return;
    const box = root.getBoundingClientRect();
    const rows: [number, number][] = [];
    const keep = (rect: DOMRect) => {
      if (!rect.width || !rect.height) return;
      const left = floor((rect.left - box.left - QUIET) / side),
        right = floor((rect.right - box.left + QUIET) / side);
      for (let y = max(0, floor((rect.top - box.top - QUIET) / side)); y <= (rect.bottom - box.top + QUIET) / side; y++)
        rows[y] = rows[y] ? [min(rows[y][0], left), max(rows[y][1], right)] : [left, right];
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
    for (const tile of tiles) tile.plain = !!rows[tile.y] && tile.x >= rows[tile.y][0] && tile.x <= rows[tile.y][1];
    paint();
  }

  function paint() {
    if (!side || !paints.length) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, root.clientWidth, root.clientHeight);
    // The ones that are turning come off the wall a little, so they go over the rest.
    const moving = (tile: Tile) => tile.flip > 0 || tile.turn !== tile.goal;
    for (const tile of tiles) if (!moving(tile)) draw(tile, 0);
    for (const tile of tiles) if (moving(tile)) draw(tile, max(sin(PI * min(1, abs(tile.goal - tile.turn))), sin(PI * tile.flip)));
  }

  function draw(tile: Tile, lift: number) {
    ctx.save();
    ctx.translate((tile.x + 0.5) * side, (tile.y + 0.5) * side);
    if (lift) {
      // The bare wall it leaves behind.
      ctx.fillStyle = "rgb(0 0 0 / .2)";
      ctx.fillRect(-side / 2, -side / 2, side, side);
      ctx.rotate(((tile.turn - round(tile.goal)) * PI) / 2);
    }
    const scale = (side / 10) * (1 - 0.2 * lift);
    // Halfway through a flip the tile is edge on, and the new one comes round.
    ctx.scale(scale * (tile.flip ? max(0.02, abs(1 - 2 * tile.flip)) : 1), scale);
    ctx.beginPath();
    ctx.rect(-5, -5, 10, 10);
    ctx.fillStyle = ground;
    ctx.fill();
    ctx.fillStyle = `rgb(0 0 0 / ${tile.tone * 0.035})`;
    ctx.fill();
    ctx.lineWidth = 0.09;
    ctx.strokeStyle = "rgb(0 0 0 / .13)";
    ctx.stroke();
    if (!tile.plain) {
      ctx.rotate((round(tile.goal) * PI) / 2);
      ctx.translate(-5, -5);
      ctx.fillStyle = paints[tile.paint % paints.length];
      ctx.fill(shapes[tile.piece]);
    }
    ctx.restore();
  }

  function frame(now: number) {
    const step = min(0.04, (now - last) / 1000 || 0.016);
    last = now;
    const before = clock;
    clock += step;
    let busy = false;
    const longest = (columns + tiles.length / columns) * SWEEP;
    const wave = clock % (REST + longest),
      was = before % (REST + longest);
    for (const tile of tiles) {
      const due = REST + (tile.x + tile.y) * SWEEP;
      if (!tile.plain && was < due && wave >= due) tile.goal++;
      if (tile.turn !== tile.goal) {
        // A spring with a little life in it, so the tile clicks into place.
        tile.speed += ((tile.goal - tile.turn) * 130 - tile.speed * 17) * step;
        tile.turn += tile.speed * step;
        if (abs(tile.goal - tile.turn) < 0.002 && abs(tile.speed) < 0.02) {
          tile.turn = tile.goal;
          tile.speed = 0;
        }
        busy = true;
      }
      if (tile.flip) {
        const half = tile.flip > 0.5;
        tile.flip = max(0, tile.flip - step * 3.2);
        if (half && tile.flip <= 0.5) change(tile);
        busy = true;
      }
    }
    if (busy) paint();
    raf = requestAnimationFrame(frame);
  }
  // The next piece, and the next colour once every piece has been up.
  function change(tile: Tile) {
    tile.piece = (tile.piece + 1) % PIECES.length;
    if (!tile.piece) tile.paint++;
  }

  function play() {
    cancelAnimationFrame(raf);
    if (visible && !calm.matches) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  function glaze(next: string[]) {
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
    paint();
  }

  const events = new AbortController();
  const { signal } = events;
  const at = (event: MouseEvent) => {
    const box = root.getBoundingClientRect();
    const tile = tiles[floor((event.clientX - box.left) / side) + floor((event.clientY - box.top) / side) * columns];
    return tile?.plain ? undefined : tile;
  };
  root.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch" || calm.matches) return;
      const tile = at(event);
      if (tile && tile !== under) tile.goal++;
      under = tile;
    },
    { signal, passive: true },
  );
  root.addEventListener("pointerleave", () => (under = undefined), { signal });
  root.addEventListener(
    "click",
    (event) => {
      const tile = at(event);
      if (!tile || tile.flip || (event.target as Element).closest("a, button, input, select, textarea, label")) return;
      if (calm.matches) {
        change(tile);
        paint();
      } else tile.flip = 1;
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
  // Words that come, go or change get their plain tiles too.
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
  return { glaze, stop };
}
