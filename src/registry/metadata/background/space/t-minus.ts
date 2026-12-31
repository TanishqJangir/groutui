import type { ComponentDoc } from "@/registry/types";

export const tMinus: ComponentDoc = {
  slug: "t-minus",
  name: "T-Minus",
  component: "TMinus",
  category: "Space",
  description:
    "Starship on its way home, high above the Earth in the last of the sun. It leans back with its black heat shield first: thousands of six-sided tiles on one side, bare steel that mirrors the sky on the other, and the thin blue edge of the air behind it.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Try the props: move the sun over the tiles, or slide dusk until it has set",
  file: "t-minus.tsx",
  assets: "demo/t-minus",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages. The turning Earth and the moving light need WebGL 2.",
  usage: {
    intro: "Import TMinus and put your hero inside it. The open sea on the left is the place for words. On a phone it is at the top.",
    imports: `import {
  TMinus,
} from "@/components/ui/t-minus"`,
    example: `<TMinus
  className="grid min-h-dvh content-center px-10"
>
  <h1
    className="max-w-xl text-7xl font-medium tracking-tight"
  >
    Your headline
  </h1>
</TMinus>`,
  },
  usageNote:
    "It keeps its own colours, whatever the page's theme, and text inside is white unless you give it another colour. For long or small text, dusk={0.5} makes everything darker. For a close look at the tiles, try size={2} position={[0.5, -0.35]}.",
  props: [
    { name: "sun", about: "How far the sun has come round to the heat shield, from 0 (it only grazes the edge) to 1 (it lights the tiles from the front)." },
    { name: "dusk", about: "The hour, from 0 (the last sun) to 1 (night, dark and blue)." },
    { name: "size", about: "How large the ship is. Below about 0.8 the place where its picture ends can come into view." },
    { name: "position", about: "Where the tip of the nose is: from the left and from the top, as parts of the scene. 0 and 1 are its edges. Without it, the ship finds its own place for wide and tall screens." },
    { name: "speed", about: "How fast the Earth turns below and the light moves. 0 holds them still." },
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "The ship was modelled after photographs of the real one and rendered in 3D. Each tile is a separate piece, laid in rows round the hull and cut where the rows meet, as on the real nose.",
    "It was rendered once in the light of the sky and twice in the sun. The page mixes the three live, so the light can creep over the tiles.",
    "Nothing reacts to the cursor, so it never competes with your page.",
    "On a long page the scene stays in the window while the content scrolls over it.",
    "With reduced motion the Earth and the light stand still. It rests while it is off screen or in a hidden tab.",
    "Without WebGL 2 the same picture stays, without the movement.",
    "The Earth is a NASA photograph taken from the International Space Station (ISS068-E-022267), with its colours deepened. NASA does not endorse this component.",
    "A tribute to SpaceX's Starship. It uses no pictures or logos of theirs and has no link with the company.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
