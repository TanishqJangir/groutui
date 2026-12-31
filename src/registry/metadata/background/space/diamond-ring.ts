import type { ComponentDoc } from "@/registry/types";

export const diamondRing: ComponentDoc = {
  slug: "diamond-ring",
  name: "Diamond Ring",
  component: "DiamondRing",
  category: "Space",
  description:
    "A total eclipse of the sun, with your words on the dark face of the moon. Threads of silver light stream out behind it, and one last bead of sunlight slides round the edge after your cursor.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor round the moon, and the diamond follows",
  file: "diamond-ring.tsx",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages. Needs WebGL 2.",
  usage: {
    intro: "Import DiamondRing and put a few short lines in the middle of it. The dark disc is the place for words.",
    imports: `import {
  DiamondRing,
} from "@/components/ui/diamond-ring"`,
    example: `<DiamondRing
  className="grid min-h-dvh place-content-center text-center"
>
  <h1
    className="max-w-md text-6xl tracking-tight text-balance"
  >
    Your headline
  </h1>
</DiamondRing>`,
  },
  usageNote:
    "It is always night, whatever the page's theme, and text inside is a warm white unless you give it another colour. For words beside the eclipse, make it smaller and move it over: size={0.6} position={[0.72, 0.5]}.",
  props: [
    { name: "size", about: "How large the moon is. At 1 it nearly fills the height of the scene, or the width on a phone." },
    { name: "position", about: "Where its centre is: from the left and from the top, each from 0 to 1." },
    { name: "angle", about: "Where the bead of sunlight rests, in degrees, counted anticlockwise from the right." },
    { name: "follow", about: "Whether the bead slides round after the cursor." },
    { name: "diamond", about: "How bright the bead is. At 0 the eclipse is complete." },
    { name: "corona", about: "How bright the streaming light around the moon is." },
    { name: "colour", about: "The tint of that light, as a hex colour." },
    { name: "sky", about: "The colour of the sky, as a hex colour." },
    { name: "speed", about: "How fast the light drifts outwards. 0 holds it still." },
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "The threads follow a small model of the sun's magnetic field, which is what shapes them in a real eclipse. That is why they loop near the edge and run straight further out.",
    "Inside the disc the glare is held back, so words stay clear wherever the bead goes.",
    "On a touch screen the bead rests at its angle.",
    "On a long page the scene stays in the window while the content scrolls over it.",
    "With reduced motion the light stands still, and the bead moves to the cursor without sliding. It rests while it is off screen or in a hidden tab.",
    "Without WebGL 2 a plain dark disc with a soft glow takes its place.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
