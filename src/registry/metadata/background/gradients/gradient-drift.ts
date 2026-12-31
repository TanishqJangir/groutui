import type { ComponentDoc } from "@/registry/types";

export const gradientDrift: ComponentDoc = {
  slug: "gradient-drift",
  name: "Gradient Drift",
  component: "GradientDrift",
  category: "Gradients",
  description:
    "A gradient that drifts in slow waves, printed in halftone dots. Or pick another of its nine surfaces, from grain and dither to ribbed glass, smoke and liquid metal, in any of four shapes.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: 'Drag it around, or open "Try the props" to change the type, shape and colours',
  file: "gradient-drift.tsx",
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import GradientDrift, pick a type and a shape, and put your hero inside it.",
    imports: `import {
  GradientDrift,
} from "@/components/ui/gradient-drift"`,
    example: `<GradientDrift
  type="halftone"
  shape="mesh"
  className="flex min-h-dvh items-end p-10"
>
  <h1
    className="max-w-xl rounded-3xl bg-[#07080f] p-8 text-6xl font-semibold text-[#fff0dc]"
  >
    Your headline
  </h1>
</GradientDrift>`,
  },
  usageNote:
    "The colours move behind your text, so put it on a solid panel, or use the ribbon shape and keep to the dark above it. It looks the same in light and dark mode.",
  props: [
    { name: "type", about: "The surface: halftone dots, dither, big pixels, grain, smooth, thin threads, ribbed glass, smoke or liquid metal." },
    { name: "shape", about: "How the colours lie: a mesh of soft points, a straight fade, rings from the bottom right corner, or one curving ribbon." },
    { name: "colors", about: "Five hex colours, such as #1f4bff, in order. The first is the background, and the list ends on it again." },
    { name: "size", about: "How large the shape is. 2 is twice as large." },
    { name: "speed", about: "How fast it drifts. At 1 a ribbon's wave passes in about nine seconds; 0 holds it still." },
    { name: "texture", about: "How coarse the surface is. At 1 the halftone dots are 15 pixels apart. The smooth type has no texture." },
    { name: "draggable", about: "Lets a mouse or pen drag the gradient around. A finger still scrolls the page." },
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL. There are no pictures or videos to load. Without WebGL 2, the first colour stays as a plain background.",
    "Colours are blended in OKLab, so the middle of a blend stays bright instead of turning grey.",
    "The dots, cells and grain stay still while the colours move, so nothing flickers.",
    "A press on text, a link or a button does not drag, so text can still be selected.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
