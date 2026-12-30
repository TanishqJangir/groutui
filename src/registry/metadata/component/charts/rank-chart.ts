import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const rankChart: ComponentDoc = {
  slug: "rank-chart",
  name: "Rank Chart",
  component: "RankChart",
  category: "Charts",
  description:
    "Bars on their side with the longest on top. An arrow says how many places each has moved, and the one you point at also shows what it was before. On a new view the rows trade places.",
  isNew: true,
  hint: "Move over the rows, then switch to Summer",
  files: ["chart-kit.tsx", "rank-chart.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import RankChart and give it one or more views. chart-kit holds what the simple charts share, so it is needed once.",
    imports: `import { RankChart, type RankView } from "@/components/ui/rank-chart"`,
    example: `const views: RankView[] = [
  {
    name: "Winter",
    data: [
      { label: "Crime", value: 412 },
      { label: "Travel", value: 168 },
      { label: "Cooking", value: 297 },
    ],
  },
  {
    name: "Summer",
    data: [
      { label: "Crime", value: 318 },
      { label: "Travel", value: 386 },
      { label: "Cooking", value: 174 },
    ],
  },
]

export function Example() {
  return <RankChart title="Most borrowed books" views={views} />
}`,
  },
  usageNote:
    "Labels must differ within a view. Use the same ones in every view, so that rows can move instead of appearing.",
  props: [
    { name: "title", about: "The small line at the top of the card." },
    { name: "views", about: "One or more rankings. Each has a name for the switch and data, a list of label and value in any order. Add before to a row to show its value the period before and the places it has moved, and names to say what the two are, as in the middle of a sentence: this winter, last winter." },
    { name: "color", about: "The colour of the bars. Any CSS colour." },
    { name: "prefix", about: "Written before every number, such as $." },
    { name: "suffix", about: "Written after every number, such as % or a space and km." },
    { name: "className", about: "Extra classes for the card, such as a maximum width." },
  ],
  notes: [
    "Every value is written out, so there is no scale to read. All views share one, so bars can be compared after a switch.",
    "The chart grows with its rows.",
    "One Tab reaches the chart, then the up and down arrows, Home and End move from row to row. Each tells screen readers its place, its value and how it has changed.",
    "It is there before any JavaScript runs. With reduced motion it changes at once.",
  ],
};
