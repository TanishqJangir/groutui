import type { ComponentDoc } from "@/registry/types";

export const snowDay: ComponentDoc = {
  slug: "snow-day",
  name: "Snow Day",
  component: "SnowDay",
  category: "Nature",
  description:
    "Snow that falls on a plain dark page and piles up on a card. Sweep the cursor over it to roll a snowball, throw it, or stack two or three into a snowman that watches the cursor.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Turn the snow off and on with the snowflake. Sweep over the snow on the card to roll a ball, then drop one ball on another",
  files: [
    "snow-day/snow-day.tsx",
    "snow-day/engine.ts",
    "snow-day/pile.ts",
    "snow-day/renderer.ts",
    "snow-day/config.ts",
    "snow-day/types.ts",
    "snow-day/math.ts",
  ],
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages to install.",
  usage: {
    intro: "Import SnowDay and put your page inside it. Wrap one box in SnowCard to let snow pile up on it.",
    imports: `import { SnowCard, SnowDay } from "@/components/ui/snow-day/snow-day"`,
    example: `<SnowDay className="grid min-h-dvh place-items-center">
  <SnowCard className="w-full max-w-2xl rounded-[14px] bg-[#303030] p-10 text-white">
    Snow piles up on this card
  </SnowCard>
</SnowDay>`,
  },
  usageNote:
    "Use light text. SnowCard is a div and takes the same props; a corner radius of about 14px fits the snow best. Leave some 150px free above it, as the snow grows to about 70px and snowmen stand on top. It looks the same in light and dark mode.",
  props: [
    { name: "snowing", about: "Turn it off and the snow fades away, on the card too. Turned on again, it starts from a bare card." },
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show in the scene. Snow piles up on the SnowCard in it." },
  ],
  notes: [
    "A thin layer forms in about 8 seconds, and grows into full mounds in a minute and a half. Where it is swept off, the card stays bare for 3 seconds, then snow grows back.",
    "Balls are only made on the card. Snow along the bottom of the scene is wiped away by the cursor.",
    "A ball grows as it rolls, and falls apart past 80 pixels across. It also bursts when it falls more than 140 pixels.",
    "Two stacked balls get a face and arms, a third adds a scarf, and a fourth brings the snowman down. So does a hard throw from the side, or pulling out a lower ball.",
    "Without a SnowCard, snow only falls and gathers along the bottom.",
    "Snow in front of a button or link takes the press; everything else on the page works as usual.",
    "On a touch screen, press on snow or a ball to pick it up. Anywhere else, a swipe scrolls the page.",
    "Speeds, sizes and times are all in config.ts.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture, with a thin layer of snow already lying.",
    "Decorative: the snow is hidden from assistive technology.",
  ],
};
