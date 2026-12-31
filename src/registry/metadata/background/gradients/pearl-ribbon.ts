import type { ComponentDoc } from "@/registry/types";

export const pearlRibbon: ComponentDoc = {
  slug: "pearl-ribbon",
  name: "Pearl Ribbon",
  component: "PearlRibbon",
  category: "Gradients",
  description:
    "Pale peach melting into lilac, with glowing ribbons that sway along the bottom and sweep up the right side. Light runs along their edges and the colours slowly wander. The rest is open space, marked only by a faint drafting grid.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Turn on the demo content to see a page on it",
  file: "pearl-ribbon.tsx",
  assets: "demo/pearl-ribbon",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages to install. The motion needs WebGL 2.",
  usage: {
    intro: "Import PearlRibbon and put your hero inside it. The ribbons keep to the bottom and the right, which leaves the middle and the upper left for your content.",
    imports: `import {
  PearlRibbon,
} from "@/components/ui/pearl-ribbon"`,
    example: `<PearlRibbon
  className="min-h-dvh px-6 pt-32 text-center"
>
  <h1
    className="text-7xl font-medium tracking-tighter text-[#1f1a1e]"
  >
    Your headline
  </h1>
</PearlRibbon>`,
  },
  usageNote: "Use dark text and keep it in the upper half, in the middle or on the left. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "It is one picture, moved with WebGL. The ribbons sway and the open space behind your text stays still.",
    "With reduced motion, or without WebGL 2, it is the still picture.",
    "It rests while it is off screen.",
    "The picture is never stretched. A narrow screen crops the empty left side and keeps the ribbons.",
    "Decorative: the picture is hidden from assistive technology.",
  ],
};
