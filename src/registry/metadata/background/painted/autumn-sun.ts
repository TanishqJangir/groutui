import type { ComponentDoc } from "@/registry/types";

export const autumnSun: ComponentDoc = {
  slug: "autumn-sun",
  name: "Autumn Sun",
  component: "AutumnSun",
  category: "Painted",
  description:
    "An orange sun comes up behind green hills on warm paper. An autumn branch sways in the wind and lets go of its leaves, while gold lines ripple over the hills.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Watch the sun come up, then wait for a gust of wind",
  file: "autumn-sun.tsx",
  assets: "demo/autumn-sun",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages to install.",
  usage: {
    intro: "Import AutumnSun and put your hero inside it. The middle of the sky is left empty for your content.",
    imports: `import {
  AutumnSun,
} from "@/components/ui/autumn-sun"`,
    example: `<AutumnSun
  className="min-h-dvh px-6 pt-40 text-center"
>
  <h1
    className="font-serif text-7xl text-[#1f3a31]"
  >
    Your headline
  </h1>
</AutumnSun>`,
  },
  usageNote: "Use dark text and keep it in the middle, above the sun. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "The hills stay on the bottom edge and the branch in the top right corner, whatever the size of the window. A phone trims the sides of the hills.",
    "It stops while it is off screen. With reduced motion turned on, it is a still picture with the sun already up.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
