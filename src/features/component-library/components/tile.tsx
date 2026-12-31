"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, ViewTransition, type PointerEvent as ReactPointerEvent } from "react";
import { IntentLink } from "@/components/ui/intent-link";
import { useDark } from "@/hooks/use-dark";
import { usePreviewFrame } from "@/hooks/use-preview-frame";
import { framingOf } from "@/registry/framing";
import { useWorkspace } from "../workspace-context";

// When the next tile may start. They start one after another, so a screen of them does not hold up the page.
let nextStart = 0;

let lastScroll = -Infinity;
const noteScroll = () => {
  lastScroll = performance.now();
};

// The tiles running WebGL, longest unseen first. Chrome ends the oldest context past 16, which leaves its canvas blank,
// so only this many are kept. Tiles without WebGL are all kept.
const webglLimit = 10;
const webglTiles = new Set<{ shown: boolean; end: () => void }>();

// A plain press of the mouse, which opens a tile. Not a finger, which may be starting to scroll.
const opens = (event: PointerEvent | ReactPointerEvent) =>
  event.pointerType === "mouse" && event.button === 0 && !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);

// A component in the gallery, started when it is first seen and paused while it is not, with its name and a link to its page.
export function Tile({ href, name, note }: { href: string; name: string; note?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [shown, setShown] = useState(false);
  const { setOpening } = useWorkspace();
  const router = useRouter();
  const pressed = useRef(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let resume: ReturnType<typeof setTimeout>;
    const area = box.current!;
    const tile = { shown: false, end: () => setLive(false) };
    const seen = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1)!;
        clearTimeout(timer);
        tile.shown = entry.isIntersecting;
        setShown(tile.shown);
        // To the end of the line, as the last one seen.
        if (webglTiles.delete(tile)) webglTiles.add(tile);
        if (entry.intersectionRatio < 0.1 || area.querySelector("iframe")) return;
        // Starting a tile holds up the page for a moment, so it waits until scrolling has stopped, for longer than between two turns of the wheel.
        const start = () => {
          const now = performance.now();
          const at = Math.max(lastScroll + 300, nextStart);
          if (now < at) {
            timer = setTimeout(start, at - now);
            return;
          }
          nextStart = now + 60;
          setLive(true);
        };
        start();
      },
      { threshold: [0, 0.1] },
    );
    // Sent by the preview page as its component asks for WebGL.
    const makeRoom = () => {
      webglTiles.add(tile);
      for (const old of webglTiles) {
        if (webglTiles.size <= webglLimit) break;
        if (old.shown || old === tile) continue;
        webglTiles.delete(old);
        old.end();
      }
    };
    area.addEventListener("webgl", makeRoom);
    seen.observe(area);
    // The same function for every tile, so the page only ever has one of these.
    addEventListener("scroll", noteScroll, { passive: true });
    // The tiles share one thread with the page and would slow the opening of a link. A hidden frame draws nothing,
    // so they pause as soon as a link is pressed, and go on if no page opens. Not the opened one: it is seen growing.
    const pause = (event: Event) => {
      const frame = box.current?.querySelector("iframe");
      const link = (event.target as Element).closest("a[href]");
      if (!frame || !link || link.closest(".group")?.contains(frame)) return;
      frame.style.display = "none";
      clearTimeout(resume);
      resume = setTimeout(() => (frame.style.display = ""), 1500);
    };
    const press = (event: PointerEvent) => opens(event) && pause(event);
    document.addEventListener("click", pause, true);
    document.addEventListener("pointerdown", press, true);
    // Next keeps the page you left, hidden, and runs this clean-up then too.
    return () => {
      clearTimeout(timer);
      clearTimeout(resume);
      document.removeEventListener("click", pause, true);
      document.removeEventListener("pointerdown", press, true);
      area.removeEventListener("webgl", makeRoom);
      webglTiles.delete(tile);
      seen.disconnect();
      setLive(false);
    };
  }, []);

  return (
    <div className="group relative">
      {/* Grows into the preview of the same name on the component's page (see styles/panels.css). */}
      <ViewTransition name={href} share={{ open: "open", default: "none" }} default="none">
        <div ref={box} className="@container relative aspect-[16/10] overflow-hidden rounded-md bg-surface">
          {/* Unlike display: none, this stops the frame's animation and keeps its size, so it goes on where it was. */}
          <div className="absolute inset-0" style={{ contentVisibility: shown ? undefined : "hidden" }}>
            {live && <Frame href={href} name={name} />}
          </div>
          {/* Over the component, so its edge shows whatever its colours. */}
          <span aria-hidden className="pointer-events-none absolute inset-0 rounded-md ring-1 ring-foreground/10 ring-inset" />
        </div>
      </ViewTransition>
      <p className="mt-2.5 flex items-baseline justify-between gap-4 text-[15px] leading-snug">
        <IntentLink
          href={href}
          // About 10 KB, and there before the press: a tile can only grow into a page that has loaded.
          prefetch={live || undefined}
          transitionTypes={["open"]}
          // Opens as the button goes down: waiting for it to come up again is most of the delay of a click.
          onPointerDown={(event) => {
            pressed.current = opens(event);
            if (!pressed.current) return;
            setOpening(href);
            router.push(href, { transitionTypes: ["open"] });
          }}
          onClick={(event) => {
            // The keyboard's click has no press before it (detail 0).
            if (pressed.current && event.detail) event.preventDefault();
            else if (!event.ctrlKey && !event.metaKey && !event.shiftKey) setOpening(href);
          }}
          className="truncate font-medium outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-foreground"
        >
          <span className="underline decoration-transparent underline-offset-4 transition-colors duration-150 group-hover:decoration-current">{name}</span>
        </IntentLink>
        {note && <span className="shrink-0 text-sm text-muted-foreground">{note}</span>}
      </p>
    </div>
  );
}

