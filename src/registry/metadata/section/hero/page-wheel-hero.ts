import type { ComponentDoc } from "@/registry/types";

export const pageWheelHero: ComponentDoc = {
  slug: "page-wheel-hero",
  name: "Page Wheel Hero",
  component: "PageWheelHero",
  category: "Hero",
  description:
    "A wheel of cards turns in front of a huge title. Scroll, and the cards fly out into a grid tilted by 45 degrees that covers the screen.",
  isNew: true,
  ownColours: true,
  hint: "Scroll to hang the posters, or drag the wheel",
  file: "page-wheel-hero.tsx",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. There are no other packages to install.",
  usage: {
    intro: "Import PageWheelHero, list your images, and pass a big title, your buttons as children, and an ending for the open grid.",
    imports: `import {
  PageWheelHero,
} from "@/components/ui/page-wheel-hero"`,
    example: `const images = [
  "/posters/one.webp",
  "/posters/two.webp" /* about forty */,
]

export function Hero() {
  return (
    <PageWheelHero
      images={images}
      className="bg-amber-300 text-black"
      title={
        <h1
          className="p-8 text-[18vw] leading-none font-black"
        >
          Big title
        </h1>
      }
      ending={
        <a
          href="/shop"
          className="bg-white p-6"
        >
          Visit the shop
        </a>
      }
    >
      <a
        href="/shop"
        className="absolute bottom-8 left-8"
      >
        Browse
      </a>
    </PageWheelHero>
  )
}`,
  },
  usageNote:
    "The section is 3.2 screens tall and pins its stage while the page scrolls through it. It has no background of its own, so give it one with className. Do not put it inside an element with overflow hidden, which would stop the pinning.",
  props: [
    { name: "images", about: "One image per card, cropped to a shape just taller than it is wide. Fewer than 36 repeat until the wheel is full." },
    { name: "speed", about: "How fast the wheel turns by itself. 1 is once in about 40 seconds, 0 holds it still, and a negative number turns it the other way." },
    { name: "title", about: "Shown behind the wheel. Keep it in the top third, as the wheel covers the rest." },
    { name: "ending", about: "Shown in the middle of the open grid. Give it a background, so it reads over the images." },
    { name: "className", about: "Extra classes, such as a background and a text colour." },
    { name: "children", about: "Anything in front of the wheel at the start. It fades out as the wheel opens." },
  ],
  notes: [
    "The wheel starts as a closed book and opens once half the images have loaded.",
    "Swiping up or down on a phone still scrolls the page.",
    "Drawn with WebGL 2. Without it, the text shows on its own.",
    "Images from another site need CORS headers, or they are left out.",
    "It rests while it is off screen. With reduced motion it stands still, and the grid replaces the wheel halfway through the scroll.",
    "The wheel is decoration and hidden from assistive technology.",
  ],
};
