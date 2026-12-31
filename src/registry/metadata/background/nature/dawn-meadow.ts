import type { ComponentDoc } from "@/registry/types";

export const dawnMeadow: ComponentDoc = {
  slug: "dawn-meadow",
  name: "Dawn Meadow",
  component: "DawnMeadow",
  category: "Nature",
  description:
    "First light in a mountain valley. A stone hut stands below a grey peak, under a clear, pale sky, and the wind moves through a meadow of poppies, daisies and clover.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Turn on the demo content to see a page on it",
  file: "dawn-meadow.tsx",
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import DawnMeadow and put your hero inside it. The valley opens in the middle, which leaves clear sky for your content.",
    imports: `import {
  DawnMeadow,
} from "@/components/ui/dawn-meadow"`,
    example: `<DawnMeadow
  className="min-h-dvh px-6 pt-32 text-center"
>
  <h1
    className="text-7xl font-medium text-[#1b1a2b]"
  >
    Your headline
  </h1>
</DawnMeadow>`,
  },
  usageNote: "Use dark text and keep it in the middle of the sky, between the peak and the far hills. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Everything is drawn in code with WebGL, with no pictures to load, so it stays sharp on any screen.",
    "The land is worked out once, a strip at a time, and fades in when it is ready. After that only the meadow is drawn. A new size works it out again.",
    "Without WebGL 2, or while it gets ready, plain colours of the same dawn are shown.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
