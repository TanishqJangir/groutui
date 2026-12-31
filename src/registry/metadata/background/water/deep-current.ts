import type { ComponentDoc } from "@/registry/types";

export const deepCurrent: ComponentDoc = {
  slug: "deep-current",
  name: "Deep Current",
  component: "DeepCurrent",
  category: "Water",
  description:
    "Dark, deep water that never stands still. The surface rolls overhead, sunlight falls in slow shafts, and glowing particles ride soft currents. The cursor is a faint light that wakes the ones near it.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor slowly: its light wakes the particles, and the view leans with it",
  file: "deep-current.tsx",
  assets: "demo/deep-current",
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import DeepCurrent and put your hero inside it. The sunlight falls on the right, which leaves the dark water in the middle and on the left for your content.",
    imports: `import {
  DeepCurrent,
} from "@/components/ui/deep-current"`,
    example: `<DeepCurrent
  className="min-h-dvh p-10 text-white"
>
  <h1 className="max-w-md text-7xl">
    Your headline
  </h1>
</DeepCurrent>`,
  },
  usageNote:
    "Use light text and keep it in the middle or a little left of it, above the currents. Keep it clear of the bright surface at the top. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "The water starts from one picture. WebGL moves its surface, light and currents, and draws every particle live. Without WebGL 2, the still picture stays.",
    "On a touch screen, drag a finger to move the light.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
