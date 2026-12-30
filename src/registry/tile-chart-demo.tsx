"use client";

import { describeLost, lostColors, lostThings, lostViews, type LostThing } from "./lost-property";
import { Playground } from "./playground";
import { TileChart } from "./ui/tile-chart";

// The Tile Chart preview: a year at a lost property office. On the client, as it passes functions.
export function TileChartDemo() {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-10 sm:py-10">
      <Playground
        of={TileChart<LostThing>}
        props={{ data: lostThings, views: lostViews, color: "item", colors: lostColors, describe: describeLost, noun: "things handed in", height: 500 }}
        controls={{
          grout: { type: "range", min: 0, max: 0.6, step: 0.02, value: 0.12 },
          glaze: { type: "range", min: 0, max: 1, step: 0.05, value: 1 },
          height: { type: "range", min: 280, max: 640, step: 20, value: 500 },
        }}
      />
    </div>
  );
}
