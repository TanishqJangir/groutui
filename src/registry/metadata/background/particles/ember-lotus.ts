import type { ComponentDoc } from "@/registry/types";

export const emberLotus: ComponentDoc = {
  slug: "ember-lotus",
  name: "Ember Lotus",
  component: "EmberLotus",
  category: "Particles",
  description:
    "A living flower of fine golden dust on near black. Its petals unfold, breathe and sway each in its own time, dust flows along them and drifts off at the tips, and a highlight now and then glides along an edge.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Sweep the cursor past the flower: the loose pollen drifts on the wind it makes",
  file: "ember-lotus.tsx",
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import EmberLotus and put your hero inside it. On a wide screen the flower stands right of the middle, which leaves the dark on the left open for a headline. On a phone it sits low in the middle.",
    imports: `import {
  EmberLotus,
} from "@/components/ui/ember-lotus"`,
    example: `<EmberLotus
  className="min-h-dvh p-6 sm:p-12"
>
  <h1
    className="max-w-sm text-6xl font-medium tracking-tight text-[#fff0dc]"
  >
    Your headline
  </h1>
</EmberLotus>`,
  },
  usageNote: "Use light text and keep it on the left, or above the flower on a phone. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL, from curved petal surfaces, so it is sharp at every size. There are no pictures or 3D models to load. Without WebGL 2, a plain dark background stays.",
    "It opens once, when it first comes into view. After that the petals keep moving, and the pattern does not visibly repeat.",
    "The cursor stirs only the loose pollen. The view of the flower turns by a few degrees at most.",
    "It rests while it is off screen.",
    "With reduced motion it is a still picture of the open flower.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