function Frame({ href, name }: { href: string; name: string }) {
  const src = `/preview${href}`;
  const { width, height, zoom, x, y, scroll, stroke } = framingOf(href);
  const { ref, loaded, onLoad } = usePreviewFrame(src, { theme: useDark() ? "dark" : "light" }, (win) => {
    win.scrollTo(0, scroll);
    win.document.documentElement.style.scrollbarWidth = "none";
    if (!stroke || win.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tile = win.frameElement!.closest(".group")!;
    // A cursor for those that only answer to one. The frame's own timer, so it ends with the frame.
    win.setInterval(() => {
      // Moving in every tile at once is more than a laptop can draw smoothly.
      if (stroke !== "always" && !tile.matches(":hover")) return;
      const t = win.performance.now() / 900;
      const clientX = width / 2 + x + (width / zoom) * 0.36 * Math.sin(t);
      const clientY = height / 2 + y + (height / zoom) * 0.28 * Math.sin(t * 2);
      win.document
        .elementFromPoint(clientX, clientY)
        ?.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX, clientY }));
    }, 33);
  });

  // Sent by the preview page once it is laid out. Its load event would wait for every picture in it.
  const ready = useEffectEvent(onLoad);
  useEffect(() => {
    const frame = ref.current!;
    const listener = () => ready();
    frame.addEventListener("ready", listener);
    return () => frame.removeEventListener("ready", listener);
  }, [ref]);

  return (
    <iframe
      ref={ref}
      src={src}
      // For looking at only: the link lies over it. The preview page reads data-tile.
      data-tile=""
      inert
      title={`${name} preview`}
      onLoad={onLoad}
      // Its opacity on a layer of its own (will-change), so the many layers of one tile do not slow the others.
      // Laid out at its framing's page size, then scaled to the tile, so breakpoints hold.
      style={{
        width,
        height,
        left: "50%",
        top: "50%",
        transform: `scale(tan(atan2(100cqw, ${width / zoom}px))) translate(${-x}px, ${-y}px)`,
      }}
      className={`absolute max-w-none -translate-1/2 bg-background will-change-[opacity] transition-opacity duration-150 ${loaded ? "opacity-100" : "opacity-0"}`}
    />
  );
}
