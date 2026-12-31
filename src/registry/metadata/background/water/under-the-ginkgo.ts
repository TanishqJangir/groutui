import type { ComponentDoc } from "@/registry/types";

export const underTheGinkgo: ComponentDoc = {
  slug: "under-the-ginkgo",
  name: "Under the Ginkgo",
  component: "UnderTheGinkgo",
  category: "Water",
  description:
    "A dark pond on the one day a year a ginkgo drops its leaves. Long-finned koi glide out from under a drift of gold, and every ripple rocks the leaves it passes.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Click the water or a koi, or hold the cursor still and one comes to look",
  file: "under-the-ginkgo.tsx",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages. Needs WebGL 2.",
  usage: {
    intro:
      "Import UnderTheGinkgo and put your section inside it. The leaves gather on the right and along the bottom, so the middle and the left stay clear for words.",
    imports: `import {
  UnderTheGinkgo,
} from "@/components/ui/under-the-ginkgo"`,
    example: `<UnderTheGinkgo
  className="grid min-h-dvh content-center px-10"
>
  <h1
    className="max-w-xl text-6xl tracking-tight text-balance"
  >
    Your headline
  </h1>
</UnderTheGinkgo>`,
  },
  usageNote:
    "It keeps its own colours in light and dark mode, and text inside is a warm white unless you give it another colour. For red maple weather try leaf=\"#c43d1c\" water=\"#0c1f1a\", and for plain water with only koi set leaves to 0.",
  props: [
    { name: "fish", about: "How many koi there are, up to 16. The first six are six different varieties." },
    { name: "leaves", about: "How thickly the leaves lie. 0 leaves the water bare, and nothing falls." },
    { name: "leaf", about: "The colour of the leaves, as a hex colour. Each one varies a little around it." },
    { name: "water", about: "The colour of the deep water, as a hex colour." },
    { name: "sky", about: "The colour of the evening sky mirrored in the water, as a hex colour." },
    { name: "ripple", about: "How strongly waves bend what is below them and catch the light." },
    { name: "speed", about: "How fast everything moves. 1 is normal, 0 stops it." },
    { name: "startle", about: "Whether a koi darts away when it is clicked." },
    { name: "className", about: "Extra classes. Height sets the size of the pond; the width is always full." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "The waves are simulated, so rings cross each other, rock the leaves and gather light on the floor below.",
    "The koi are real varieties. The blue-grey one with bronze patches is an ochiba, named after autumn leaves fallen on water.",
    "On a touch screen a tap does what a click does, and the page still scrolls.",
    "On a long page the pond stays in the window while the content scrolls over it.",
    "With reduced motion the pond is a still picture. It rests while it is off screen.",
    "Without WebGL 2 a plain box in the colour of the water takes its place.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
