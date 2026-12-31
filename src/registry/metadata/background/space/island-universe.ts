import type { ComponentDoc } from "@/registry/types";

export const islandUniverse: ComponentDoc = {
  slug: "island-universe",
  name: "Island Universe",
  component: "IslandUniverse",
  category: "Space",
  description:
    "A whole galaxy seen from outside, lying across the page like a great wheel. A golden heart, blue arms and threads of dark dust, and all of it turning, almost too slowly to see.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Try the props to rise above it, or to turn it faster",
  file: "island-universe.tsx",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages or pictures. The galaxy needs WebGL 2.",
  usage: {
    intro: "Import IslandUniverse and put your hero inside it. The upper half is open sky, so that is the place for a headline.",
    imports: `import {
  IslandUniverse,
} from "@/components/ui/island-universe"`,
    example: `<IslandUniverse
  className="min-h-dvh px-6 pt-32 text-center"
>
  <h1
    className="text-7xl font-medium tracking-tight"
  >
    Your headline
  </h1>
</IslandUniverse>`,
  },
  usageNote:
    "It is always dark, whatever the page's theme, and text inside is a warm white unless you give it another colour. For words on the left, move the galaxy aside: core={[0.72, 0.6]} height={28} tilt={20}.",
  props: [
    { name: "height", about: "How high you are above the disc, in degrees. Near 0 is edge-on and 90 is straight above." },
    { name: "tilt", about: "How much the galaxy leans, in degrees." },
    { name: "core", about: "Where its bright heart lies: from the left and from the top, each from 0 to 1. Move it away from your words." },
    { name: "distance", about: "How far away it is. Lower brings it closer, higher leaves more empty sky." },
    { name: "speed", about: "How fast it turns. At 1 a whole turn takes 13 minutes, and 0 holds it still." },
    { name: "brightness", about: "How brightly the galaxy shines." },
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "Astronomers called galaxies island universes before they had settled on a word for them.",
    "The disc has real depth: every frame looks down through fourteen thin layers of it, so the dust hides the light behind it and lets red through first.",
    "The spiral turns as one piece, as the arms of real galaxies are thought to do.",
    "The light comes on in the middle and runs outwards over about four seconds.",
    "Nothing reacts to the cursor, so it never competes with your page.",
    "On a long page the scene stays in the window while the content scrolls over it.",
    "With reduced motion the finished galaxy shows at once and stands still. It rests while it is off screen or in a hidden tab.",
    "Without WebGL 2 a plain dark sky shows.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
