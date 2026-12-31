import type { ComponentDoc } from "@/registry/types";

export const combedMarble: ComponentDoc = {
  slug: "combed-marble",
  name: "Combed Marble",
  component: "CombedMarble",
  category: "Patterns",
  description:
    "Marbled paper, the kind inside the covers of old books. Stripes of wet paint are combed into feathers and shells, and every so often another comb goes through and leaves a new pattern. Your cursor drags the paint along like a stylus.",
  isNew: true,
  demoContent: true,
  hint: "Draw through the paint with your cursor",
  file: "combed-marble.tsx",
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import CombedMarble and put your page inside it. Give your words a label of their own, as on the cover of a notebook.",
    imports: `import {
  CombedMarble,
} from "@/components/ui/combed-marble"`,
    example: `<CombedMarble
  className="grid min-h-dvh place-items-center px-6"
>
  <div
    className="max-w-xl bg-[light-dark(#fffdf8,#0b1026)] px-10 py-14 text-center"
  >
    <h1
      className="text-6xl font-semibold tracking-tight"
    >
      Your headline
    </h1>
  </div>
</CombedMarble>`,
  },
  usageNote:
    "The pattern is strong from edge to edge, so words are only easy to read on a plain label or card. Left alone, the paint is blue and cream on a light page and midnight blue on a dark one, which follows color-scheme.",
  props: [
    { name: "colors", about: "Five paints, in any form CSS takes, light-dark() included. The first is also the plain colour before the paint is there, the second the pale lines, and the fourth the accent." },
    { name: "size", about: "The gap between two teeth of the fine comb, in pixels. Smaller makes a finer pattern." },
    { name: "speed", about: "How fast the paint drifts and how often a comb comes. 0 stops it on the first stripes." },
    { name: "className", about: "Extra classes. Height sets the size of the paper; the width is always full." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "It starts as plain stripes, which the first comb pulls into feathers from the top down. A new comb comes every fifteen seconds.",
    "What the cursor drags settles back within seconds. A finger scrolls the page as usual.",
    "On a long page the paper stays in the window while your content scrolls over it.",
    "With reduced motion it is a still sheet of marbled paper. It rests while it is off screen or in a hidden tab.",
    "Decorative: the paper is hidden from assistive technology.",
  ],
};
