import type { ComponentDoc } from "@/registry/types";

export const earthrise: ComponentDoc = {
  slug: "earthrise",
  name: "Earthrise",
  component: "Earthrise",
  category: "Space",
  description:
    "Half the Earth, risen over the bottom edge of your page and slowly turning. The sun stays where it is, so whole countries roll out of the day, through a red dusk and into the night, where their cities light up.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Watch the cities light up on the right, or move the sun with the props",
  file: "earthrise.tsx",
  assets: "demo/earthrise",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages. The Earth needs WebGL 2.",
  usage: {
    intro: "Import Earthrise and put your hero inside it. The dark sky above the Earth is the place for words.",
    imports: `import {
  Earthrise,
} from "@/components/ui/earthrise"`,
    example: `<Earthrise
  className="min-h-dvh px-6 pt-24 text-center"
>
  <h1
    className="text-7xl font-medium tracking-tight"
  >
    Your headline
  </h1>
</Earthrise>`,
  },
  usageNote:
    "It keeps its own colours, whatever the page's theme, and text inside is white unless you give it another colour. For a page that is mostly night and city lights, try sun={110}.",
  props: [
    { name: "size", about: "How large the Earth is. At 1 the half circle fits a wide screen. Past about 1.5 it covers most of the sky and the maps start to look soft." },
    { name: "sun", about: "Where the sun is, in degrees: 0 is behind you, so all you see is day, 90 is to the left and 180 is behind the Earth. Below 0 it comes from the right." },
    { name: "speed", about: "How fast the Earth turns. 1 is one turn in two and a half minutes, and 0 holds it still." },
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "It turns the way the real Earth does, from west to east.",
    "The clouds are real weather, seen by two satellites on one day in September 2023. They throw shadows on the ground and drift a little faster than it turns.",
    "Nothing reacts to the cursor, so it never competes with your page.",
    "On a long page the scene stays in the window while the content scrolls over it.",
    "With reduced motion the Earth stands still. It rests while it is off screen or in a hidden tab.",
    "Until the maps have loaded, and without WebGL 2, a plain blue dome stands in its place.",
    "The maps were made from NASA imagery: Blue Marble for the ground, Black Marble for the city lights and VIIRS for the clouds, from the Global Imagery Browse Services (GIBS), part of NASA's ESDIS. NASA does not endorse this component.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
