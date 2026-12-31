import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const pixelWeather: ComponentDoc = {
  slug: "pixel-weather",
  name: "Pixel Weather",
  component: "PixelWeather",
  category: "Cards",
  description:
    "A weather card drawn in square pixels, where dragging the sun along the day takes a lake house through sun, a storm, sunset and night. The day is a made-up one, for you to write your own.",
  isNew: true,
  ownColours: true,
  hint: "Hold the sun and drag it along the bars",
  file: "pixel-weather.tsx",
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import PixelWeather and render it inside a box with a height. It shows a sample day.",
    imports: `import {
  PixelWeather,
} from "@/components/ui/pixel-weather"`,
    example: `<div className="h-[640px]">
  <PixelWeather place="Mumbai" />
</div>`,
  },
  usageNote:
    "The card keeps its shape and grows in whole pixels to fit its parent. The day is a sample written at the top of the file, in HOURS: change its temperatures and words to your own. LOOKS, below it, sets what the scene looks like at each hour. Hold the handle and drag it to change the hour; it stays where you let go.",
  props: [
    { name: "place", about: "The name at the top left." },
    { name: "hour", about: "The hour the card rests on, from 0 to 23, until the handle is moved." },
    { name: "className", about: "Extra classes for the outer box." },
  ],
  notes: [
    "It loads nothing: the weather is sample data in the file, in °C.",
    "The bars are a slider: arrow keys move by an hour, Page Up and Page Down by six, Home and End to the ends of the day.",
    "Every hour uses four colours. A new set spreads out from the handle in dots.",
    "Lightning flashes the card twice every few seconds during a thunderstorm. With reduced motion there is no lightning, and nothing moves by itself.",
    "It stops drawing while it is off screen.",
  ],
};
