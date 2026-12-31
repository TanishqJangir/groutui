import type { ComponentDoc } from "@/registry/types";

export const foldingFans: ComponentDoc = {
  slug: "folding-fans",
  name: "Folding Fans",
  component: "FoldingFans",
  category: "Patterns",
  description:
    "A wall of pleated paper fans, laid over one another like scales. They snap shut and flick open with a new print on them, one after the next, until the whole wall has changed. Behind your words the fans are blank paper.",
  isNew: true,
  demoContent: true,
  hint: "Run over the fans to flick them, or press one to set off the whole wall",
  file: "folding-fans.tsx",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages, pictures or WebGL.",
  usage: {
    intro: "Import FoldingFans and put your page inside it. It finds your text, pictures and buttons by itself and puts blank fans behind them.",
    imports: `import {
  FoldingFans,
} from "@/components/ui/folding-fans"`,
    example: `<FoldingFans
  className="grid min-h-dvh place-items-center px-6 text-center"
>
  <h1
    className="max-w-3xl text-7xl font-semibold tracking-tight"
  >
    Your headline
  </h1>
</FoldingFans>`,
  },
  usageNote:
    "Your text sits on paper in the ground colour, so choose the two together. Left alone, the ground is pink on a light page and dark wine on a dark one, which follows color-scheme.",
  props: [
    { name: "ground", about: "The colour of the wall and of the blank fans, in any form CSS takes, light-dark() included." },
    { name: "colors", about: "The colours of the prints, best four. The first three do most of the work and the fourth is the low sun." },
    { name: "size", about: "How wide an open fan is, in pixels. It gives a little so that whole fans fit, and a phone gets two or three across." },
    { name: "className", about: "Extra classes. Height sets the size of the wall; the width is always full." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "The fans start shut and open from the bottom up. After that a wave crosses the wall every nine seconds or so and leaves another pattern behind.",
    "Move over a fan and it shuts and opens with the next print, which it keeps. Press or tap one and the change spreads from there.",
    "The fans behind your words hold still, so leave some margin round your content for the pattern.",
    "With reduced motion the fans are simply open, and you can still press one to change its print. It rests while it is off screen or in a hidden tab.",
    "Decorative: the wall is hidden from assistive technology.",
  ],
};
