"use client";

import { useEffect, useLayoutEffect, useRef, useState, ViewTransition } from "react";
import { IntentLink } from "@/components/ui/intent-link";
import { IconButton, Tooltip } from "@/components/ui/icon-button";
import { Icon, type IconName } from "@/components/ui/icons";
import { usePreviewFrame } from "@/hooks/use-preview-frame";
import { useDark } from "@/hooks/use-dark";
import { framingOf } from "@/registry/framing";
import { forwardSearchKey, useWorkspace, type Viewport } from "@/features/component-library/workspace-context";
import type { PreviewDoc } from "./workspace";

const viewports: { id: Viewport; label: string; icon: IconName; width?: number; height?: number }[] = [
  { id: "desktop", label: "Desktop · full width", icon: "monitor" },
  { id: "tablet", label: "Tablet · 768px", icon: "tablet", width: 768, height: 1024 },
  { id: "mobile", label: "Mobile · 390px", icon: "phone", width: 390, height: 844 },
];

export function ComponentPreview({ href, name, hint, library, wholePage, ownColours = false, demoContent = false }: PreviewDoc) {
  const { panel, setPanel, sidebarOpen, setSidebarOpen, viewport, setViewport, previewTheme, setPreviewTheme, setSearchOpen, opening, setOpening } =
    useWorkspace();
  const night = useDark();
  const theme = previewTheme ?? (night ? "dark" : "light");
  const box = useRef<HTMLDivElement>(null);
  // A page colour to try the component on; empty is the theme's own background.
  const [bg, setBg] = useState("");
  // Off, a background is shown bare; on, with its sample content.
  const [content, setContent] = useState(false);
  const { width, height } = viewports.find((v) => v.id === viewport)!;
  // Laid out at the size of a whole window (or of the tablet or phone), then scaled down to fit the box,
  // so nothing is cut off. On desktop it then grows to fill what the box has over in one direction.
  const gap = width ? "1.5rem" : "0px";
  const frameWidth = width ? `${width}px` : "100vw";
  const frameHeight = height ? `${height}px` : "100svh";
  const scale = `min(1, tan(atan2(100cqw - ${gap}, ${frameWidth})), tan(atan2(100cqh - ${gap}, ${frameHeight})))`;
  // Between the sidebar and the docs panel the desktop preview gets lower too, to keep the proportions of the
  // window (28.25rem is the 420px panel and the padding). With only one of them open it keeps its full height.
  const squeezed = panel && sidebarOpen && !width;
  const src = `/preview${href}`;
  const { ref: frame, run, loaded, onLoad, reload } = usePreviewFrame(src, { theme, canvas: "plain", bg, content: content ? "on" : "off" }, (win) => {
    forwardSearchKey(win, () => setSearchOpen(true));
    // Its scrollbar would be a dark strip beside a page with its own colours.
    if (wholePage) win.document.documentElement.style.scrollbarWidth = "none";
  });

  // Next keeps the page you left, hidden. Its component goes, so nothing of it keeps running or holds the graphics card.
  const [here, setHere] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- on coming back to a page that was hidden
    setHere(true);
    return () => setHere(false);
  }, []);

  // Loading the component would hold up the growing of its tile, so it starts right after.
  const growing = opening === href;
  useEffect(() => {
    if (!growing) return;
    const timer = setTimeout(() => setOpening(null), 450);
    return () => clearTimeout(timer);
  }, [growing, setOpening]);

  // A tile that is closer in on its component ends at the size the component has here. The others fill the preview.
  useLayoutEffect(() => {
    if (!growing) return;
    const { offsetWidth: w, offsetHeight: h } = box.current!;
    const { width: page, zoom } = framingOf(href);
    const margin = width ? 24 : 0;
    const shown = Math.min(1, (w - margin) / (width ?? innerWidth), (h - margin) / (height ?? innerHeight));
    const fit = zoom > 1 ? ((page / zoom) * shown) / Math.max(w, h * 1.6) : 1;
    document.documentElement.style.setProperty("--tile-fit", String(fit));
  }, [growing, href, width, height]);

  // The picture of the tile waits over the preview (see styles/panels.css). Once the component is there, only 250ms more.
  useEffect(() => {
    if (!loaded) return;
    const wait = document.getAnimations().find((a) => a instanceof CSSAnimation && a.animationName === "tile-picture-out");
    if (wait) wait.currentTime = Math.max(1250, Number(wait.currentTime));
  }, [loaded]);

  return (
    <section
      aria-label={`${name} preview`}
      className="flex min-h-[400px] flex-1 flex-col px-3 pb-3 sm:px-4 sm:pb-4"
    >
      <div className="flex h-14 shrink-0 items-center gap-2">
        <div data-moves="title" className="flex min-w-0 items-center gap-2 text-[15px]">
          {/* Small screens have no sidebar. */}
          <IconButton
            icon={sidebarOpen ? "panelLeftClose" : "panelLeftOpen"}
            label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
            side="bottomStart"
            aria-expanded={sidebarOpen}
            aria-controls="sidebar"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="-ml-1.5 max-lg:hidden"
          />
          <IntentLink
            href={library.href}
            aria-label={`Back to ${library.name}`}
            className="group/tip relative flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground/40 max-lg:-ml-2.5 max-lg:size-9 lg:-ml-1"
          >
            <Icon name="arrowLeft" className="size-4" />
            <Tooltip label={`Back to ${library.name}`} side="bottomStart" />
          </IntentLink>
          <h1 className="truncate font-medium md:shrink-0">{name}</h1>
          {/* Beside the open panel there is only room for the name. */}
          {!panel && <p className="ml-2 min-w-0 truncate text-sm text-muted-foreground max-xl:hidden">{hint}</p>}
        </div>

        <div data-moves="tools" className="ml-auto flex shrink-0 items-center gap-0.5">
          {demoContent && (
            <button
              type="button"
              role="switch"
              aria-checked={content}
              aria-label="Demo content"
              onClick={() => setContent(!content)}
              className="group group/tip relative mr-1.5 flex h-7 cursor-pointer items-center rounded-lg px-1.5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground/40"
            >
              <span
                aria-hidden
                className="flex h-4.5 w-8 rounded-full bg-foreground/25 p-0.5 transition-colors duration-200 group-aria-checked:bg-foreground"
              >
                <span className="size-3.5 rounded-full bg-background shadow-sm transition-transform duration-200 ease-snappy group-aria-checked:translate-x-3.5 motion-reduce:transition-none" />
              </span>
              <Tooltip label="Demo content" />
            </button>
          )}
          <div role="group" aria-label="Viewport" className="hidden items-center gap-0.5 md:flex">
            {viewports.map((v) => (
              <IconButton
                key={v.id}
                icon={v.icon}
                label={v.label}
                active={viewport === v.id}
                aria-pressed={viewport === v.id}
                onClick={() => setViewport(v.id)}
              />
            ))}
          </div>
          <span aria-hidden className="mx-1.5 hidden h-4 w-px bg-border md:block" />
          {!ownColours && (
            <>
              <IconButton
                icon={theme === "dark" ? "moon" : "sun"}
                label={theme === "dark" ? "Preview in light mode" : "Preview in dark mode"}
                onClick={() => setPreviewTheme(theme === "dark" ? "light" : "dark")}
              />
              <label
                title="Background colour"
                className="relative flex size-7 shrink-0 cursor-pointer max-sm:hidden items-center justify-center rounded-md transition-colors duration-150 hover:bg-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-foreground/40"
              >
                <span
                  aria-hidden
                  className="size-3.5 rounded-full ring-1 ring-foreground/25"
                  style={{ background: bg || (theme === "dark" ? "#09090a" : "#fcfcfd") }}
                />
                <input
                  type="color"
                  aria-label="Preview background colour"
                  value={bg || (theme === "dark" ? "#09090a" : "#fcfcfd")}
                  onChange={(e) => setBg(e.target.value)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
              </label>
              {bg && <IconButton icon="x" label="Reset background colour" onClick={() => setBg("")} />}
            </>
          )}
          <IconButton icon="reset" label="Reload preview" onClick={reload} />
          <a
            href={src}
            target="_blank"
            rel="noreferrer"
            // Tablet and mobile open in a window of their own size; a tab would be as wide as the browser.
            onClick={(event) => {
              if (!width || event.ctrlKey || event.metaKey || event.shiftKey) return;
              event.preventDefault();
              window.open(src, "_blank", `popup,noreferrer,width=${width},height=${height}`);
            }}
            aria-label={width ? `Open preview in a ${width}px wide window` : "Open preview in a new tab"}
            title={width ? `Open in a ${width}px wide window` : "Open in a new tab"}
            className="hidden size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:flex"
          >
            <Icon name="external" className="size-4" />
          </a>
          <IconButton
            icon="maximize"
            label="Fullscreen"
            // Phones have no room for it, and iPhones no full screen.
            className="max-sm:hidden"
            // Only the preview, without this bar. Esc leaves it.
            onClick={() => box.current?.requestFullscreen()}
          />
          <button
            type="button"
            aria-expanded={panel !== null}
            onClick={() => setPanel(panel ? null : "install")}
            className="ml-2 h-9 w-24 shrink-0 rounded-lg bg-primary text-sm font-medium whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          >
            {panel ? "Close" : "Get code"}
          </button>
        </div>
      </div>

      <ViewTransition name={href} share={{ open: "open", default: "none" }} default="none">
        <div
          ref={box}
          className={`relative flex flex-1 items-center justify-center overflow-hidden rounded-md bg-canvas ring-1 ring-border [container-type:size] [&:fullscreen]:rounded-none ${
            squeezed ? "xl:my-auto xl:max-h-[calc((100cqw-28.25rem)*tan(atan2(100svh,100vw)))]" : ""
          }`}
          data-moves="preview"
        >
          {here && !growing && <iframe
            key={run}
            ref={frame}
            src={src}
            title={`${name} live preview`}
            onLoad={onLoad}
            style={{
              width: width ? frameWidth : `calc(100cqw / ${scale})`,
              height: height ? frameHeight : `calc(100cqh / ${scale})`,
              scale,
            }}
            className={`shrink-0 bg-background transition-opacity duration-500 ease-snappy ${
              width ? "rounded-lg ring-1 ring-border" : ""
            } ${loaded ? "opacity-100" : "opacity-0"}`}
          />}
          {/* Said only when it takes a while, so a quick load goes straight to the component. */}
          {!loaded && (
            <div role="status" className="absolute inset-0 grid place-items-center transition-opacity delay-1000 duration-300 starting:opacity-0">
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="size-3.5 animate-spin rounded-full border-[1.5px] border-current border-t-transparent" />
                Loading preview
              </span>
            </div>
          )}
        </div>
      </ViewTransition>
    </section>
  );
}
