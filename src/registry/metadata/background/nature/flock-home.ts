import type { ComponentDoc } from "@/registry/types";

export const flockHome: ComponentDoc = {
  slug: "flock-home",
  name: "Flock Home",
  component: "FlockHome",
  category: "Nature",
  description:
    "A flock winds down through soft green hills in one long white line, on its way home. A sheepdog keeps an eye on it, and runs along the flock to wherever your cursor is. On a dark page the moon is out.",
  isNew: true,
  demoContent: true,
  hint: "Move over the hills to call the dog",
  file: "flock-home.tsx",
  assets: "demo/flock-home",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages to install. The scene needs the three files in public/demo/flock-home.",
  usage: {
    intro: "Import FlockHome and put your hero inside it. The sky above the hills is the place for a headline.",
    imports: `import {
  FlockHome,
} from "@/components/ui/flock-home"`,
    example: `<FlockHome
  className="min-h-dvh px-6 pt-28 text-center"
>
  <h1 className="text-7xl font-medium">
    Your headline
  </h1>
</FlockHome>`,
  },
  usageNote: "Text is dark by day and light by night on its own. Keep it on the sky, and leave the hills to the flock.",
  props: [
    { name: "sheep", about: "How many sheep are on the trail." },
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "It follows light and dark mode: low sun by day, moonlight and stars by night.",
    "The hills are two small pictures made for this background, and only the one in use is loaded. The sheep and the dog are drawn in code.",
    "There is always a black sheep or two in the flock.",
    "With reduced motion it is a still picture. It rests while it is off screen or in a hidden tab.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
