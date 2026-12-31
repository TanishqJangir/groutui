import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const pageWheel: ComponentDoc = {
  slug: "page-wheel",
  name: "Page Wheel",
  component: "PageWheel",
  category: "3D",
  description:
    "Cards that stand around an axle like the pages of a round book. Spin it and the pages bend, scroll and they fly out into a grid tilted by 45 degrees.",
  isNew: true,
  hint: "Drag the wheel to throw it, scroll to open the grid",
  file: "page-wheel.tsx",
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import PageWheel and list your images. For the scroll effect, pin it inside a tall element and pass that as track; otherwise a box with a height is enough.",
    imports: `import { useRef } from "react"
import {
  PageWheel,
} from "@/components/ui/page-wheel"`,
    example: `const images = [
  "/posters/one.webp",
  "/posters/two.webp" /* about forty */,
]

export function Posters() {
  const track =
    useRef<HTMLDivElement>(null)
  return (
    <div
      ref={track}
      className="h-[320svh]"
    >
      <div className="sticky top-0 h-svh">
        <PageWheel
          images={images}
          track={track}
        />
      </div>
    </div>
  )
}`,
  },
  usageNote:
    "It has no background: the page behind shows through, so it works in light and dark mode. The whole wheel always fits its box, and a box a little wider than it is tall suits it best.",
  props: [
    { name: "images", about: "One image per card, cropped to a shape just taller than it is wide. Fewer than 36 repeat until the wheel is full." },
    { name: "speed", about: "How fast the wheel turns by itself. 1 is once in about 40 seconds, 0 holds it still, and a negative number turns it the other way." },
    { name: "size", about: "The size of the wheel next to the height of its box. 1 fills it, and it never gets wider than the box. The grid always covers the whole box." },
    { name: "drop", about: "How far below the middle the wheel sits, as a part of the box height. Leaves room for a title above it." },
    { name: "track", about: "A ref to a tall element around the wheel. Scrolling through it opens the grid. Without it, the wheel stays a wheel." },
    { name: "className", about: "Extra classes for the canvas." },
  ],
  notes: [
    "It starts as a closed book and opens once half the images have loaded.",
    "Drag it with a mouse or a finger and let go to throw it. Swiping up or down on a phone still scrolls the page.",
    "Drawn with WebGL 2. Without it, nothing shows.",
    "Images from another site need CORS headers, or they are left out.",
    "While it opens, it writes its progress on the track as the CSS variable --open, from 0 to 1, and sets data-open past the middle, so your own text can follow.",
    "It rests while it is off screen.",
    "With reduced motion the wheel stands still, can still be dragged, and is swapped for the grid halfway through the scroll without any flight.",
    "The wheel is decoration and hidden from assistive technology.",
  ],
};
