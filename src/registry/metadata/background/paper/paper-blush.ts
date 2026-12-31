import type { ComponentDoc } from "@/registry/types";

export const paperBlush: ComponentDoc = {
  slug: "paper-blush",
  name: "Paper Blush",
  component: "PaperBlush",
  category: "Paper",
  description:
    "White paper cut into petals that slowly lift and settle. Only their undersides are painted, so you never see the colour itself, just the glow it throws onto the white. In dark mode the lamp goes out and the paint lights the paper.",
  isNew: true,
  demoContent: true,
  hint: "Brush over the petals, and click to send a ring through them",
  file: "paper-blush.tsx",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages to install. The paper needs WebGL 2.",
  usage: {
    intro: "Import PaperBlush and put your hero inside it, or wrap a whole page. Set colors to your brand colours.",
    imports: `import {
  PaperBlush,
} from "@/components/ui/paper-blush"`,
    example: `<PaperBlush
  className="min-h-dvh px-6 pt-40 text-center"
>
  <h1
    className="text-7xl font-medium tracking-tight"
  >
    Your headline
  </h1>
</PaperBlush>`,
  },
  usageNote:
    "It is light or dark with the page's color-scheme, so set color-scheme when your theme changes. Text inside gets a matching colour unless you give it your own. Bright, saturated colours glow best. In dark mode, keep small text at medium weight or on a panel, as the glow moves behind it.",
  props: [
    { name: "colors", about: "The paint under the petals, from the heart of the flower outwards. One or more CSS colours." },
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "The petals sit like the seeds of a sunflower, each turned a golden angle from the one before.",
    "The light is worked out, not painted on: each petal casts a real shadow, and its underside shines on the paper around it.",
    "Brushing against the petals lifts them, and brushing with them smooths them down. It also works through the content on top.",
    "On a long page the paper stays in the window while the content scrolls over it.",
    "Drawn in code with WebGL 2. There are no pictures to load. Without it, a plain background stays.",
    "With reduced motion the scene is a still picture, and it still follows light and dark mode.",
    "It rests while it is off screen or in a hidden tab.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
