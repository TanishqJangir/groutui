import type { ComponentDoc } from "@/registry/types";

export const thousandStrings: ComponentDoc = {
  slug: "thousand-strings",
  name: "Thousand Strings",
  component: "ThousandStrings",
  category: "Space",
  description:
    "A vast alien ship made of thousands of golden rods, drifting in the dark. Run the cursor across them and they ring like the strings of an instrument, with light instead of sound. Inspired by the Blip-A.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Run the cursor across the strings",
  files: ["thousand-strings.tsx"],
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages or pictures. The ship needs WebGL 2.",
  usage: {
    intro: "Import ThousandStrings and put your hero inside it. The upper half is open dark, so that is the place for a headline.",
    imports: `import { ThousandStrings } from "@/components/ui/thousand-strings"`,
    example: `<ThousandStrings className="min-h-dvh px-6 pt-32 text-center">
  <h1 className="text-7xl tracking-tight">Your headline</h1>
</ThousandStrings>`,
  },
  usageNote:
    "It is always dark, whatever the page's theme, and text inside is a warm white unless you give it another colour. To see the whole ship from the side, use turn={0} rise={4} distance={2}.",
  props: [
    { name: "turn", about: "Which way the ship faces, in degrees. At 0 you see it from the side, and near 90 you look along it." },
    { name: "rise", about: "How high above it you are, in degrees." },
    { name: "distance", about: "How far away it is. Lower brings it closer." },
    { name: "position", about: "Where its middle lies: from the left and from the top, each from 0 to 1." },
    { name: "colour", about: "The metal, as a hex colour." },
    { name: "brightness", about: "How brightly the light falls on it." },
    { name: "speed", about: "How fast the light moves and the strings ring. 0 holds it still, and then the strings cannot be struck." },
    { name: "pluck", about: "Whether the cursor strikes the strings." },
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "There are some 5,000 strings, and over 7,000 struts and strands hold them together. Each is drawn on its own, so they stay sharp at any size.",
    "A string that the cursor crosses swings for a moment, and two flashes run apart along it from where it was struck.",
    "Every ten seconds or so the ship plays a chord of its own: five strings at its waist, struck together.",
    "On a touch screen, drag a finger across the strings.",
    "On a long page the scene stays in the window while the content scrolls over it.",
    "With reduced motion the ship stands still and the strings do not ring. It rests while it is off screen or in a hidden tab.",
    "Without WebGL 2 a plain dark sky shows.",
    "A tribute to the alien ship in the film Project Hail Mary. It uses nothing from the film and has no link with its makers.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
