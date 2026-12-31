import type { ComponentDoc } from "@/registry/types";

export const jellyfish: ComponentDoc = {
  slug: "jellyfish",
  name: "Jellyfish",
  component: "Jellyfish",
  category: "Water",
  description:
    "See-through jellyfish that swim about in deep blue water, in 3D. Every beat pushes them on, and their frilled arms and long tentacles trail behind. Touch one and light runs through it.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor over a jellyfish: a wave of light runs through it",
  file: "jellyfish.tsx",
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import Jellyfish and put your hero inside it. The large one keeps to the right, which leaves the left and the dark bottom for your content.",
    imports: `import {
  Jellyfish,
} from "@/components/ui/jellyfish"`,
    example: `<Jellyfish
  className="min-h-dvh p-10 text-white"
>
  <h1 className="max-w-md text-7xl">
    Your headline
  </h1>
</Jellyfish>`,
  },
  usageNote:
    "Use light text and keep it on the left or along the bottom. On a tall, narrow page the large one swims in the upper half, so put your text in the lower half there. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Real 3D shapes, drawn in code with WebGL. There are no pictures, models or videos to load. Without WebGL 2, plain dark water stays.",
    "They swim at random, so it is never the same twice, and they keep clear of each other. Now and then one lights up by itself. On a touch screen, tap one.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
