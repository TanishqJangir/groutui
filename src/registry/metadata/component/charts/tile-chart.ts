import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const tileChart: ComponentDoc = {
  slug: "tile-chart",
  name: "Tile Chart",
  component: "TileChart",
  category: "Charts",
  description:
    "A chart where every record is one glazed tile. Each question lays the same tiles out again, as columns, a grid or a clock, and the ones you pick stay lit throughout.",
  isNew: true,
  hint: "Drag across some tiles, then ask another question",
  files: ["tile-chart.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro:
      "Import TileChart, pass your rows as they are, then write the questions. Each view names the key to sort by and the shape to lay the tiles in.",
    imports: `"use client"

import {
  TileChart,
  type TileView,
} from "@/components/ui/tile-chart"`,
    example: `type Order = {
  dish: string
  hour: number
  rating: number | null
}

const orders: Order[] = [
  { dish: "Ramen", hour: 12.5, rating: 5 },
  { dish: "Gyoza", hour: 19.2, rating: null },
  // one object per order
]

const views: TileView<Order>[] = [
  { ask: "What sells?", shape: "columns", x: "dish" },
  {
    ask: "At what hour?",
    answer: "Lunch, then a long dinner.",
    shape: "clock",
    x: { key: "hour", bins: { from: 0, to: 24, step: 1 } },
  },
  {
    ask: "Do people like it?",
    shape: "grid",
    x: { key: "rating", none: "Not rated" },
    y: "dish",
  },
]

export function Orders() {
  return (
    <TileChart
      data={orders}
      views={views}
      color="dish"
      noun="orders"
      describe={(order) => \`\${order.dish} at \${Math.floor(order.hour)}:00\`}
    />
  )
}`,
  },
  usageNote:
    "Render it from a client component, as describe and format are functions. It works best with about 50 to 3,000 records, where single ones still matter. Keep data and views outside the component or memoised: a new data array clears the picked tiles. The answers are yours to write, so check them against your data.",
  props: [
    { name: "data", about: "Your rows, one tile each. Any objects will do." },
    {
      name: "views",
      about:
        "The questions. Each has ask, an optional answer for the headline, a shape, and x: a key, or an object with key, bins, order, format and none. A grid takes y for its rows too.",
    },
    { name: "color", about: "The key that colours the tiles. Works best with up to six groups." },
    { name: "colors", about: "A CSS colour for each group, by name; also sets their order. Without it, six built-in glazes are used and further groups are grey." },
    { name: "describe", about: "Writes the note shown on a tile under the cursor." },
    { name: "noun", about: "What the records are, in the plural." },
    { name: "height", about: "Height of the tiles and their labels, in pixels. The width follows the parent." },
    { name: "grout", about: "The gap between tiles, as a share of a tile, from 0 to 0.6." },
    { name: "glaze", about: "How handmade the tiles look, from 0 for flat squares to 1." },
    { name: "className", about: "Extra classes for the wrapper." },
  ],
  notes: [
    "A tile is always one record and all tiles in a view are the same size, so the area of a group is its count.",
    "Picked tiles sink to the base of their group, so they can be compared like bars of their own. The line above the chart says what they have in common that the rest do not.",
    "Click a label, a tile or a colour to pick its group, and hold Shift to add another. Dragging a box needs a mouse or a pen; a finger scrolls the page.",
    "Every label and colour is a button that says its count, so it all works from the keyboard. Escape clears the pick. A grid also has a table for screen readers.",
    "The built-in colours were checked for colour-blind readers and for contrast on light and dark pages.",
    "It draws on a canvas only while something moves. With reduced motion the tiles go straight to their places.",
  ],
};
