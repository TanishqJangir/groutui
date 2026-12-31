import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const pointChart: ComponentDoc = {
  slug: "point-chart",
  name: "Point Chart",
  component: "PointChart",
  category: "Charts",
  description:
    "A scatter plot in a card. Every dot is tied to the line of what is usual, so you see at once which ones are above it, which are below, and by how much.",
  isNew: true,
  hint: "Move over the dots, then switch to Suburbs",
  file: "point-chart.tsx",
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import PointChart and give it one or more views.",
    imports: `import {
  PointChart,
  type PointView,
} from "@/components/ui/point-chart"`,
    example: `const views: PointView[] = [
  {
    name: "City",
    points: [
      {
        label: "Elm Road",
        x: 34,
        y: 1090,
      },
      {
        label: "Mill Lane",
        x: 58,
        y: 1120,
      },
      {
        label: "Rope Walk",
        x: 66,
        y: 1790,
      },
      {
        label: "Park Side",
        x: 85,
        y: 2140,
      },
    ],
  },
]

export function Example() {
  return (
    <PointChart
      title="Flats to rent"
      views={views}
      x={{ suffix: " m²" }}
      y={{ prefix: "$" }}
      names={[
        "Cheaper than usual",
        "Pricier than usual",
      ]}
    />
  )
}`,
  },
  usageNote:
    "It suits about 5 to 40 dots that rise or fall together, such as price by size or time by distance. The dot furthest from the line is picked to begin with. With a single view there is no switch.",
  props: [
    { name: "title", about: "The small line at the top of the card." },
    { name: "views", about: "One or more sets of dots. Each has a name for the switch and points, a list of label, x and y." },
    { name: "x", about: "What stands before and after the horizontal numbers: a prefix, a suffix or both." },
    { name: "y", about: "What stands before and after the vertical numbers." },
    { name: "names", about: "What dots below the line and above it are called in the key." },
    { name: "className", about: "Extra classes for the card, such as a maximum width." },
  ],
  notes: [
    "The line is a least squares fit over the dots of the view. It says what is usual among these dots, not why. With fewer than three there is no line.",
    "The dot nearest to the cursor is the one you read, so there is no need to hit it exactly.",
    "The scales fit the values and need not start at zero. Both show the exact values of the dot you are reading.",
    "One Tab reaches the chart, then the arrow keys, Home and End move from left to right. Each dot tells screen readers its name, its values and how far it is from usual.",
    "It is there before any JavaScript runs. With reduced motion it changes at once.",
  ],
};
