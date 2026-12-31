import type { ComponentDoc } from "@/registry/types";

export const washDay: ComponentDoc = {
  slug: "wash-day",
  name: "Wash Day",
  component: "WashDay",
  category: "Painted",
  description:
    "Someone has washed the day and hung it out to dry. Dawn, noon, dusk and night are pegged side by side on one line, four painted sheets that lift and settle in the breeze. The wall behind them can be any colour.",
  isNew: true,
  demoContent: true,
  hint: "Sweep the cursor past the washing",
  file: "wash-day.tsx",
  assets: "demo/wash-day",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages to install. The washing needs WebGL 2 and the picture in public/demo/wash-day.",
  usage: {
    intro: "Import WashDay and put your hero inside it. Everything above the line is bare wall, so that is the place for a headline.",
    imports: `import {
  WashDay,
} from "@/components/ui/wash-day"`,
    example: `<WashDay
  wall="#f2c94c"
  className="min-h-dvh px-6 pt-28 text-center"
>
  <h1
    className="text-7xl font-medium tracking-tight"
  >
    Your headline
  </h1>
</WashDay>`,
  },
  usageNote:
    "Set wall to a colour of your brand and choose text that reads well on it. Left out, the wall is light on a light page and dark on a dark one, which follows color-scheme.",
  props: [
    { name: "wall", about: "The colour of the wall, in any form CSS takes, light-dark() included." },
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "The sheets are real cloth: points tied to each other, hung from pegs and pushed by a wind that comes in gusts.",
    "A quick sweep of the cursor stirs the sheets it passes, as if you had walked by. It also works through the content on top.",
    "The shadow falls on whatever colour the wall has. On a dark wall the light is lower and the cord is pale.",
    "On a phone the noon sheet stays in the middle, and the line runs off both sides.",
    "On a long page the washing stays in the window while the content scrolls over it.",
    "With reduced motion it is a still picture. It rests while it is off screen or in a hidden tab.",
    "Until the picture has loaded, or without WebGL 2, the plain wall shows.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
