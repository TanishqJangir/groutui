"use client";

import { useId, useState, type ReactNode } from "react";
import { ContourLines, HEIGHT, WIDTH } from "../components/contours";
import styles from "./yours.module.css";

const numbers = [
  { name: "peaks", min: 1, max: 8 },
  { name: "lines", min: 6, max: 36 },
  { name: "rough", min: 0, max: 10 },
] as const;

// A background and its code, with the words about them. Changing the code changes the background.
export function Yours({ children }: { children: ReactNode }) {
  const [props, setProps] = useState({ peaks: 7, lines: 24, rough: 2 });
  const id = useId();
  return (
    <div className="grid gap-x-10 gap-y-10 md:grid-cols-2 md:grid-rows-[1fr_auto] lg:gap-x-20">
      <div className="md:col-start-2">{children}</div>
      <div className="aspect-square self-center overflow-hidden rounded-lg bg-(--card) ring-1 ring-(--edge) md:col-start-1 md:row-span-2 md:row-start-1">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMid slice" aria-hidden className="size-full">
          <ContourLines {...props} />
        </svg>
      </div>
      <div className="font-mono text-[15px] md:col-start-2 lg:text-base">
        <p className="text-muted-foreground">{"<Mountains"}</p>
        <div className="my-1 pl-[2ch]">
          {numbers.map(({ name, ...limits }) => (
            <div key={name} className="grid min-h-12 grid-cols-[9.5rem_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
              <label htmlFor={id + name}>
                {name}=<span className="text-muted-foreground">{"{"}</span>
                {props[name]}
                <span className="text-muted-foreground">{"}"}</span>
              </label>
              <input
                id={id + name}
                type="range"
                {...limits}
                value={props[name]}
                onChange={(event) => setProps({ ...props, [name]: event.target.valueAsNumber })}
                className={`${styles.range} h-11 w-full max-w-88`}
              />
            </div>
          ))}
        </div>
        <p className="text-muted-foreground">{"/>"}</p>
      </div>
    </div>
  );
}
