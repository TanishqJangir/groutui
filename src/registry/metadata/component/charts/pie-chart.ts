import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const pieChart: ComponentDoc = {
  slug: "pie-chart",
  name: "Pie Chart",
  component: "PieChart",
  category: "Charts",
  description:
    "A pie in the tones of one colour, with the names on the slices. Press a slice and the pie turns to bring it round to its share, written large beside it.",
  isNew: true,
  hint: "Press a slice to turn the pie, then switch to Filter",
  files: ["chart-kit.tsx", "pie-chart.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import PieChart and give it one or more views. chart-kit holds what the simple charts share, so it is needed once.",
    imports: `import { PieChart, type PieView } from "@/components/ui/pie-chart"`,
    example: `const views: PieView[] = [
  {
    name: "Flat white",
    data: [
      { label: "Wages", value: 126 },
      { label: "Rent", value: 92 },
      { label: "Beans", value: 64 },
      { label: "Milk", value: 71 },
      { label: "Cup", value: 38 },
    ],
  },
]

export function Example() {
  return <PieChart title="What a coffee pays for" views={views} suffix="¢" />
}`,
  },
  usageNote:
    "It reads best with two to six slices and short names. Keep them in the same order in every view, so each keeps its tone. For more parts or closer values, take the Rank Chart.",
  props: [
    { name: "title", about: "The small line at the top of the card." },
    { name: "views", about: "One or more pies. Each has a name for the switch and data, a list of label, value and an optional color." },
    { name: "color", about: "The colour of the first slice. The others are paler tones of it. Any CSS colour, best a dark one." },
    { name: "prefix", about: "Written before every number, such as $." },
    { name: "suffix", about: "Written after every number, such as % or a space and km." },
    { name: "className", about: "Extra classes for the card, such as a maximum width." },
  ],
  notes: [
    "Pointing at a slice reads it without turning the pie, so nothing moves away from the cursor. Pressing it turns the pie the short way round.",
    "A name without room on its slice is left out. Point at the slice to read it.",
    "Shares are rounded, so they may not add up to exactly 100. Values of zero or less have no slice.",
    "One Tab reaches the chart, then the arrow keys, Home and End go round the pie. Each slice tells screen readers its name, share and value.",
    "It is there before any JavaScript runs. With reduced motion it changes at once.",
  ],
};
