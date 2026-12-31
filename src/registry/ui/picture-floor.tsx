"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// How the floor lies: tipped away from you, then turned, in degrees.
const TIP = 54;
const TURN = -24;
const PERSPECTIVE = 1300;
const GAP = 16;
// Pictures are 2:3.
const TALL = 1.5;

const rad = Math.PI / 180;
const [sinTip, cosTip] = [Math.sin(TIP * rad), Math.cos(TIP * rad)];
const [sinTurn, cosTurn] = [Math.sin(TURN * rad), Math.cos(TURN * rad)];

// The place on the floor behind a point on the screen, both measured from the middle.
function toFloor(x: number, y: number): [number, number] {
  const far = (y * PERSPECTIVE) / (PERSPECTIVE * cosTip + y * sinTip);
  const side = (x * (PERSPECTIVE - far * sinTip)) / PERSPECTIVE;
  return [side * cosTurn + far * sinTurn, far * cosTurn - side * sinTurn];
}

// And back: where a place on the floor is seen.
function toScreen(u: number, v: number): [number, number] {
  const side = u * cosTurn - v * sinTurn;
  const far = u * sinTurn + v * cosTurn;
  const scale = PERSPECTIVE / (PERSPECTIVE - far * sinTip);
  return [side * scale, far * cosTip * scale];
}

const sharesFactor = (a: number, b: number): boolean => (b ? sharesFactor(b, a % b) : a > 1);

type Floor = { columns: number; rows: number; left: number; top: number; width: number; height: number };

