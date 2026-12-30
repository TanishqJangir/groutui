import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const areaChart: ComponentDoc = {
  slug: "area-chart",
  name: "Area Chart",
  component: "AreaChart",
  category: "Charts",
  description:
    "A total as it grows, with dots under the line and the period before in grey. What comes after the point you are reading fades back.",
  isNew: true,
  hint: "Move along the chart, then switch to 1 month",
  files: ["chart-kit.tsx", "area-chart.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import AreaChart and give it one or more views. chart-kit holds what the simple charts share, so it is needed once.",
    imports: `import { AreaChart, type AreaView } from "@/components/ui/area-chart"`,
    example: `const views: AreaView[] = [
  {
    name: "Year",
    data: [
      { label: "Jan", value: 820 },
      { label: "Apr", value: 1290 },
      { label: "Aug", value: 2130 },
      { label: "Dec", value: 3980 },
    ],
  },
]

export function Example() {
  return <AreaChart title="Newsletter readers" views={views} />
}`,
  },
  usageNote:
    "Use it for a single total over time, with the period before it if you like. To compare several, use Line Chart.",
  props: [
    { name: "title", about: "The small line at the top of the card." },
    { name: "views", about: "One or more stretches of time. Each has a name for the switch and data, a list of label and value. Add before to a row for a grey line of the period before, and names to say what the two lines are, as in the middle of a sentence: this month, last month." },
    { name: "color", about: "The colour of the line and the dots. Any CSS colour." },
    { name: "prefix", about: "Written before every number, such as $." },
    { name: "suffix", about: "Written after every number, such as % or a space and km." },
    { name: "className", about: "Extra classes for the card, such as a maximum width." },
  ],
  notes: [
    "A guide runs from the axis up to a box with both values and the difference. It is thick between the two lines, so the gap is what you see first.",
    "The period before is a grey line without a fill, so the current one stays in front.",
    "The dots reach down to zero, so their height can be compared, and fade on the way.",
    "The line under the number says how it compares with the period before, or with the first point when there is none.",
    "The number and the line under it follow the cursor, and go back to the picked one when it leaves. A finger can slide along the chart while the page still scrolls.",
    "One Tab reaches the chart, then the arrow keys, Home and End move along it. Each stop tells screen readers its label and value.",
    "It is there before any JavaScript runs. With reduced motion it changes at once.",
  ],
};
