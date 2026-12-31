import type { ComponentDoc } from "@/registry/types";

export const hilltopSunset: ComponentDoc = {
  slug: "hilltop-sunset",
  name: "Hilltop Sunset",
  component: "HilltopSunset",
  category: "Painted",
  description:
    "Someone with a laptop sits under a tree on a hill and watches the sun go down over misty mountains, below a wide, papery sky.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Turn on the demo content to see a page on it",
  file: "hilltop-sunset.tsx",
  assets: "demo/hilltop-sunset",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages to install.",
  usage: {
    intro: "Import HilltopSunset and put your hero inside it. The hill fills the lower half, which leaves the sky for your content.",
    imports: `import {
  HilltopSunset,
} from "@/components/ui/hilltop-sunset"`,
    example: `<HilltopSunset
  className="min-h-dvh px-6 pt-32 text-center"
>
  <h1
    className="text-7xl font-light text-[#17332a]"
  >
    Your headline
  </h1>
</HilltopSunset>`,
  },
  usageNote: "Use dark text and keep it in the middle of the sky, clear of the tree on the left. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "It is one still picture, with no script to run.",
    "On a short, wide screen a little of the grass is hidden, to keep more sky. On a phone the sky is taller, and the view stays on the one who sits there.",
    "Decorative: the picture is hidden from assistive technology.",
  ],
};
