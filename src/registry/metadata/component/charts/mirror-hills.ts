import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const mirrorHills: ComponentDoc = {
  slug: "mirror-hills",
  name: "Mirror Hills",
  component: "MirrorHills",
  category: "Charts",
  description:
    "What came in as a range of hills, and what went out as their reflection in the water. The solid part of a hill is what was left, and months spread into years.",
  isNew: true,
  hint: "Move along the hills, then switch to Yearly",
  files: ["mirror-hills.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import MirrorHills and give it one or more views, each with a name to switch by and its rows.",
    imports: `import { MirrorHills, type HillView } from "@/components/ui/mirror-hills"`,
    example: `const views: HillView[] = [
  {
    name: "Monthly",
    data: [
      { label: "Apr", in: 340, out: 95 },
      { label: "May", in: 460, out: 30 },
      { label: "Jun", in: 380, out: 10 },
    ],
  },
  {
    name: "Yearly",
    data: [
      { label: "2024", in: 2140, out: 1560 },
      { label: "2025", in: 2610, out: 1625 },
    ],
  },
]

export function Woodpile() {
  return (
    <MirrorHills
      title="The woodpile"
      views={views}
      names={["stacked", "burned", "logs"]}
    />
  )
}`,
  },
  usageNote:
    "The best hill of each view is picked to begin with. With a single view there is no switch. It reads best with 3 to 12 hills. Render it from a client component when you pass format, as it is a function.",
  props: [
    { name: "title", about: "The small line at the top." },
    { name: "views", about: "One or more ranges of hills. Each has a name and data, a list of label, in and out." },
    { name: "names", about: "The words after what came in, what went out and the net." },
    { name: "hill", about: "The colour of what came in. Any CSS colour." },
    { name: "water", about: "The colour of what went out. Any CSS colour." },
    { name: "format", about: "Writes an amount, for a currency or a unit. By default a number with commas." },
    { name: "height", about: "Height of the hills and their reflections, in pixels. The width follows the parent." },
    { name: "className", about: "Extra classes for the wrapper." },
  ],
  notes: [
    "The value is the height of the peak, not the area of the hill. Hills and reflections share one scale.",
    "A hill is solid up to the net amount. When more went out than came in, the solid part is in the reflection instead.",
    "The numbers follow the hill under the cursor and go back to the picked one when it leaves. A finger can slide along the hills while the page still scrolls up and down.",
    "One Tab reaches the hills, then the arrow keys, Home and End move between them. Each one tells screen readers its amounts.",
    "It is plain HTML, CSS and one SVG shape, so the hills are there before any JavaScript runs. With reduced motion they change at once.",
  ],
};
