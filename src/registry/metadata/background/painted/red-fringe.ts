import type { ComponentDoc } from "@/registry/types";

export const redFringe: ComponentDoc = {
  slug: "red-fringe",
  name: "Red Fringe",
  component: "RedFringe",
  category: "Painted",
  description:
    "An inked portrait on plain grey-blue canvas. A red bob hides the eyes, a few loose hairs drift out to the sides, and the rest is empty.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Turn on the demo content to see a page on it",
  file: "red-fringe.tsx",
  assets: "demo/red-fringe",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages to install.",
  usage: {
    intro: "Import RedFringe and put your hero inside it. The portrait fills the lower half, which leaves the plain upper half for your content.",
    imports: `import {
  RedFringe,
} from "@/components/ui/red-fringe"`,
    example: `<RedFringe
  className="min-h-dvh px-6 pt-32 text-center"
>
  <h1 className="text-7xl text-[#33201a]">
    Your headline
  </h1>
</RedFringe>`,
  },
  usageNote: "Use dark text and keep it in the upper half. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "It is one still picture, made with AI, with no script to run.",
    "The portrait stays in the middle at any width. On a short, wide screen the picture moves down, so almost half the height stays free for your content.",
    "Decorative: the picture is hidden from assistive technology.",
  ],
};
