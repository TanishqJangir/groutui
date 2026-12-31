import type { ComponentDoc } from "@/registry/types";

export const blueCurls: ComponentDoc = {
  slug: "blue-curls",
  name: "Blue Curls",
  component: "BlueCurls",
  category: "Painted",
  description:
    "An inked portrait on plain blush pink canvas. A big, round cloud of ink-blue curls hides the eyes, over a jumper in the same blue.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Turn on the demo content to see a page on it",
  file: "blue-curls.tsx",
  assets: "demo/blue-curls",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages to install.",
  usage: {
    intro: "Import BlueCurls and put your hero inside it. The portrait fills the lower half, which leaves the plain upper half for your content.",
    imports: `import {
  BlueCurls,
} from "@/components/ui/blue-curls"`,
    example: `<BlueCurls
  className="min-h-dvh px-6 pt-32 text-center"
>
  <h1 className="text-7xl text-[#14284f]">
    Your headline
  </h1>
</BlueCurls>`,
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
