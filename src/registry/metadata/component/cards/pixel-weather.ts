import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const pixelWeather: ComponentDoc = {
  slug: "pixel-weather",
  name: "Pixel Weather",
  component: "PixelWeather",
  category: "Cards",
  description:
    "A weather card drawn in square pixels, where dragging the sun along the day takes a lake house through sun, a storm, sunset and night. Give it a city for today's real weather.",
  isNew: true,
  ownColours: true,
  hint: "Hold the sun and drag it along the bars, or type your city under Try the props",
  file: "pixel-weather.tsx",
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import PixelWeather and render it inside a box with a height. Pass a location for that place's weather today; without one it shows a sample day.",
    imports: `import {
  PixelWeather,
} from "@/components/ui/pixel-weather"`,
    example: `<div className="h-[640px]">
  <PixelWeather location="Mumbai" />
</div>`,
  },
  usageNote:
    "The card keeps its shape and grows in whole pixels to fit its parent. Without a location, the day is a sample written at the top of the file, in HOURS. Hold the handle and drag it to change the hour; it stays where you let go.",
  props: [
    { name: "location", about: "A city, such as Mumbai or London, Canada. Loads its weather for today." },
    { name: "place", about: "The name at the top left. By default the city that was found, or Glen Orrin on the sample day." },
    { name: "hour", about: "The hour the card rests on, from 0 to 23. By default the time now at the location, or 7 on the sample day." },
    { name: "className", about: "Extra classes for the outer box." },
  ],
  notes: [
    "Live weather is an hourly forecast from Open-Meteo, in °C, refreshed every 15 minutes. The visitor's browser sends it the location. It needs no key for non-commercial use, and its licence asks you to credit Open-Meteo.",
    "Sunrise and sunset are the real ones for the place. Rain, snow, fog, cloud and thunder each change the scene.",
    "The bars are a slider: arrow keys move by an hour, Page Up and Page Down by six, Home and End to the ends of the day.",
    "Every hour uses four colours. A new set spreads out from the handle in dots.",
    "Lightning flashes the card twice every few seconds during a thunderstorm. With reduced motion there is no lightning, and nothing moves by itself.",
    "It stops drawing while it is off screen.",
  ],
};
