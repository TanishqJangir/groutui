import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const barChart: ComponentDoc = {
  slug: "bar-chart",
  name: "Bar Chart",
  component: "BarChart",
  category: "Charts",
  description:
    "A bar chart in a card, with the period before standing next to each bar in grey. A small box reads the picked bar, and a switch moves the bars to another set.",
  isNew: true,
  hint: "Hover or press a bar, then switch to Last week",
  files: ["chart-kit.tsx", "bar-chart.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import BarChart and give it one or more views. chart-kit holds what the simple charts share, so it is needed once.",
    imports: `import { BarChart, type BarView } from "@/components/ui/bar-chart"`,
    example: `const views: BarView[] = [
  {
    name: "This week",
    data: [
      { label: "Mon", value: 184 },
      { label: "Tue", value: 201 },
      { label: "Wed", value: 196 },
    ],
  },
  {
    name: "Last week",
    data: [
      { label: "Mon", value: 176 },
      { label: "Tue", value: 189 },
      { label: "Wed", value: 214 },
    ],
  },
]

export function Example() {
  return <BarChart title="Cups of coffee sold" views={views} />
}`,
  },
  usageNote:
    "The highest bar is picked to begin with. With a single view there is no switch.",
  props: [
    { name: "title", about: "The small line at the top of the card." },
    { name: "views", about: "One or more sets of bars. Each has a name for the switch and data, a list of label and value. Add before to a row for a grey bar of the period before, and names to say what the two are, as in the middle of a sentence: this week, last week." },
    { name: "color", about: "The colour of the bars. Any CSS colour." },
    { name: "prefix", about: "Written before every number, such as $." },
    { name: "suffix", about: "Written after every number, such as % or a space and km." },
    { name: "className", about: "Extra classes for the card, such as a maximum width." },
  ],
  notes: [
    "Bars start at zero, and all views share one scale, so switching compares them fairly. Values below zero hang from the line.",
    "The number and the line under it follow the cursor, and go back to the picked one when it leaves. A finger can slide along the chart while the page still scrolls.",
    "One Tab reaches the chart, then the arrow keys, Home and End move along it. Each stop tells screen readers its label and value.",
    "It is there before any JavaScript runs. With reduced motion it changes at once.",
  ],
};
