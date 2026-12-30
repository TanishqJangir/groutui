import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const lineChart: ComponentDoc = {
  slug: "line-chart",
  name: "Line Chart",
  component: "LineChart",
  category: "Charts",
  description:
    "One or more smooth lines in a card. Move along them to read every line at the same moment.",
  isNew: true,
  hint: "Move along the lines, then switch to Yesterday",
  files: ["chart-kit.tsx", "line-chart.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import LineChart and give it one or more views. chart-kit holds what the simple charts share, so it is needed once.",
    imports: `import { LineChart, type LineView } from "@/components/ui/line-chart"`,
    example: `const views: LineView[] = [
  {
    name: "Today",
    labels: ["6am", "10am", "2pm", "6pm"],
    lines: [
      { name: "Indoors", values: [18.2, 20.6, 22.1, 21.8] },
      { name: "Outdoors", values: [9.1, 14.8, 19.2, 16.1] },
    ],
  },
]

export function Example() {
  return <LineChart title="Temperature" views={views} suffix="°" />
}`,
  },
  usageNote:
    "Give every line as many values as there are labels. Up to four lines stay easy to read; six colours are built in.",
  props: [
    { name: "title", about: "The small line at the top of the card." },
    { name: "views", about: "One or more sets of lines. Each has a name for the switch, labels, and lines with a name, a value for every label and an optional color." },
    { name: "prefix", about: "Written before every number, such as $." },
    { name: "suffix", about: "Written after every number, such as % or a space and km." },
    { name: "className", about: "Extra classes for the card, such as a maximum width." },
  ],
  notes: [
    "The scale fits the values and need not start at zero, so read the numbers at the side.",
    "The big number is the first line's value, and its highest and lowest moments are marked. The legend and the box show every line.",
    "The curve passes through every point and never swings past one.",
    "The number and the line under it follow the cursor, and go back to the picked one when it leaves. A finger can slide along the chart while the page still scrolls.",
    "One Tab reaches the chart, then the arrow keys, Home and End move along it. Each stop tells screen readers its label and value.",
    "It is there before any JavaScript runs. With reduced motion it changes at once.",
  ],
};
