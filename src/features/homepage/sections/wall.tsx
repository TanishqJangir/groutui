"use client";

import { useState } from "react";
import { Cat, Tile, type Pattern } from "../components/drawing";
import styles from "../components/drawing.module.css";

const SIZE = 74;
const STEP = 80;
const COLUMNS = 6;

const p = (motif: Pattern["motif"], glaze: Pattern["glaze"], turn = 0): Pattern => ({ motif, glaze, turn });
const flower = (glaze: Pattern["glaze"]) => [p("petal", glaze), p("petal", glaze, 1)];
const [red, red1] = flower("tomato");
const [blue, blue1] = flower("sky");

// From the top left. `null` is a plain tile, and a place in brackets is still empty: it shows what will go there.
const wall: (Pattern | null | [Pattern])[] = [
  null, null, null, [p("quarter", "mustard", 2)], [p("quarter", "mustard", 3)], [p("bend", "bottle")],
  null, red, red1, null, p("quarter", "mustard", 0), [p("quarter", "mustard", 0)],
  null, red1, red, p("bend", "bottle"), null, null,
  p("bend", "bottle", 1), null, null, [blue], blue1, null,
  null, p("quarter", "mustard", 1), null, blue1, blue, null,
];

// A wall somebody has not finished. Press an empty place and its tile goes up.
export function Wall() {
  const [laid, setLaid] = useState<number[]>([]);
  const empty = wall.filter(Array.isArray).length - laid.length;
  return (
    <figure className="mx-auto w-full max-w-[34rem]">
      <svg viewBox="-6 -4 522 512" className="block w-full overflow-visible" role="group" aria-label="A tiled wall that is not finished, with a cat asleep on top of it">
        <path d="M-6 494H516" stroke="currentColor" strokeWidth="1.500" strokeLinecap="round" />
        {wall.map((tile, i) => {
          const at = `translate(${(i % COLUMNS) * STEP + 15} ${Math.floor(i / COLUMNS) * STEP + 91})`;
          const isEmpty = Array.isArray(tile);
          const lay = () => setLaid((now) => (now.includes(i) ? now : [...now, i]));
          return (
            <g key={i} transform={at}>
              {isEmpty && !laid.includes(i) ? (
                <rect
                  role="button"
                  tabIndex={0}
                  aria-label={`Lay the missing tile in row ${Math.floor(i / COLUMNS) + 1}, column ${(i % COLUMNS) + 1}`}
                  onClick={lay}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    lay();
                  }}
                  width={SIZE}
                  height={SIZE}
                  rx={5}
                  stroke="currentColor"
                  strokeOpacity=".45"
                  strokeWidth="1.500"
                  strokeDasharray="5 6"
                  className={`${styles.place} outline-none focus-visible:[stroke-opacity:1] focus-visible:[stroke-width:3]`}
                />
              ) : (
                <g className={isEmpty ? styles.laid : undefined}>
                  <Tile size={SIZE} pattern={(isEmpty ? tile[0] : tile) ?? undefined} />
                </g>
              )}
            </g>
          );
        })}
        {/* Last, so the tail hangs in front of the tiles. */}
        <g transform="translate(44 90)">
          <Cat />
        </g>
      </svg>
      <figcaption aria-live="polite" className="mt-5 text-center text-sm text-muted-foreground">
        {empty ? "Press a gap to lay a tile." : "Finished. The cat approves."}
      </figcaption>
    </figure>
  );
}
