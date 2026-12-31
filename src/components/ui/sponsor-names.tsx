"use client";

import { useEffect, useState } from "react";
import type { Sponsor } from "@/features/sponsor/rules";
import { nameSize, SponsorSlot } from "./sponsor-slot";

const TURN = 2500;

// The sponsors taking turns: the letters of one roll out at the top as the next one's come in from below.
export function SponsorNames({ sponsors, className }: { sponsors: Sponsor[]; className: string }) {
  const [turn, setTurn] = useState(0);
  const [held, setHeld] = useState(false);
  const count = sponsors.length;
  const at = turn % count;

  // Still under the cursor or the keyboard's focus, so a click opens the brand it was meant for.
  useEffect(() => {
    if (held || count < 2) return;
    const timer = setInterval(() => setTurn((last) => last + 1), TURN);
    return () => clearInterval(timer);
  }, [held, count]);

  const hold = () => setHeld(true);
  const release = () => setHeld(false);
  return (
    <a
      href={sponsors[at].href}
      target="_blank"
      rel="sponsored noopener"
      aria-label={`Title sponsor: ${sponsors[at].name}. Visit site`}
      onPointerEnter={hold}
      onPointerLeave={release}
      onFocus={hold}
      onBlur={release}
      className={className}
    >
      <SponsorSlot>
        {/* All in one cell, so the box is as wide as the longest and does not jump. */}
        <span className="grid items-end overflow-hidden">
          {sponsors.map(({ name }, i) => {
            const state = i === at ? (turn ? "in" : "still") : turn && i === (turn - 1) % count ? "out" : "away";
            // Letters of scripts that join, such as Devanagari, must stay together.
            const letters = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\s]+$/u.test(name) ? Array.from(name) : [name];
            return (
              <span key={i} data-roll={state} className={`col-start-1 row-start-1 whitespace-pre ${nameSize(name)}`}>
                {letters.map((letter, j) => (
                  <span key={j} style={{ "--letter": j } as React.CSSProperties}>{letter}</span>
                ))}
              </span>
            );
          })}
        </span>
      </SponsorSlot>
    </a>
  );
}
