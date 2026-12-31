"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { IntentLink } from "@/components/ui/intent-link";
import { useDark } from "@/hooks/use-dark";
import type { Preview } from "../lib/previews";
import { fileOf, Still } from "./still";

// Stops the tile that is playing. There is only ever one, however many are on the page.
let stopPlaying: (() => void) | undefined;

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// A component in the gallery: its picture, its name and a link to its page. The component itself never runs here.
// Pointing at the tile or moving the focus to it plays a short recording; on a touch screen its button does.
export function Tile({
  href,
  name,
  note,
  preview,
  sizes,
  first,
  lead = false,
  about,
}: {
  href: string;
  name: string;
  note?: string;
  preview?: Preview;
  sizes: string;
  /** On the first screen, so its picture is not left for later. */
  first?: boolean;
  /** The large one that opens a gallery. It plays by itself while it can be seen, until its button stops it. */
  lead?: boolean;
  /** A line or two under the name. */
  about?: string;
}) {
  const [playing, setPlaying] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const held = useRef(false);

  const stop = useCallback(() => {
    clearTimeout(wait.current);
    setPlaying(false);
  }, []);
  const play = useCallback(() => {
    if (stopPlaying !== stop) stopPlaying?.();
    stopPlaying = stop;
    setPlaying(true);
  }, [stop]);

  // Next keeps the page you left, hidden, and runs this clean-up then too.
  useEffect(() => stop, [stop]);

  const clip = preview?.clip ? preview : undefined;
  const plays = clip !== undefined;
  useEffect(() => {
    if (!lead || !plays || calm()) return;
    const seen = new IntersectionObserver(([entry]) => entry.isIntersecting && !held.current && play(), { threshold: 0.5 });
    seen.observe(frame.current!);
    return () => seen.disconnect();
  }, [lead, plays, play]);

  return (
    <div
      className="group relative"
      onPointerEnter={(event) => {
        // A moment's rest, so crossing the page does not start every tile on the way.
        if (clip && event.pointerType === "mouse" && !held.current && !calm()) wait.current = setTimeout(play, 120);
      }}
      onPointerLeave={(event) => event.pointerType === "mouse" && (lead ? clearTimeout(wait.current) : stop())}
    >
      <div ref={frame} className="relative aspect-[16/10] overflow-hidden rounded-md bg-surface">
        <span aria-hidden className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-muted-foreground">
          {name}
        </span>
        {preview && <Still preview={preview} sizes={sizes} first={first} />}
        {clip && playing && <Clip preview={clip} onEnd={stop} />}
        {/* Over the picture, so its edge shows whatever its colours. */}
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-md ring-1 ring-foreground/10 ring-inset" />
        {clip && (
          <button
            type="button"
            aria-label={`${playing ? "Pause" : "Play"} the ${name} preview`}
            onClick={() => {
              held.current = playing;
              if (playing) stop();
              else play();
            }}
            className={`absolute right-1 bottom-1 z-10 size-11 items-center justify-center rounded-md outline-offset-[-4px] outline-white focus-visible:outline-2 ${lead ? "flex" : "hidden pointer-coarse:flex motion-reduce:flex"}`}
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-black/60 text-white">
              <Icon name={playing ? "pause" : "play"} className="size-3.5" />
            </span>
          </button>
        )}
      </div>
      <p className="mt-2.5 flex items-baseline justify-between gap-4 text-[15px] leading-snug">
        <IntentLink
          href={href}
          onBlur={() => !lead && stop()}
          onFocus={(event) => clip && event.currentTarget.matches(":focus-visible") && !calm() && play()}
          className="truncate font-medium outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-foreground"
        >
          <span className="underline decoration-transparent underline-offset-4 transition-colors duration-150 group-hover:decoration-current">{name}</span>
        </IntentLink>
        {note && <span className="shrink-0 text-sm text-muted-foreground">{note}</span>}
      </p>
      {about && <p className="mt-1 line-clamp-2 max-w-[90ch] text-sm leading-normal text-pretty text-muted-foreground">{about}</p>}
    </div>
  );
}

// Mounted only while it plays, so nothing is loaded or decoded for the other tiles. The still is the loop's first
// frame, so the change from one to the other cannot be seen.
function Clip({ preview, onEnd }: { preview: Preview; onEnd: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [shown, setShown] = useState(false);
  const src = fileOf(preview, useDark(), ".mp4");

  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => !entry.isIntersecting && onEnd());
    seen.observe(video.current!);
    return () => seen.disconnect();
  }, [onEnd]);

  return (
    <video
      ref={video}
      src={src}
      autoPlay
      loop
      muted
      playsInline
      disablePictureInPicture
      aria-hidden
      onPlaying={() => setShown(true)}
      onError={onEnd}
      className={`pointer-events-none absolute inset-0 size-full object-cover ${shown ? "" : "opacity-0"}`}
    />
  );
}
