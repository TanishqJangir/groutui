"use client";

import { describeLost, lostColors, lostThings, lostViews } from "./lost-property";
import { TileChart } from "./ui/tile-chart";

// The Tile Chart preview: a year at a lost property office. On the client, as it passes functions.
export function TileChartDemo() {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-10 sm:py-10">
      <TileChart data={lostThings} views={lostViews} color="item" colors={lostColors} describe={describeLost} noun="things handed in" />
    </div>
  );
}
