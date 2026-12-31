import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const pixelValley: ComponentDoc = {
  slug: "pixel-valley",
  name: "Pixel Valley",
  component: "PixelValley",
  category: "Pixel art",
  description:
    "A valley of square pixels that slowly shimmer. Clean paper at the top falls through pale and bright blue, or any colour you pick, to near black at the foot.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: 'Open "Try the props" to change the colour',
  file: "pixel-valley.tsx",
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import PixelValley and put your hero inside it. The top and middle stay clear for a headline.",
    imports: `import {
  PixelValley,
} from "@/components/ui/pixel-valley"`,
    example: `<PixelValley className="min-h-dvh">
  <h1
    className="pt-40 text-center text-6xl font-medium text-[#0b0c10]"
  >
    Your headline
  </h1>
</PixelValley>`,
  },
  usageNote:
    "Use dark text, centred in the upper half: the slopes climb highest at the sides. It looks the same in light and dark mode.",
  props: [
    { name: "color", about: "The colour of the slopes, as a hex such as #3369d4. The pale and dark shades are made from it." },
    { name: "speed", about: "How fast the pixels shimmer. 2 is normal, 0 holds them still." },
    { name: "className", about: "Extra classes. Height sets the size of the scene and of its pixels; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn on a plain 2D canvas, so it needs no WebGL and loads no pictures.",
    "The scene is always 44 pixels tall, so the valley keeps its shape on any screen.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
