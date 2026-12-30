import type { ComponentDoc } from "@/registry/types";

export const looseThread: ComponentDoc = {
  slug: "loose-thread",
  name: "Loose Thread",
  component: "LooseThread",
  category: "Painted",
  description:
    "A magpie embroidered in silk has found the loose end of the sun. It pulls the gold thread out, loop by loop, and winds it into a nest. As the sun goes, night falls and the nest begins to glow. Then the thread runs back, and it is day again.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Pluck the gold thread, and move the light over the silk",
  files: ["loose-thread/loose-thread.tsx", "loose-thread/stitches.ts", "loose-thread/silk.ts"],
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages to install. Keep the three files together in one folder. The scene needs WebGL 2.",
  usage: {
    intro: "Import LooseThread and put your hero inside it. The bird, the sun and the thread keep to the lower part, so keep a headline above them.",
    imports: `import { LooseThread } from "@/components/ui/loose-thread/loose-thread"`,
    example: `<LooseThread className="min-h-dvh px-6 pt-28 text-center">
  <h1 className="text-7xl font-medium tracking-tight text-[#fbeedd]">Your headline</h1>
</LooseThread>`,
  },
  usageNote: "Use light text and keep it in the upper part, in the middle or on the left. It reads well by day and by night. The scene looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Every stitch is drawn in code with WebGL 2, as a round, twisted thread that shines where it lies across the light. There are no pictures to load.",
    "The cursor carries the light. Sweep across the gold thread and it swings, and the bird holds on tighter. Both also work through the content on top.",
    "A whole day lasts about a minute.",
    "With reduced motion the scene is a still picture.",
    "It rests while it is off screen or in a hidden tab.",
    "Without WebGL 2 the plain red cloth stays, so light text still reads well.",
    "Screen readers get one short description of the scene.",
  ],
};
