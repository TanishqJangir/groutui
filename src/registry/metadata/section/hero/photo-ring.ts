import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const photoRing: ComponentDoc = {
  slug: "photo-ring",
  name: "Photo Ring",
  component: "PhotoRing",
  category: "Hero",
  description:
    "A hero with a ring of curved photos turning below the headline. The far side fades into the page, and you can grab the ring and spin it.",
  isNew: true,
  hint: "Drag the ring to spin it",
  file: "photo-ring.tsx",
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import PhotoRing, list your images, and put your headline and buttons inside it.",
    imports: `import {
  PhotoRing,
} from "@/components/ui/photo-ring"`,
    example: `const images = [
  "/photos/one.webp",
  "/photos/two.webp" /* about twelve */,
]

export function Hero() {
  return (
    <PhotoRing images={images}>
      <h1
        className="mt-32 text-7xl font-medium"
      >
        Your headline
      </h1>
    </PhotoRing>
  )
}`,
  },
  usageNote:
    "It has no background: the page behind shows through, so it works in light and dark mode. Keep the text to a headline, a line or two and a button, as the ring takes the lower half.",
  props: [
    { name: "images", about: "One image per card, cropped to 16:10. The ring is sized for about twelve: fewer repeat to fill it, and more make each card smaller." },
    { name: "speed", about: "How fast the ring turns by itself. 1 is once in about 40 seconds, 0 holds it still, and a negative number turns it the other way." },
    { name: "className", about: "Extra classes. Height sets the size of the section; the width is always full." },
    { name: "children", about: "The headline and anything else on top, centred from the top of the section." },
  ],
  notes: [
    "The cards fan out from the front when the first image has loaded, and each photo fades in as it arrives.",
    "Drag the ring with a mouse or a finger and let go to throw it. Swiping up or down on a phone still scrolls the page.",
    "Drawn with WebGL 2. Without it, the text shows on its own.",
    "Images from another site need CORS headers, or they are left out.",
    "It rests while it is off screen.",
    "With reduced motion the ring stands still, and can still be dragged.",
    "The ring is decoration and hidden from assistive technology.",
  ],
};
