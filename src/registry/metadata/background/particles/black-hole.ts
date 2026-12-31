import type { ComponentDoc } from "@/registry/types";

export const blackHole: ComponentDoc = {
  slug: "black-hole",
  name: "Black Hole",
  component: "BlackHole",
  category: "Particles",
  description:
    "A black hole made of hundreds of thousands of particles. Its pull bends their light the way a real one does, so the far side of the spinning disc rises over it as a halo. Dust from the cursor falls in, and a click drops a star.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor to shed dust that falls in, and click to drop a star",
  file: "black-hole.tsx",
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import BlackHole and put your hero inside it. The hole sits a little right of the middle, which leaves the dark bottom left for your content.",
    imports: `import {
  BlackHole,
} from "@/components/ui/black-hole"`,
    example: `<BlackHole
  className="flex min-h-dvh items-end p-12"
>
  <h1
    className="max-w-lg text-7xl text-white"
  >
    Your headline
  </h1>
</BlackHole>`,
  },
  usageNote:
    "Use light text and keep it at the bottom left. On a tall, narrow page the hole moves to the upper half, so put your text in the lower half there. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL. There are no pictures, models or videos to load. Without WebGL 2, a plain dark page stays.",
    "The path of the light is worked out from the equations for a real black hole that does not spin. The halo over the hole and the bright rim inside it both come from that.",
    "The side of the disc that turns towards you is brighter and bluer, as it would be in space.",
    "Now and then a star falls in by itself. When enough has gone in, a wave of light runs out through the disc.",
    "On a slow machine it draws fewer particles. It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
