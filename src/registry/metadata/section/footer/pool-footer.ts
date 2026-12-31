import type { ComponentDoc } from "@/registry/types";

export const poolFooter: ComponentDoc = {
  slug: "pool-footer",
  name: "Pool Footer",
  component: "PoolFooter",
  category: "Footer",
  description:
    "A footer at the bottom of a tiled swimming pool, with your name laid in the tiles of its floor. Light ripples over it, in the sun by day and under the pool's lamps in dark mode.",
  isNew: true,
  hint: "Move over the water to leave ripples, or press for a bigger one",
  file: "pool-footer.tsx",
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL. No extra packages or pictures to install.",
  usage: {
    intro: "Import PoolFooter, put it at the end of your page, and pass your name and your links.",
    imports: `import {
  PoolFooter,
  type PoolFooterLink,
} from "@/components/ui/pool-footer"`,
    example: `const columns: PoolFooterLink[][] = [
  [
    { label: "Prices", href: "/prices" },
    { label: "Lessons", href: "/lessons" },
  ],
  [
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ],
]

export function SiteFooter() {
  const year = new Date().getFullYear()

  return (
    <PoolFooter
      name="The Lido"
      tagline="Open-air swimming, all year round."
      columns={columns}
      note={\`© \${year} The Lido\`}
    />
  )
}`,
  },
  usageNote:
    "The name fills the width in the font of your page, and looks best with six to ten characters. Day or night follows color-scheme, so set it along with your theme.",
  props: [
    { name: "name", about: "Your name, laid in the tiles in letters as wide as the footer." },
    { name: "tagline", about: "A short line at the top left." },
    { name: "columns", about: "The lists of links, side by side: a label and href for each link." },
    { name: "note", about: "The small print under the name, such as your copyright line." },
    { name: "className", about: "Extra classes. With a minimum height, the extra room goes between the links and the name." },
  ],
  notes: [
    "The tiles, the water and the light are all drawn with WebGL. Without it, a plain blue footer with your links stays, but not the big name.",
    "The water is rough when the footer first comes into view, and calms down until the name can be read.",
    "It is set up just before you scroll to it, and rests while it is off screen.",
    "With reduced motion the water is a still picture, and the pointer leaves no ripples.",
    "The links are real links in a labelled nav. The pool and the big name are hidden from assistive technology, so name your site elsewhere on the page too.",
  ],
};
