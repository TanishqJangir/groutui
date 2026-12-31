import type { ComponentDoc } from "@/registry/types";

export const chromeRibbons: ComponentDoc = {
  slug: "chrome-ribbons",
  name: "Chrome Ribbons",
  component: "ChromeRibbons",
  category: "Liquid",
  description:
    "Ribbons of liquid chrome on white. They come in as one band and part into four, while glints that break into rainbow colours run along them.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Give it a few seconds: the glints run along the band and part where it does",
  file: "chrome-ribbons.tsx",
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import ChromeRibbons and put your hero inside it. The ribbons part to the right, which leaves the top left open for a headline.",
    imports: `import {
  ChromeRibbons,
} from "@/components/ui/chrome-ribbons"`,
    example: `<ChromeRibbons className="min-h-dvh p-10">
  <h1
    className="max-w-xl text-6xl font-medium text-[#17171c]"
  >
    Your headline
  </h1>
</ChromeRibbons>`,
  },
  usageNote:
    "Use dark text and keep it at the top left, above the band. On a tall, narrow page the band lies lower, so there is room for a few more lines. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL. There are no pictures or videos to load. Without WebGL 2, a plain white background stays.",
    "The ribbons sweep in from the left once, when they first come into view.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
