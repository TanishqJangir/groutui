"use client";

import { useEffect, useRef, useState } from "react";
import { usePreviewFrame } from "@/hooks/use-preview-frame";
import { framingOf } from "@/registry/framing";
import { useNight } from "@/registry/ui/ascii-clouds";

// Runs the component for as long as its card is on screen, so a long grid only runs what can be seen.
// It is for looking at: the cursor and touch go through to the card, and the page scrolls as usual.
// Until it has started, a still picture of it shows (scripts/posters.mjs takes them).
export function LivePreview({ name, href, ownColours = false }: { name: string; href: string; ownColours?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let wait = 0;
    let visible = false;
    // The picture first: the previews' code would compete with it for the network. A missing one holds nothing up.
    const start = async () => {
      const picture = [...box.current!.querySelectorAll("img")].find((img) => img.offsetParent);
      await picture?.decode().catch(() => {});
      if (visible) setLive(true);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        visible = entry.isIntersecting;
        // Cards in view from the start run at once. After that a short wait, so scrolling fast does not start every card on the way.
        if (visible) timer = setTimeout(start, wait);
        else setLive(false);
        wait = 200;
      },
      { threshold: 0.15 },
    );
    observer.observe(box.current!);
    // Previews share one thread with the page, and slowed the opening of a link by up to half a second.
    // A hidden frame draws nothing, so they pause as soon as a link is pressed, and go on if no page opens.
    let resume: ReturnType<typeof setTimeout>;
    const pause = (event: Event) => {
      const frame = box.current?.querySelector("iframe");
      if (!frame || !(event.target as Element).closest("a[href]")) return;
      frame.style.display = "none";
      clearTimeout(resume);
      resume = setTimeout(() => (frame.style.display = ""), 1500);
    };
    document.addEventListener("pointerdown", pause, true);
    document.addEventListener("click", pause, true);
    // Next keeps the page you left mounted but hidden; stop its previews too.
    return () => {
      visible = false;
      clearTimeout(timer);
      clearTimeout(resume);
      document.removeEventListener("pointerdown", pause, true);
      document.removeEventListener("click", pause, true);
      observer.disconnect();
      setLive(false);
    };
  }, []);

  return (
    <div ref={box} className="@container pointer-events-none absolute inset-0">
      <span className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-muted-foreground">
        {name}
      </span>
      {/* One for each theme, unless it looks the same in both. The hidden one is never loaded. */}
      {(ownColours ? [["", ""]] : [[".light", "dark:hidden"], [".dark", "hidden dark:block"]]).map(([theme, shown]) => (
        // eslint-disable-next-line @next/next/no-img-element -- already the right size and format
        <img
          key={theme}
          src={`/posters${href}${theme}.webp`}
          alt=""
          loading="lazy"
          className={`absolute inset-0 size-full object-cover ${shown}`}
        />
      ))}
      {live && <Frame name={name} href={href} />}
    </div>
  );
}

function Frame({ name, href }: { name: string; href: string }) {
  const src = `/preview${href}`;
  const { width, height, zoom, x, y, scroll, stroke } = framingOf(href);
  const { ref, loaded, onLoad } = usePreviewFrame(src, { theme: useNight() ? "dark" : "light" }, (win) => {
    win.scrollTo(0, scroll);
    win.document.documentElement.style.scrollbarWidth = "none";
    if (!stroke || win.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // The frame's own timer, so it ends with the frame.
    win.setInterval(() => {
      const t = win.performance.now() / 900;
      const clientX = width * (0.5 + 0.36 * Math.sin(t));
      const clientY = height * (0.5 + 0.28 * Math.sin(t * 2));
      win.document
        .elementFromPoint(clientX, clientY)
        ?.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX, clientY }));
    }, 16);
  });

  return (
    <iframe
      ref={ref}
      src={src}
      tabIndex={-1}
      title={`${name} live preview`}
      onLoad={onLoad}
      // Laid out at its framing's page size, then scaled to the card, so breakpoints hold.
      style={{
        width,
        height,
        left: "50%",
        top: "50%",
        transform: `scale(tan(atan2(100cqw, ${width / zoom}px))) translate(${-x}px, ${-y}px)`,
      }}
      className={`absolute max-w-none -translate-1/2 bg-background transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`}
    />
  );
}
