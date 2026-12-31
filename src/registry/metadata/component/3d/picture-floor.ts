import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const pictureFloor: ComponentDoc = {
  slug: "picture-floor",
  name: "Picture Floor",
  component: "PictureFloor",
  category: "3D",
  description:
    "A floor of pictures sliding past on endless belts. The one under your cursor stands up to face you, and now and then a swell runs through them all.",
  isNew: true,
  hint: "Move your cursor over the floor",
  file: "picture-floor.tsx",
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import PictureFloor and give it your pictures. It lays as many belts as its box needs and repeats the pictures to fill them.",
    imports: `import {
  PictureFloor,
} from "@/components/ui/picture-floor"`,
    example: `const images = [
  {
    src: "/photos/harbour.webp",
    alt: "Boats in a harbour",
  },
  {
    src: "/photos/market.webp",
    alt: "A fruit stall",
  },
  // twelve or more look best
]

export function Gallery() {
  return (
    <PictureFloor
      images={images}
      className="h-[600px]"
    />
  )
}`,
  },
  usageNote:
    "Pictures are cropped to 2:3, so portraits suit it. It fills the width it is given; set the height through className. Neighbouring belts run opposite ways and stop while the cursor is over the floor.",
  props: [
    { name: "images", about: "The pictures, each with its src and alt text." },
    { name: "speed", about: "How fast the belts run, in pixels a second. 0 stops them." },
    { name: "size", about: "Width of a picture, in pixels." },
    { name: "swell", about: "How far the pictures lift as the swell passes, 0 to 1. 0 turns it off." },
    { name: "className", about: "Extra classes for the box. Set its height here." },
  ],
  notes: [
    "Each picture's alt text is read once, however often the picture is repeated.",
    "It stops drawing while it is off the screen.",
    "With reduced motion the belts and the swell are still, and a picture stands up at once.",
  ],
};
