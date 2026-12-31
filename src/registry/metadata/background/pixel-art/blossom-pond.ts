import type { ComponentDoc } from "@/registry/types";

export const blossomPond: ComponentDoc = {
  slug: "blossom-pond",
  name: "Blossom Pond",
  component: "BlossomPond",
  category: "Pixel art",
  description:
    "A pixel-art garden pond in cherry blossom season. Six koi glide past lotus pads and under a red bridge, a waterfall runs, and petals drift on the water.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Click the water for ripples, or a koi to startle it",
  file: "blossom-pond.tsx",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages. Needs WebGL 2.",
  usage: {
    intro: "Import BlossomPond and set its height with a class. It fills the full width, and the garden is laid out to fit any shape. Anything inside sits on top.",
    imports: `import {
  BlossomPond,
} from "@/components/ui/blossom-pond"`,
    example: `<BlossomPond
  className="h-96 rounded-xl"
/>`,
  },
  usageNote:
    "The pond has its own colours and looks the same in light and dark mode. The water is lively, so give small text a card of its own.",
  props: [
    { name: "fish", about: "How many koi there are, up to 16. The first six have six different coats." },
    { name: "speed", about: "How fast everything moves. 1 is normal, 0 stops it." },
    { name: "pixelSize", about: "Size of one square pixel of the art, in CSS pixels. A quarter smaller where there is little room." },
    { name: "startle", about: "Whether a koi darts away when it is clicked." },
    { name: "className", about: "Extra classes. Height sets the size of the pond; the width is always full." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "The waves are simulated: rings cross each other, rock the lotus pads and carry the petals along.",
    "On a touch screen a tap does what a click does, and the page still scrolls.",
    "On a long page the pond stays in the window while the content scrolls over it.",
    "With reduced motion the pond is a still picture. It rests while it is off screen.",
    "Without WebGL 2 a plain green box takes its place.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
