import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const foldChart: ComponentDoc = {
  slug: "fold-chart",
  name: "Fold Chart",
  component: "FoldChart",
  category: "Charts",
  description:
    "What came in and what went out, as one strip of two-sided paper. It climbs by one, turns over, falls by the other and lands on the new balance. Drag along it to read any stretch.",
  isNew: true,
  hint: "Drag across a few months, or fold them into quarters",
  files: ["fold-chart.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro:
      "Import FoldChart and pass one row for each month, week or day, with what came in and what went out. Give rows a group to let readers fold them together.",
    imports: `"use client"

import { FoldChart, type Fold } from "@/components/ui/fold-chart"`,
    example: `const year: Fold[] = [
  { label: "Jan", group: "Q1", in: 3120, out: 3480 },
  { label: "Feb", group: "Q1", in: 3460, out: 3310 },
  { label: "Mar", group: "Q1", in: 4280, out: 3620, note: "Spring classes began" },
  { label: "Apr", group: "Q2", in: 4910, out: 3890 },
]

const dollars = (amount: number) =>
  amount.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })

export function Account() {
  return (
    <FoldChart
      data={year}
      title="Studio account"
      opening={9400}
      units={["Months", "Quarters"]}
      format={dollars}
    />
  )
}`,
  },
  usageNote:
    "It suits anything with a balance: money, stock, members, open tickets. Render it from a client component when you pass format or onPick, as they are functions. Keep data outside the component or memoised: a new array clears the pick. On a phone it reads best with up to about 20 rows.",
  props: [
    { name: "data", about: "One row each: label, in and out, plus an optional note shown while it is picked and an optional group." },
    { name: "title", about: "What the balance is of." },
    { name: "opening", about: "The balance before the first row." },
    { name: "names", about: "The words after the two amounts, such as joined and left." },
    { name: "units", about: "The two buttons that fold rows into their groups and back. They show only when rows share a group." },
    { name: "front", about: "The side of the paper that climbs. Any CSS colour." },
    { name: "back", about: "The side of the paper that falls. Any CSS colour." },
    { name: "format", about: "Writes an amount, for a currency or a unit. By default a number with commas." },
    { name: "height", about: "Height of the strip and its labels, in pixels. The width follows the parent." },
    { name: "onPick", about: "Called with the first and last row picked, or null when the pick is cleared." },
    { name: "className", about: "Extra classes for the wrapper." },
  ],
  notes: [
    "Every crease is a real number: the valleys are balances, the peaks are balances before anything went out. The height of a strip is its amount.",
    "The two figures at the side are the balance before and after the stretch you are reading, and the bar between them is the net.",
    "Folding into groups moves the same paper, so the old creases stay visible as lines and show what each row brought.",
    "The scale starts at the lowest balance, not at zero, so compare heights of strips and not their distance from the foot.",
    "Drag with a mouse, pen or finger. From the keyboard, the arrow keys move along, Shift with an arrow stretches the pick and Escape clears it. Each label tells screen readers its amounts.",
    "With reduced motion the paper goes straight to its place.",
  ],
};
