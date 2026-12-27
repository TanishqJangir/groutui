import type { ComponentDoc } from "@/registry/types";

export const humpback: ComponentDoc = {
  slug: "humpback",
  name: "Humpback",
  component: "Humpback",
  category: "Water",
  description:
    "A humpback whale rising out of the deep towards the light. It rows with its long fins, sunlight ripples over its back, and the cursor is a diver's torch.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor over the whale: it shines a torch on the skin and the plankton",
  files: ["humpback.tsx"],
  assets: "demo/humpback",
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import Humpback and put your hero inside it. The whale swims on the right, which leaves the dark water on the left for your content.",
    imports: `import { Humpback } from "@/components/ui/humpback"`,
    example: `<Humpback className="min-h-dvh p-10 text-white">
  <h1 className="max-w-md text-7xl">Your headline</h1>
</Humpback>`,
  },
  usageNote:
    "Use light text and keep it on the left. On a tall, narrow page the whale fills the upper half, so put your text in the lower half there. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "The whale is made from a photo by Christopher Michel under CC BY 2.0, so credit the photographer on your site. photos.txt, next to the pictures, has the link.",
    "The water, the surface, the light and the way the whale moves are drawn live with WebGL. Without WebGL 2, plain blue water stays.",
    "On a touch screen, drag a finger to shine the torch.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
