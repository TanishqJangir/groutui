import type { ComponentDoc } from "@/registry/types";

export const longExposure: ComponentDoc = {
  slug: "long-exposure",
  name: "Long Exposure",
  component: "LongExposure",
  category: "Space",
  description:
    "The Milky Way, gathering slowly like a photograph with the shutter left open. On a dark page it is the night sky. On a light one it is the glass negative of it, stars in ink, and the one develops into the other as you switch.",
  isNew: true,
  demoContent: true,
  hint: "Switch between light and dark to develop the plate",
  file: "long-exposure.tsx",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages or pictures. The galaxy needs WebGL 2.",
  usage: {
    intro: "Import LongExposure and put your hero inside it. The upper left is the emptiest part of the sky, so that is the place for a headline.",
    imports: `import {
  LongExposure,
} from "@/components/ui/long-exposure"`,
    example: `<LongExposure
  className="min-h-dvh px-10 pt-32"
>
  <h1
    className="max-w-3xl text-7xl tracking-tight"
  >
    Your headline
  </h1>
</LongExposure>`,
  },
  usageNote:
    "It follows the page's color-scheme, so set color-scheme when your theme changes. To keep one look in both, set look. For a centred headline, lay the galaxy low and level: tilt={6} core={[0.55, 0.8]}.",
  props: [
    { name: "look", about: "The night sky or the glass plate. Left out, it is the sky on a dark page and the plate on a light one." },
    { name: "tilt", about: "How steeply the galaxy climbs to the right, in degrees. Below 0 it falls instead." },
    { name: "core", about: "Where its bright heart lies: from the left and from the top, each from 0 to 1. Move it away from your words." },
    { name: "exposure", about: "How much light is let in. Lower is calmer behind text, higher shows more." },
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "The galaxy is worked out, not drawn: each point looks out from where the Sun is, through a disc, spiral arms, a bulge and ten sheets of dust.",
    "The stars follow real proportions, with many faint ones for each bright one, and gather where the galaxy shines through its dust.",
    "The bright stars come in first and the galaxy follows over about four seconds. A change of look takes under two.",
    "At night the brighter stars twinkle very slightly. The plate is a still picture, so it stops drawing once it has developed.",
    "Nothing reacts to the cursor, so it never competes with your page.",
    "On a long page the scene stays in the window while the content scrolls over it.",
    "With reduced motion the finished picture shows at once and nothing moves. It rests while it is off screen or in a hidden tab.",
    "Without WebGL 2 a plain sky or plain glass shows.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
