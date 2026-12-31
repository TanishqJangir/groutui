import type { ComponentDoc } from "@/registry/types";

export const elasticFooter: ComponentDoc = {
  slug: "elastic-footer",
  name: "Elastic Footer",
  component: "ElasticFooter",
  category: "Footer",
  description:
    "A footer with your name in letters as wide as the page. They spring up when you reach them, and stretch and squeeze to make room for one another as a wave of colour or your cursor passes through.",
  isNew: true,
  hint: "Run along the letters, and up and down them to move their waist",
  file: "elastic-footer.tsx",
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages, fonts or WebGL.",
  usage: {
    intro: "Import ElasticFooter, put it at the end of your page, and pass your name and your links.",
    imports: `import {
  ElasticFooter,
  type ElasticFooterLink,
} from "@/components/ui/elastic-footer"`,
    example: `const columns: ElasticFooterLink[][] = [
  [
    { label: "Classes", href: "/classes" },
    { label: "Prices", href: "/prices" },
  ],
  [
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ],
]

export function SiteFooter() {
  const year = new Date().getFullYear()

  return (
    <ElasticFooter
      name="Rubato"
      tagline="Dance classes for everyone."
      columns={columns}
      note={\`© \${year} Rubato\`}
    />
  )
}`,
  },
  usageNote:
    "It draws the letters A to Z in capitals, digits, full stops and hyphens; accents are dropped and other signs left out. Five to ten characters look best. Light or dark follows color-scheme.",
  props: [
    { name: "name", about: "Your name, in letters that fill the width." },
    { name: "tagline", about: "A short line at the top left." },
    { name: "columns", about: "The lists of links, side by side: a label and href for each link." },
    { name: "note", about: "The small print under the name, such as your copyright line." },
    { name: "accent", about: "The colour a letter takes as it opens, in any form CSS takes, light-dark() included." },
    { name: "className", about: "Extra classes. With a minimum height, the extra room goes between the links and the name." },
  ],
  notes: [
    "The letters are not a font. Each is drawn anew for its width, so its lines keep one thickness however far it stretches.",
    "Left alone, a slow wave opens the letters one after the other. The cursor, or a finger, takes over from it.",
    "It rests while it is off screen.",
    "With reduced motion the letters stand still.",
    "The links are real links in a labelled nav. The big name is hidden from assistive technology, so name your site elsewhere on the page too.",
  ],
};
