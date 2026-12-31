import type { ComponentDoc } from "@/registry/types";

export const halfUnder: ComponentDoc = {
  slug: "half-under",
  name: "Half Under",
  component: "HalfUnder",
  category: "Painted",
  description:
    "A painted portrait of a face under green water up to the eyes. Above the waves the dark hair turns into snowy mountains, with a red sun behind them and a wide, pale sky.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Turn on the demo content to see a page on it",
  file: "half-under.tsx",
  assets: "demo/half-under",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages to install.",
  usage: {
    intro: "Import HalfUnder and put your hero inside it. The face fills the lower half, which leaves the sky for your content.",
    imports: `import {
  HalfUnder,
} from "@/components/ui/half-under"`,
    example: `<HalfUnder
  className="min-h-dvh px-6 pt-32 text-center"
>
  <h1
    className="text-7xl font-extralight text-[#12302c]"
  >
    Your headline
  </h1>
</HalfUnder>`,
  },
  usageNote: "Use dark text and keep it in the upper half, in the sky. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "It is one still picture, with no script to run.",
    "The whole scene, from the sun to the shoulders, shows on every normal desktop, laptop and tablet window. A wider window shows more sea at the sides, and a phone trims the sides.",
    "Decorative: the picture is hidden from assistive technology.",
  ],
};
