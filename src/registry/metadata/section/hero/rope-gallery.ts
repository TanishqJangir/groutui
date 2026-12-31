import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const ropeGallery: ComponentDoc = {
  slug: "rope-gallery",
  name: "Rope Gallery",
  component: "RopeGallery",
  category: "Hero",
  description:
    "Photos pegged to a round rope that turns below a navbar. Each link hangs up its own set, and a photo you take down flies to the left with its story on the right.",
  isNew: true,
  hint: "Drag the rope, click a photo, or pick another section",
  file: "rope-gallery.tsx",
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import RopeGallery and describe your sections: each one is a link in the navbar with a heading and its photos.",
    imports: `import {
  RopeGallery,
  type RopeSection,
} from "@/components/ui/rope-gallery"`,
    example: `const sections: RopeSection[] = [
  {
    name: "Weddings",
    title: "The day itself",
    photos: [
      {
        src: "/photos/first-dance.webp",
        title: "First dance",
        note: "Lisbon, June",
        text: "They had practised for weeks and forgot all of it.",
        facts: [
          ["Camera", "Leica M6"],
          ["Film", "Portra 400"],
        ],
      },
      // five to ten photos
    ],
  },
  // one entry per link
]

export function Work() {
  return (
    <RopeGallery
      brand="Ana Reis"
      sections={sections}
    />
  )
}`,
  },
  usageNote:
    "Photos are cropped to 2:3 from the top, so portraits suit it. Five to ten in a section hang best: with more, each one gets smaller. It has no background, so it works on a light or a dark page.",
  props: [
    { name: "brand", about: "Your name or logo text, at the left of the navbar." },
    { name: "sections", about: "One link each: its name, a title, an optional line of text, and its photos. A photo has a src and a title, and can have a note, a text and facts." },
    { name: "speed", about: "How fast the rope turns by itself. 0 holds it still, and a negative number turns it the other way." },
    { name: "className", about: "Extra classes. Height sets the size of the section; the width is always full." },
  ],
  notes: [
    "Each photo weighs on the rope: take one down and the rope springs up, hang it back and it dips.",
    "Drag to turn the ring and let go to throw it. Swiping up or down on a phone still scrolls the page.",
    "Every photo is a button. Tab brings it to the front, Enter takes it down, and Escape hangs it back.",
    "On a small screen the details come below the photo.",
    "With reduced motion the rope stands still and photos open and change at once.",
    "It rests while it is off the screen.",
  ],
};
