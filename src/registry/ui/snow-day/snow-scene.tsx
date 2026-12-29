"use client";

import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { SNOW_CONFIG } from "./config";
import { SnowEngine } from "./engine";
import { SnowRenderer } from "./renderer";

// A dark page where snow falls and piles up on a SnowCard and along the bottom. The cursor rolls the snow on the card
// into balls, which can be dragged, thrown and stacked into snowmen.
export function SnowScene({
  snowing = true,
  className = "min-h-dvh",
  children,
}: {
  snowing?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Turned off, the last picture stays on the canvas while it fades out. Turned on, the snow starts afresh.
  useEffect(() => {
    if (snowing) return mountSnow(rootRef.current!, canvasRef.current!);
  }, [snowing]);

  return (
    <div ref={rootRef} className={`relative isolate w-full overflow-clip bg-[#191919] ${className}`}>
      {children}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
        {/* Sticky, so that on a long page the canvas never needs more pixels than the window. */}
        <canvas ref={canvasRef} className={`sticky top-0 block h-full max-h-dvh w-full transition-opacity duration-350 ${snowing ? "" : "opacity-0"}`} />
      </div>
    </div>
  );
}

// The box that snow piles up on. One for each SnowScene.
export function SnowCard(props: ComponentProps<"div">) {
  return <div {...props} data-snow-card="" />;
}

// Where the card is while there is none: too far away for anything to land on it.
const NO_CARD = { left: -1e4, top: -1e4, width: 0, height: 0 };

function mountSnow(root: HTMLElement, canvas: HTMLCanvasElement) {
  const engine = new SnowEngine(SNOW_CONFIG);
  const renderer = new SnowRenderer(canvas, engine);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const { signal } = events;

  let frame = 0;
  let previous = 0;
  let drawn = "";
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const elapsed = previous ? (now - previous) / 1000 : 0;
    previous = now;

    // Measured each frame, so the snow follows the card however the page moves it.
    const box = root.getBoundingClientRect();
    const view = canvas.getBoundingClientRect();
    const card = root.querySelector("[data-snow-card]")?.getBoundingClientRect();
    const dpr = devicePixelRatio;
    const width = Math.round(view.width * dpr);
    const height = Math.round(view.height * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    engine.setSize(box.width, box.height);
    engine.setCard(card ? { left: card.left - box.left, top: card.top - box.top, width: card.width, height: card.height } : NO_CARD);

    const offset = view.top - box.top;
    if (calm.matches) {
      // A still picture with a thin layer of snow, drawn again only when the page changes.
      const scene = [width, height, offset, ...Object.values(engine.pile.rect)].join();
      if (scene === drawn) return;
      drawn = scene;
      engine.pile.fill(0);
      engine.floor.fill(0);
      if (!engine.flakes.length) engine.step(1 / 120);
    } else {
      drawn = "";
      engine.advance(elapsed);
    }
    renderer.draw(offset, dpr);
    const cursor = calm.matches ? "" : engine.cursor();
    if (root.style.cursor !== cursor) root.style.cursor = cursor;
  };

  let holding: number | null = null;
  let swallowClick = false;
  const letGo = () => {
    holding = null;
    engine.release();
  };
  const move = (event: PointerEvent) => {
    if (calm.matches || (holding !== null && event.pointerId !== holding)) return;
    // A resting finger has no hover, so touch only counts while it holds snow.
    if (event.pointerType === "touch" && holding === null) return;
    const box = root.getBoundingClientRect();
    const inside =
      event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (holding === null && !inside) return engine.pointerLeave();
    // Event time, not handling time: on a busy page the two drift and a throw loses its speed.
    const samples = event.getCoalescedEvents?.() ?? [];
    for (const p of samples.length ? samples : [event]) engine.pointerMove(p.clientX - box.left, p.clientY - box.top, p.timeStamp / 1000);
  };
  const press = (event: PointerEvent) => {
    swallowClick = false;
    if (calm.matches || event.button !== 0 || holding !== null) return;
    const box = root.getBoundingClientRect();
    if (!engine.pointerDown(event.clientX - box.left, event.clientY - box.top, event.timeStamp / 1000)) return;
    holding = event.pointerId;
    event.preventDefault();
    event.stopPropagation();
  };
  const lift = (event: PointerEvent) => {
    if (event.pointerId !== holding) return;
    if (event.type === "pointercancel") letGo();
    else engine.pointerUp(event.timeStamp / 1000);
    holding = null;
    swallowClick = true;
    if (event.pointerType === "touch") engine.pointerLeave();
  };
  // Keeps a press on snow from moving focus, selecting text or scrolling.
  const block = (event: Event) => {
    if (holding !== null) event.preventDefault();
  };
  // The click that ends a drag is not meant for the page. Keyboard clicks have no detail.
  const click = (event: MouseEvent) => {
    if (!swallowClick || event.detail === 0) return;
    swallowClick = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const capture = { capture: true, signal };
  root.addEventListener("pointerdown", press, capture);
  root.addEventListener("mousedown", block, capture);
  root.addEventListener("touchmove", block, { passive: false, signal });
  window.addEventListener("pointermove", move, capture);
  window.addEventListener("pointerup", lift, capture);
  window.addEventListener("pointercancel", lift, capture);
  window.addEventListener("click", click, capture);
  window.addEventListener("blur", letGo, { signal });
  document.documentElement.addEventListener("pointerleave", () => holding === null && engine.pointerLeave(), { signal });

  // Rests while it is off screen.
  const seen = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    previous = 0;
    if (entry.isIntersecting) frame = requestAnimationFrame(tick);
  });
  seen.observe(root);

  return () => {
    cancelAnimationFrame(frame);
    seen.disconnect();
    events.abort();
    root.style.cursor = "";
  };
}
