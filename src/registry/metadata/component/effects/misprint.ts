import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const misprint: ComponentDoc = {
  slug: "misprint",
  name: "Misprint",
  component: "Misprint",
  category: "Effects",
  description: "A picture whose inks smear out of line under the cursor, show their print dots, and settle back.",
  isNew: true,
  hint: "Drag your cursor across the picture",
  files: ["misprint.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import Misprint and give it a picture, its alt text and a size through className. The rest is optional.",
    imports: `import { Misprint } from "@/components/ui/misprint"`,
    example: `<Misprint
  src="/photos/portrait.webp"
  alt="A portrait of the drummer on stage"
  className="aspect-[4/5] w-full max-w-sm rounded-2xl"
/>`,
  },
  usageNote:
    "The picture is cropped to fill the box, so the box needs a size. A picture from another site must be served with CORS headers; without them it shows as a plain picture.",
  props: [
    { name: "src", about: "The picture's URL." },
    { name: "alt", about: "Alternative text for the picture." },
    { name: "slip", about: "The furthest an ink can be dragged, in pixels." },
    { name: "reach", about: "How far around the cursor the inks are dragged, in pixels." },
    { name: "dot", about: "Size of the print dots, in pixels." },
    { name: "className", about: "Extra classes for the box. Set its size and corners here." },
  ],
  notes: [
    "Cyan goes with the cursor, magenta against it, and yellow stays; magenta takes longer to come back.",
    "It draws only while an ink is out of place. At rest you see the image itself.",
    "With reduced motion, or without WebGL 2, it is a plain picture.",
  ],
};
