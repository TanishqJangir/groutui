import type { ComponentDoc } from "@/registry/types";

export const catMeadow: ComponentDoc = {
  slug: "cat-meadow",
  name: "Cat Meadow",
  component: "CatMeadow",
  category: "Painted",
  description:
    "A calico cat fast asleep on a sunny meadow, with grass that sways, and bends where the cursor brushes through it, by Palak Sharma. All of it is drawn in code.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Brush the grass with your cursor",
  files: ["taking-a-nap/cat-meadow.tsx", "taking-a-nap/meadow.ts", "taking-a-nap/grass.ts", "taking-a-nap/sound.ts"],
  dependencies: [],
  requirements:
    "React and Tailwind CSS v4. There are no other packages to install. Keep the four files together in one folder.",
  usage: {
    intro: "Import CatMeadow and put your hero inside it. The cat sleeps in the lower half, so keep a headline above it.",
    imports: `import { CatMeadow } from "@/components/ui/taking-a-nap/cat-meadow"`,
    example: `<CatMeadow className="min-h-dvh">
  <h1 className="pointer-events-none pt-32 text-center text-6xl font-bold text-white">
    Your headline
  </h1>
</CatMeadow>`,
  },
  usageNote:
    "Large white text reads well above the cat. Content on top catches the cursor, so give plain text pointer-events-none to let the grass answer through it.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Designed and first built by Palak Sharma (palakonweb.in).",
    "Painted on a 2D canvas, with the moving grass drawn by WebGL 2. Without WebGL 2 the grass sways but does not answer the cursor. There are no pictures to load.",
    "It makes no sound. The scene file, meadow.ts, needs grass.ts and sound.ts.",
    "It rests while off screen or in a hidden tab.",
    "With reduced motion the scene is a still picture.",
    "Screen readers get one short description of the scene.",
  ],
};
