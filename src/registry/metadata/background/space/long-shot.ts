import type { ComponentDoc } from "@/registry/types";

export const longShot: ComponentDoc = {
  slug: "long-shot",
  name: "Long Shot",
  component: "LongShot",
  category: "Space",
  description:
    "A long white ship crossing over a world of marbled green cloud. Sunlight along its hull, planet light underneath, and a sky below it that never stops turning over. Inspired by the Hail Mary.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Try the props: new colours for the clouds also change the light on the hull",
  file: "long-shot.tsx",
  assets: "demo/long-shot",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages. The moving clouds need WebGL 2.",
  usage: {
    intro: "Import LongShot and put your hero inside it. The left side lies in dusk, so that is the place for words.",
    imports: `import {
  LongShot,
} from "@/components/ui/long-shot"`,
    example: `<LongShot
  className="grid min-h-dvh content-center px-10"
>
  <h1
    className="max-w-xl text-7xl font-medium tracking-tight"
  >
    Your headline
  </h1>
</LongShot>`,
  },
  usageNote:
    "It is always dark on the left, whatever the page's theme, and text inside is a warm white unless you give it another colour. For words in the middle, make the ship smaller and move it down: size={0.5} position={[0.5, 0.7]}.",
  props: [
    { name: "size", about: "How large the ship is." },
    { name: "position", about: "Where the ship is: from the left and from the top, each from 0 to 1." },
    { name: "colours", about: "The world below, as four hex colours: its shadows, its clouds, their bright crests, and the storm. The light on the hull follows them." },
    { name: "sun", about: "How strong the sunlight on the ship is." },
    { name: "glow", about: "How much light the ship catches from the clouds below." },
    { name: "speed", about: "How fast the clouds pass. 0 holds them still." },
    { name: "shade", about: "How dark the left side is. At 0 it is day everywhere, which leaves words less easy to read." },
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "The ship was modelled for this scene and rendered in 3D, once lit by the sun and once by the planet. The page mixes the two live, so the hull turns orange as the storm passes under it.",
    "The clouds are not a picture. A wind carries their colour along for a while before the scene opens, which draws it out into curls.",
    "Nothing reacts to the cursor, so it never competes with your page.",
    "On a long page the scene stays in the window while the content scrolls over it.",
    "With reduced motion the clouds stand still. It rests while it is off screen or in a hidden tab.",
    "Without WebGL 2 the ship stays, over a plain dark sky.",
    "A tribute to the ship in the film Project Hail Mary. It uses nothing from the film and has no link with its makers.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
