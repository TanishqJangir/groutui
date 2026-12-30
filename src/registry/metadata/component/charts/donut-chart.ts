import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const donutChart: ComponentDoc = {
  slug: "donut-chart",
  name: "Donut Chart",
  component: "DonutChart",
  category: "Charts",
  description:
    "Parts of a whole as a ring of a hundred ticks, one for each percent, with a list beside it. Pick a part to see its share in the middle.",
  isNew: true,
  hint: "Hover or press a part, then switch to Weekend",
  files: ["chart-kit.tsx", "donut-chart.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import DonutChart and give it one or more views. chart-kit holds what the simple charts share, so it is needed once.",
    imports: `import { DonutChart, type DonutView } from "@/components/ui/donut-chart"`,
    example: `const views: DonutView[] = [
  {
    name: "Weekday",
    data: [
      { label: "Sleep", value: 7.5 },
      { label: "Work", value: 8 },
      { label: "Everything else", value: 8.5 },
    ],
  },
]

export function Example() {
  return <DonutChart title="Where the day goes" views={views} suffix=" h" />
}`,
  },
  usageNote:
    "It reads best with two to six parts; six colours are built in and further parts are grey. Keep the parts in the same order in every view, so each keeps its colour.",
  props: [
    { name: "title", about: "The small line at the top of the card." },
    { name: "views", about: "One or more rings. Each has a name for the switch and data, a list of label, value and an optional color." },
    { name: "prefix", about: "Written before every number, such as $." },
    { name: "suffix", about: "Written after every number, such as % or a space and km." },
    { name: "className", about: "Extra classes for the card, such as a maximum width." },
  ],
  notes: [
    "The middle shows the sum, and the share of a part while it is picked or under the cursor. Press a picked part again to let it go.",
    "Every part is also a button in the list with its value, so nothing depends on colour or on a mouse.",
    "Shares are rounded, so they may not add up to exactly 100. A part under about half a percent can have no tick, but is always in the list.",
    "It is there before any JavaScript runs. With reduced motion it changes at once.",
  ],
};
