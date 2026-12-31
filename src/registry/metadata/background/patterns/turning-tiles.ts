import type { ComponentDoc } from "@/registry/types";

export const turningTiles: ComponentDoc = {
  slug: "turning-tiles",
  name: "Turning Tiles",
  component: "TurningTiles",
  category: "Patterns",
  description:
    "A wall of patterned tiles that never settles on one pattern. Each tile holds a piece of a flower or a ring, and as they turn, a quarter at a time, the pieces join up into something new. Behind your words the tiles stay plain.",
  isNew: true,
  demoContent: true,
  hint: "Run over the tiles to turn them, or press one to swap it",
  file: "turning-tiles.tsx",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages, pictures or WebGL.",
  usage: {
    intro: "Import TurningTiles and put your page inside it. It finds your text, pictures and buttons by itself and leaves plain tiles behind them.",
    imports: `import {
  TurningTiles,
} from "@/components/ui/turning-tiles"`,
    example: `<TurningTiles
  className="grid min-h-dvh place-items-center px-6 text-center"
>
  <h1
    className="max-w-3xl text-7xl font-semibold tracking-tight"
  >
    Your headline
  </h1>
</TurningTiles>`,
  },
  usageNote:
    "Your text sits straight on the ground colour, so choose the two together. Left alone, the ground is mustard on a light page and bottle green on a dark one, which follows color-scheme.",
  props: [
    { name: "ground", about: "The colour of the tiles, in any form CSS takes, light-dark() included." },
    { name: "colors", about: "The colours of the pattern, best three. The first and third are the flowers, the second the rings." },
    { name: "size", about: "How wide a tile is, in pixels. It gives a little so that whole tiles fit, and a phone gets at least five across." },
    { name: "className", about: "Extra classes. Height sets the size of the wall; the width is always full." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "Every few seconds a wave of quarter turns crosses the wall, and the whole pattern changes with it.",
    "Move over a tile and it turns and stays that way. Press or tap one and another goes up in its place.",
    "In each row the tiles from your first word to your last stay plain, so leave some margin round your content for the pattern.",
    "With reduced motion nothing turns, but you can still press a tile to swap it. It rests while it is off screen or in a hidden tab.",
    "Decorative: the wall is hidden from assistive technology.",
  ],
};
