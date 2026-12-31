import type { ComponentDoc } from "@/registry/types";

export const longShadows: ComponentDoc = {
  slug: "long-shadows",
  name: "Long Shadows",
  component: "LongShadows",
  category: "City",
  description:
    "A sunny square seen from straight above, late in the day. People are only hats and shoulders from up there, and their long shadows tell the rest: a dog on its lead, a red balloon, a cyclist with a scarf. The ground can be any colour.",
  isNew: true,
  demoContent: true,
  hint: "Point at someone and they wave",
  file: "long-shadows.tsx",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages, pictures or WebGL.",
  usage: {
    intro: "Import LongShadows and put your hero inside it. People keep to the lower part, so the open ground above them is the place for a headline.",
    imports: `import {
  LongShadows,
} from "@/components/ui/long-shadows"`,
    example: `<LongShadows
  ground="#8fd0c4"
  className="min-h-dvh px-6 pt-28 text-center"
>
  <h1
    className="text-7xl font-semibold tracking-tight"
  >
    Your headline
  </h1>
</LongShadows>`,
  },
  usageNote:
    "Set ground to a colour of your brand and choose text that reads well on it. The shadows mix their own colour from it. Left out, the ground is light on a light page and dark on a dark one, which follows color-scheme.",
  props: [
    { name: "ground", about: "The colour of the square, in any form CSS takes, light-dark() included." },
    { name: "people", about: "How busy the square is on a wide page, from 1 to 12. A narrow page gets fewer." },
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "Everyone is a small figure in three dimensions, drawn once from above and once along the light, so each shadow is the true one.",
    "Point at a person or their shadow and they stop to wave. On a phone, tap them. It also works through the content on top.",
    "On a low page people pass further down, and some are there only as shadows that reach into it.",
    "On a long page the square stays in the window while the content scrolls over it.",
    "With reduced motion it is a still picture. It rests while it is off screen or in a hidden tab.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
