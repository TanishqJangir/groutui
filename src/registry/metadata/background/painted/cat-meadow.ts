import type { ComponentDoc } from "@/registry/types";

export const catMeadow: ComponentDoc = {
  slug: "cat-meadow",
  name: "Cat Meadow",
  component: "CatMeadow",
  category: "Painted",
  description:
    "A ginger and white cat fast asleep on its back in a sunny meadow. It breathes and swings its tail, leaves and butterflies drift by, and the grass bends where the cursor brushes through it.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Brush the grass with your cursor",
  files: ["cat-meadow.tsx"],
  assets: "demo/cat-meadow",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages to install. It needs WebGL 2; without it, a plain green shows.",
  usage: {
    intro: "Import CatMeadow and put your hero inside it. The cat sleeps in the lower half, so keep a headline above it.",
    imports: `import { CatMeadow } from "@/components/ui/cat-meadow"`,
    example: `<CatMeadow className="min-h-dvh px-6 pt-32 text-center">
  <h1 className="text-7xl font-bold text-[#fff8e4]">Your headline</h1>
</CatMeadow>`,
  },
  usageNote: "Use large, light text and keep it in the middle, above the cat. The grass answers the cursor through your content too.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "The idea and the cat's pose come from Taking a Nap by Palak Sharma (palakonweb.in).",
    "The whole cat shows at every size. A phone gets more grass above it and trims the sides.",
    "It stops while it is off screen. With reduced motion turned on, it is a still picture.",
    "Screen readers get one short description of the scene.",
  ],
};
