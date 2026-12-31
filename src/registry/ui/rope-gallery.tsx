"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type RopePhoto = {
  src: string;
  title: string;
  note?: string;
  text?: string;
  facts?: [label: string, value: string][];
};

export type RopeSection = { name: string; title: string; text?: string; photos: RopePhoto[] };

// The ring is seen a little from above. Lengths are in ring radii.
const TILT = 0.25;
const CAMERA = 3.3;
const [sinTilt, cosTilt] = [Math.sin(TILT), Math.cos(TILT)];
const NEAR = CAMERA / (CAMERA - cosTilt);
const FAR = CAMERA / (CAMERA + cosTilt);
// How far a photo pulls the rope down, and how far the bare rope hangs.
const DIP = 0.11;
const SLACK = 0.025;
const TWISTS = 260;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function RopeGallery({
  brand,
  sections,
  speed = 1,
  className = "min-h-dvh",
}: {
  brand: string;
  sections: RopeSection[];
  speed?: number;
  className?: string;
}) {
  // The section picked in the navbar, and the one whose photos are on the rope: they differ while photos fall.
  const [active, setActive] = useState(0);
  const [hung, setHung] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  const stageRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const farRef = useRef<HTMLCanvasElement>(null);
  const nearRef = useRef<HTMLCanvasElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  // Read by the loop, so that a change does not hang everything again.
  const pace = useRef(speed);
  const off = useRef<number | null>(null);
  const falling = useRef<number | null>(null);
  const turn = useRef(0);
  const redraw = useRef(() => {});

  useEffect(() => {
    pace.current = speed;
  }, [speed]);

  useEffect(() => {
    off.current = picked;
    redraw.current();
  }, [picked]);

  useEffect(() => {
    if (active === hung) return;
    falling.current = performance.now();
    const timer = setTimeout(() => setHung(active), calm() ? 0 : 700);
    return () => {
      clearTimeout(timer);
      falling.current = null;
    };
  }, [active, hung]);

  const photos = sections[hung]?.photos;

  useEffect(() => {
    const stage = stageRef.current!;
    const list = listRef.current!;
    const items = [...list.children] as HTMLElement[];
    const count = items.length;
    const inks = [farRef.current!, nearRef.current!].map((canvas) => canvas.getContext("2d")!);
    const still = calm();
    const step = (2 * Math.PI) / count;
    const cards = items.map(() => ({ load: 0, pull: 0, swing: 0, sway: 0, there: 0 }));

    let width = 0;
    let height = 0;
    let radius = 1;
    let middle = 0;
    let size = 0;
    let frame = 0;
    let before = 0;
    let age = 0;
    let spin = 0;
    // How fast the ring really turned of late, thrown or dragged, and how far that throws the photos out.
    let wind = 0;
    let lean = 0;
    let lastTurn = turn.current;
    let goal: number | null = null;
    let drag: { id: number; x: number; from: number; time: number; moved: boolean } | null = null;
    let over = -1;

    // Where a point on the ring is seen, from the middle of the ring.
    const see = (angle: number, y: number) => {
      const z = Math.cos(angle) * radius;
      const scale = (CAMERA * radius) / (CAMERA * radius - z * cosTilt + y * sinTilt);
      return [Math.sin(angle) * radius * scale, (y * cosTilt + z * sinTilt) * scale, scale] as const;
    };

    // How low the rope is, at a place counted in photos: 2.5 is halfway between the third and the fourth.
    const ropeAt = (place: number) => {
      const nearest = Math.round(place);
      const away = Math.min(1, Math.abs(place - nearest) * 2);
      const { load } = cards[((nearest % count) + count) % count];
      return radius * (DIP * load * (1 - away) ** 1.35 + SLACK * (1 - away * away));
    };

    const drawRope = () => {
      for (const ink of inks) ink.clearRect(0, 0, width, height);
      const thick = Math.max(2.5, radius * 0.013);

      // The strings that hold it up, between the photos.
      for (let i = 0; i < count; i++) {
        const angle = turn.current + (i + 0.5) * step;
        const [x, y, scale] = see(angle, 0);
        const ink = inks[Math.cos(angle) > 0 ? 1 : 0];
        const tall = radius * 0.42 * scale;
        const fade = ink.createLinearGradient(0, middle + y - tall, 0, middle + y);
        fade.addColorStop(0, "rgb(176 138 86 / 0)");
        fade.addColorStop(1, "rgb(176 138 86 / 0.8)");
        ink.strokeStyle = fade;
        ink.lineWidth = thick * 0.28 * scale;
        ink.beginPath();
        ink.moveTo(width / 2 + x, middle + y);
        ink.lineTo(width / 2 + x, middle + y - tall);
        ink.stroke();
      }

      const points = Array.from({ length: TWISTS + 1 }, (_, i) => {
        const part = i / TWISTS;
        const angle = turn.current + part * 2 * Math.PI;
        const [x, y, scale] = see(angle, ropeAt(part * count));
        return { x: width / 2 + x, y: middle + y, w: thick * scale, side: Math.cos(angle) > 0 ? 1 : 0 };
      });
      for (const [colour, wide] of [["#7d5a30", 1.35], ["#cda670", 1]] as const)
        for (let i = 0; i < TWISTS; i++) {
          const [a, b] = [points[i], points[i + 1]];
          const ink = inks[a.side];
          ink.strokeStyle = colour;
          ink.lineCap = "round";
          ink.lineWidth = a.w * wide;
          ink.beginPath();
          ink.moveTo(a.x, a.y);
          ink.lineTo(b.x, b.y);
          ink.stroke();
        }
      // The strands, laid across it at a slant.
      for (let i = 0; i < TWISTS; i++) {
        const [a, b] = [points[i], points[i + 1]];
        const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const [nx, ny] = [((a.y - b.y) / long) * a.w * 0.5, ((b.x - a.x) / long) * a.w * 0.5];
        const ink = inks[a.side];
        ink.strokeStyle = "#8f6a3b";
        ink.lineWidth = a.w * 0.22;
        ink.beginPath();
        ink.moveTo(a.x + nx, a.y + ny);
        ink.lineTo(b.x - nx, b.y - ny);
        ink.stroke();
      }

      // The pegs go over the rope.
      cards.forEach((card, i) => {
        if (!card.there) return;
        const angle = turn.current + i * step;
        const [x, y, scale] = see(angle, ropeAt(i));
        const ink = inks[Math.cos(angle) > 0 ? 1 : 0];
        const w = Math.max(5, radius * 0.024) * scale;
        const h = w * 3.4;
        ink.save();
        ink.globalAlpha = card.there;
        ink.translate(width / 2 + x, middle + y);
        ink.rotate(card.swing * 0.7);
        ink.fillStyle = "#e3c795";
        ink.strokeStyle = "#7d5a30";
        ink.lineWidth = Math.max(0.75, w * 0.1);
        ink.beginPath();
        ink.roundRect(-w / 2, -h * 0.42, w, h, w * 0.25);
        ink.fill();
        ink.stroke();
        ink.fillStyle = "#9aa0a6";
        ink.fillRect(-w * 0.62, -h * 0.02, w * 1.24, h * 0.1);
        ink.restore();
      });

      // The far side sinks into the page. On the screen, farther is higher.
      const [far] = inks;
      const fog = far.createLinearGradient(0, middle - radius * sinTilt * FAR, 0, middle);
      fog.addColorStop(0, "rgb(0 0 0 / 0.45)");
      fog.addColorStop(1, "#000");
      far.globalCompositeOperation = "destination-in";
      far.fillStyle = fog;
      far.fillRect(0, 0, width, height);
      far.globalCompositeOperation = "source-over";
    };

    const draw = (now: number) => {
      if (!width) return;
      items.forEach((item, i) => {
        const card = cards[i];
        const angle = turn.current + i * step;
        const near = Math.cos(angle);
        let y = ropeAt(i);
        let roll = card.swing;
        let shown = card.there;
        const fallen = falling.current === null || still ? 0 : (now - falling.current) / 1000 - i * 0.025;
        if (fallen > 0) {
          y += 1400 * fallen * fallen;
          roll += fallen * (i % 2 ? 1.3 : -1.3);
          shown *= Math.max(0, 1 - fallen / 0.45);
        }
        // Held by one peg, a photo turns on it, so even those at the back look your way.
        item.style.transform =
          `perspective(${CAMERA * radius}px) rotateX(${-TILT}rad) ` +
          `translate3d(${Math.sin(angle) * radius}px, ${y}px, ${near * radius}px) ` +
          `rotateY(${Math.sin(angle) * 0.9}rad) rotateX(${lean * near}rad) rotateZ(${roll}rad)`;
        item.style.opacity = String(shown);
        item.style.visibility = shown ? "" : "hidden";
        // The far rope lies at 100 and the near one at 300.
        item.style.zIndex = String(Math.round(near > 0 ? 200 + near * 90 : 50 + near * 40));
        const fog = item.querySelector<HTMLElement>("[data-fog]")!;
        fog.style.opacity = String(0.62 * Math.min(1, Math.max(0, 0.35 - near)));
      });
      drawRope();
    };

    const settle = () => {
      cards.forEach((card, i) => Object.assign(card, { load: off.current === i ? 0 : 1, there: 1 }));
      draw(0);
    };

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(0.033, (now - (before || now)) / 1000);
      before = now;
      if (!dt) return;
      age += dt;

      if (goal !== null) {
        turn.current += (goal - turn.current) * (1 - Math.exp(-6 * dt));
        if (Math.abs(goal - turn.current) < 0.002) goal = null;
      } else if (!drag) {
        // It waits while a photo is pointed at or taken down.
        const waits = off.current !== null || over >= 0;
        turn.current += (spin + (waits ? 0 : pace.current * 0.13)) * dt;
        spin *= Math.exp(-dt / (waits ? 0.25 : 0.9));
      }
      const was = wind;
      wind += ((turn.current - lastTurn) / dt - wind) * (1 - Math.exp(-12 * dt));
      lastTurn = turn.current;
      const push = Math.max(-14, Math.min(14, (wind - was) / dt));
      lean += (Math.min(0.55, wind * wind * 0.05) - lean) * (1 - Math.exp(-5 * dt));

      cards.forEach((card, i) => {
        const gone = off.current === i || falling.current !== null;
        const here = age > 0.15 + i * 0.06;
        card.there = here ? Math.min(1, card.there + dt / 0.25) : 0;
        card.pull += ((here && !gone ? 1 : 0) - card.load) * 190 * dt - card.pull * 9 * dt;
        card.load += card.pull * dt;
        const near = Math.cos(turn.current + i * step);
        const breeze = 0.25 * Math.sin(now / 900 + i * 1.7);
        card.sway += (-42 * card.swing - 2.6 * card.sway + push * near * 2.2 + breeze) * dt;
        card.swing += card.sway * dt;
      });
      draw(now);
    };

    const measure = () => {
      width = stage.clientWidth;
      height = stage.clientHeight;
      const top = headRef.current!.offsetTop + headRef.current!.offsetHeight + 28;
      const card = Math.min(0.42, step * 0.62);
      // What the ring takes up, from the far rope to the foot of the front photo.
      const above = sinTilt * FAR;
      const below = (sinTilt + (DIP + SLACK + card * 1.5) * cosTilt) * NEAR * 1.06;
      // On a phone its sides run off the screen, so the front photo stays large.
      radius = Math.max(90, Math.min(Math.max(width * 0.36, 235), (height - top - 24) / (above + below)));
      const spare = height - top - 24 - radius * (above + below);
      middle = top + radius * above + spare / 2;
      size = card * radius;
      list.style.top = `${middle}px`;
      for (const item of items) {
        item.style.width = `${size}px`;
        item.style.left = `${-size / 2}px`;
      }
      const density = Math.min(devicePixelRatio || 1, 2);
      for (const { canvas } of inks) {
        canvas.width = Math.round(width * density);
        canvas.height = Math.round(height * density);
      }
      for (const ink of inks) ink.setTransform(density, 0, 0, density, 0, 0);
      if (still) settle();
      else draw(performance.now());
    };

    const down = (event: PointerEvent) => {
      if (event.button || drag) return;
      if ((event.target as Element).closest("nav, dialog")) return;
      drag = { id: event.pointerId, x: event.clientX, from: event.clientX, time: event.timeStamp, moved: false };
      spin = 0;
      goal = null;
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== drag?.id) return;
      // A press that hardly moves is a click on a photo.
      if (!drag.moved) {
        if (Math.abs(event.clientX - drag.from) < 6) return;
        drag.moved = true;
        stage.setPointerCapture(event.pointerId);
      }
      const by = (event.clientX - drag.x) / (radius * NEAR);
      const dt = Math.max(event.timeStamp - drag.time, 1) / 1000;
      turn.current += by;
      spin += (Math.max(-6, Math.min(6, by / dt)) - spin) * 0.3;
      drag.x = event.clientX;
      drag.time = event.timeStamp;
      if (still) draw(0);
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== drag?.id) return;
      if (event.timeStamp - drag.time > 90) spin = 0;
      // The click that ends a drag is not one on a photo.
      if (drag.moved) {
        const stop = (click: Event) => click.stopPropagation();
        stage.addEventListener("click", stop, { capture: true, once: true });
        setTimeout(() => stage.removeEventListener("click", stop, { capture: true }));
      }
      drag = null;
    };

    // Brushing past a photo sets it swinging.
    const enter = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || drag) return;
      const i = items.indexOf((event.target as Element).closest("li")!);
      if (i === over) return;
      over = i;
      if (i >= 0) cards[i].sway -= Math.max(-1.6, Math.min(1.6, event.movementX * 0.2 || 0.5));
    };
    const leave = () => {
      over = -1;
    };
    // Reached with the keyboard, a photo comes to the front.
    const focus = (event: FocusEvent) => {
      if (!(event.target as Element).matches(":focus-visible")) return;
      const i = items.indexOf((event.target as Element).closest("li")!);
      if (i < 0) return;
      const at = turn.current + i * step;
      goal = turn.current - (at - 2 * Math.PI * Math.round(at / (2 * Math.PI)));
      if (!still) return;
      turn.current = goal;
      draw(0);
    };

    if (count) measure();
    redraw.current = still ? settle : () => {};
    const sized = new ResizeObserver(() => count && measure());
    sized.observe(stage);
    sized.observe(headRef.current!);
    // Rests while it is off the screen.
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      before = 0;
      if (entry.isIntersecting && !still && count) frame = requestAnimationFrame(loop);
    });
    seen.observe(stage);
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    list.addEventListener("pointerover", enter);
    list.addEventListener("pointerleave", leave);
    list.addEventListener("focusin", focus);
    return () => {
      cancelAnimationFrame(frame);
      sized.disconnect();
      seen.disconnect();
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerup", up);
      stage.removeEventListener("pointercancel", up);
      list.removeEventListener("pointerover", enter);
      list.removeEventListener("pointerleave", leave);
      list.removeEventListener("focusin", focus);
    };
  }, [photos]);

  const { title, text } = sections[active] ?? {};

  return (
    <section
      ref={stageRef}
      className={cn("relative isolate w-full cursor-grab touch-pan-y overflow-hidden select-none active:cursor-grabbing", className)}
    >
      <div
        ref={headRef}
        className={cn(
          "pointer-events-none relative z-[400] transition-opacity duration-300 motion-reduce:transition-none",
          picked !== null && "opacity-0",
        )}
      >
        <nav
          aria-label={brand}
          className="pointer-events-auto mx-auto flex max-w-6xl cursor-auto flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 pt-5 sm:px-8"
        >
          <span className="text-lg font-semibold tracking-tight">{brand}</span>
          <ul className="-mx-2 flex flex-wrap sm:-mx-2.5">
            {sections.map(({ name }, i) => (
              <li key={name}>
                <button
                  type="button"
                  aria-current={i === active ? "true" : undefined}
                  onClick={() => setActive(i)}
                  className="relative cursor-pointer rounded-md px-2 py-2 text-sm font-medium text-muted-foreground transition-colors outline-none sm:px-2.5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/60 aria-[current]:text-foreground"
                >
                  {name}
                  {i === active && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 100 8"
                      preserveAspectRatio="none"
                      className="absolute inset-x-2 bottom-0.5 h-1.5 w-[calc(100%-1rem)] text-[#b08a56]"
                    >
                      <path d="M0 1Q50 12 100 1" fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                    </svg>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div
          key={active}
          className="mx-auto max-w-3xl px-5 pt-[clamp(1rem,4vh,2.5rem)] text-center transition duration-500 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0"
        >
          <h2 className="text-[clamp(2rem,5vw,4rem)] leading-none font-medium tracking-[-0.045em] text-balance">{title}</h2>
          {text && <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-balance text-muted-foreground sm:text-base">{text}</p>}
        </div>
      </div>

      <canvas ref={farRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[100] size-full" />
      <canvas ref={nearRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[300] size-full" />
      {/* No z-index of its own, so that the photos lie between the two halves of the rope. */}
      <ul ref={listRef} className="absolute left-1/2">
        {photos?.map((photo, i) => (
          <li key={`${hung}-${i}`} className="absolute top-0 origin-top opacity-0">
            <button
              type="button"
              aria-label={`${photo.title}, take it down`}
              onClick={() => setPicked(i)}
              className={cn(
                "relative block w-full cursor-pointer rounded-[3px] bg-white p-[4%] shadow-[0_10px_24px_-8px_rgb(0_0_0/0.45)] outline-offset-4 focus-visible:outline-2 focus-visible:outline-foreground",
                // Not hidden, so that the focus can come back to it.
                picked === i && "opacity-0",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
              <img src={photo.src} alt="" draggable={false} className="aspect-[2/3] w-full object-cover object-top" />
              <span data-fog className="pointer-events-none absolute inset-0 rounded-[3px] bg-background" />
            </button>
          </li>
        ))}
      </ul>

      {picked !== null && photos && (
        <TakenDown
          photo={photos[picked]}
          spot={() => listRef.current!.children[picked].firstElementChild!.getBoundingClientRect()}
          onClosed={() => setPicked(null)}
        />
      )}
    </section>
  );
}

// The photo off its peg: it flies to the left of the screen, with its details on the right.
function TakenDown({ photo, spot, onClosed }: { photo: RopePhoto; spot: () => DOMRect; onClosed: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const closing = useRef(false);

  // The print, moved and shrunk to where it hangs.
  const onRope = () => {
    const from = spot();
    const to = printRef.current!.getBoundingClientRect();
    const x = from.left + from.width / 2 - to.left - to.width / 2;
    const y = from.top + from.height / 2 - to.top - to.height / 2;
    return `translate(${x}px, ${y}px) scale(${from.height / to.height}) rotate(-3deg)`;
  };

  useEffect(() => {
    const dialog = dialogRef.current!;
    const root = document.documentElement;
    const { overflow } = root.style;
    dialog.showModal();
    // It has moved down to its button, past the photo on a small screen.
    dialog.scrollTop = 0;
    root.style.overflow = "hidden";
    if (!calm()) {
      printRef.current!.animate({ transform: [onRope(), "none"] }, { duration: 700, easing: EASE });
      shadeRef.current!.animate({ opacity: [0, 1] }, { duration: 400, easing: "ease-out" });
      [...wordsRef.current!.children].forEach((line, i) =>
        line.animate(
          { opacity: [0, 1], transform: ["translateX(24px)", "none"] },
          { duration: 500, delay: 180 + i * 60, easing: EASE, fill: "backwards" },
        ),
      );
    }
    return () => {
      root.style.overflow = overflow;
      dialog.close();
    };
    // Once per photo: it is mounted afresh for each.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const done = () => {
    // Closed while it is still on the page, or the focus does not go back to the photo.
    dialogRef.current?.close();
    onClosed();
  };
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    if (calm()) return done();
    const how = { duration: 480, easing: "cubic-bezier(0.5, 0, 0.2, 1)", fill: "forwards" } as const;
    wordsRef.current!.animate({ opacity: [1, 0] }, { ...how, duration: 200 });
    shadeRef.current!.animate({ opacity: [1, 0] }, how);
    // Finished or cut short, it goes back on its peg.
    printRef.current!.animate({ transform: ["none", onRope()] }, how).finished.then(done, done);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={photo.title}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      // React passes its events on through the dialog, and the ring would take this for a drag.
      onClick={(event) => event.stopPropagation()}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none cursor-auto overflow-x-hidden overflow-y-auto overscroll-contain bg-transparent text-foreground select-text backdrop:bg-transparent"
    >
      <div ref={shadeRef} onClick={close} className="fixed inset-0 bg-background/93" />
      <div className="pointer-events-none relative mx-auto grid min-h-full max-w-6xl content-center items-center gap-6 px-6 py-6 md:grid-cols-2 md:gap-16 md:px-10 md:py-10">
        <div
          ref={printRef}
          className="pointer-events-auto relative z-10 w-[min(100%,calc(40svh/1.5))] justify-self-center rounded-[4px] bg-white p-[1.6%] shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)] md:w-[min(100%,calc(80svh/1.5))]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
          <img src={photo.src} alt={photo.title} className="aspect-[2/3] w-full object-cover object-top" />
        </div>
        <div ref={wordsRef} className="pointer-events-auto max-w-md">
          {photo.note && <p className="text-sm font-medium text-[#94703d] dark:text-[#cda670]">{photo.note}</p>}
          <h3 className="mt-2 text-[clamp(2.25rem,5vw,4.25rem)] leading-[0.95] font-medium tracking-[-0.045em] text-balance">{photo.title}</h3>
          {photo.text && <p className="mt-5 text-base leading-relaxed text-pretty text-muted-foreground">{photo.text}</p>}
          {photo.facts && (
            <dl className="mt-7 border-t border-border text-sm">
              {photo.facts.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-6 border-b border-border py-2.5">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <button
            type="button"
            onClick={close}
            className="mt-7 inline-flex h-11 cursor-pointer items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background transition-opacity outline-offset-4 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-foreground"
          >
            Hang it back
          </button>
        </div>
      </div>
    </dialog>
  );
}