export function PictureFloor({
  images,
  speed = 22,
  size = 150,
  swell = 0.3,
  className = "h-[600px]",
}: {
  images: { src: string; alt: string }[];
  speed?: number;
  size?: number;
  swell?: number;
  className?: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const floorRef = useRef<HTMLDivElement>(null);
  const [floor, setFloor] = useState<Floor>();
  // Kept between runs, so changing a prop does not make the belts jump.
  const run = useRef(0);

  const across = size + GAP;
  const along = size * TALL + GAP;

  // As many belts and pictures as it takes to cover what can be seen.
  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) => {
      const { width, height } = contentRect;
      if (!width || !height) return;
      const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => toFloor((x * width) / 2, (y * height) / 2));
      const us = corners.map(([u]) => u);
      const vs = corners.map(([, v]) => v);
      const [left, top] = [Math.min(...us), Math.min(...vs)];
      setFloor({
        columns: Math.ceil((Math.max(...us) - left) / across) + 1,
        // One more to come in while another leaves, and one below, whose top leans into view.
        rows: Math.ceil((Math.max(...vs) - top) / along) + 2,
        left,
        top,
        width,
        height,
      });
    });
    observer.observe(boxRef.current!);
    return () => observer.disconnect();
  }, [across, along]);

  useEffect(() => {
    if (!floor) return;
    const box = boxRef.current!;
    const places = [...floorRef.current!.children] as HTMLElement[];
    const pictures = places.map((place) => place.lastElementChild as HTMLElement);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { rows, left, top, width, height } = floor;
    const length = rows * along;
    // How far each picture stands up: 0 lies on the floor, 1 faces you.
    const up = new Float32Array(places.length);
    const pace = new Float32Array(places.length);
    const shown = new Float32Array(places.length).fill(-1);
    let pointer: [number, number] | null = null;
    let flow = 1;
    let frame = 0;
    let before = performance.now();

    const draw = (now: number) => {
      const step = Math.min((now - before) / 1000, 1 / 30);
      before = now;
      // The belts come to a stop under the cursor, so a picture can be looked at.
      flow += ((pointer ? 0 : 1) - flow) * (1 - Math.exp(-5 * step));
      if (!still) run.current += speed * flow * step;
      const at = pointer && toFloor(...pointer);

      for (let i = 0; i < places.length; i++) {
        const column = Math.floor(i / rows);
        const way = column % 2 ? -1 : 1;
        const u = left + (column + 0.5) * across;
        const started = ((i % rows) + (column % 2) / 2) * along + run.current * way;
        const v = top - along + (((started % length) + length) % length) + along / 2;

        const [x, y] = toScreen(u, v);
        const seen = Math.abs(x) < width / 2 + along * 1.4 && Math.abs(y) < height / 2 + along * 1.4;
        places[i].style.visibility = seen ? "" : "hidden";

        // A swell that crosses the floor now and then.
        let goal = still ? 0 : swell * Math.max(0, Math.sin((u * 0.8 + v) / 300 - now / 1400)) ** 4;
        if (at) {
          const du = Math.abs(at[0] - u) / across;
          const dv = Math.abs(at[1] - v) / along;
          // Those in front lean less, so they do not hide the one that stands.
          const lean = toScreen(at[0], at[1])[1] < y ? 0.12 : 0.45;
          goal = du <= 0.5 && dv <= 0.5 ? 1 : Math.max(goal, lean * Math.exp(-1.6 * (du * du + dv * dv)));
        }
        if (still) up[i] = goal;
        else {
          pace[i] += ((goal - up[i]) * 110 - pace[i] * 15) * step;
          up[i] += pace[i] * step;
        }

        if (!seen) continue;
        places[i].style.transform = `translate3d(${u - size / 2}px, ${v - (size * TALL) / 2}px, 0)`;
        if (Math.abs(up[i] - shown[i]) < 0.0005) continue;
        shown[i] = up[i];
        // Covered by a picture that lies flat. Left out then, as every layer less makes the page scroll smoother.
        (places[i].firstElementChild as HTMLElement).style.visibility = Math.abs(up[i]) < 0.002 ? "hidden" : "";
        // Undoing the turn and the tip of the floor is what makes it face you.
        pictures[i].style.transform = `translateZ(${1 + Math.max(0, up[i]) * 24}px) rotateZ(${-TURN * up[i]}deg) rotateX(${-TIP * up[i]}deg)`;
      }
      frame = still ? 0 : requestAnimationFrame(draw);
    };
    const start = () => {
      if (frame) return;
      before = performance.now();
      frame = requestAnimationFrame(draw);
    };

    const move = (event: PointerEvent) => {
      const bounds = box.getBoundingClientRect();
      // The box may be drawn at another size than it is laid out at.
      pointer = [
        ((event.clientX - bounds.left) / bounds.width - 0.5) * width,
        ((event.clientY - bounds.top) / bounds.height - 0.5) * height,
      ];
      if (still) start();
    };
    const leave = () => {
      pointer = null;
      if (still) start();
    };

    // It rests while it is off the screen.
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) return start();
      cancelAnimationFrame(frame);
      frame = 0;
    });
    watch.observe(box);
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerdown", move);
    box.addEventListener("pointerleave", leave);
    box.addEventListener("pointercancel", leave);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerdown", move);
      box.removeEventListener("pointerleave", leave);
      box.removeEventListener("pointercancel", leave);
    };
  }, [floor, speed, size, swell, across, along]);

  const { columns, rows } = floor ?? { columns: 0, rows: 0 };
  // Each belt starts about a third further into the list, by a step that shares no factor with its
  // length: every picture gets its turn, and the same one never lies close by.
  let step = Math.max(1, Math.floor(images.length * 0.3));
  while (sharesFactor(step, images.length)) step++;
  const laid = Array.from({ length: images.length ? columns * rows : 0 }, (_, i) =>
    (Math.floor(i / rows) * step + (i % rows)) % images.length,
  );

  return (
    <div
      ref={boxRef}
      className={cn("relative overflow-hidden", className)}
      style={{
        perspective: PERSPECTIVE,
        maskImage: "linear-gradient(transparent, #000 28%, #000 88%, transparent)",
      }}
    >
      <div
        ref={floorRef}
        className="absolute top-1/2 left-1/2 transform-3d"
        style={{ transform: `rotateX(${TIP}deg) rotateZ(${TURN}deg)` }}
      >
        {laid.map((n, i) => (
          <div
            key={i}
            className="pointer-events-none absolute transform-3d"
            style={{ width: size, height: size * TALL }}
          >
            {/* The mark a picture leaves on the floor when it stands up. */}
            <div className="absolute inset-0 rounded-lg bg-foreground/10" />
            {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
            <img
              src={images[n].src}
              // Said once, however often it is laid.
              alt={laid.indexOf(n) === i ? images[n].alt : ""}
              draggable={false}
              className="absolute inset-0 size-full origin-bottom rounded-lg object-cover shadow-lg"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
