import type { ComponentDoc } from "@/registry/types";

export const hillsideFooter: ComponentDoc = {
  slug: "hillside-footer",
  name: "Hillside Footer",
  component: "HillsideFooter",
  category: "Footer",
  description:
    "A footer whose links fade into a summer sky, with your name in huge letters behind a green hill. The grass bends in the wind, and clouds drift past.",
  isNew: true,
  ownColours: true,
  hint: "Watch the wind cross the grass, and hover the big letters",
  file: "hillside-footer.tsx",
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages or pictures to install.",
  usage: {
    intro: "Import HillsideFooter, put it at the end of your page, and pass your name and your links.",
    imports: `import {
  HillsideFooter,
  type FooterColumn,
} from "@/components/ui/hillside-footer"`,
    example: `const columns: FooterColumn[] = [
  {
    title: "Product",
    links: [
      {
        label: "Features",
        href: "/features",
      },
      {
        label: "Pricing",
        href: "/pricing",
      },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
    ],
  },
]

export function SiteFooter() {
  const year = new Date().getFullYear()

  return (
    <HillsideFooter
      brand="meander"
      tagline="Quiet walks, a short train ride from home."
      columns={columns}
      note={\`© \${year} Meander\`}
    />
  )
}`,
  },
  usageNote:
    "The big letters fill the width with five to ten characters; a longer name gets smaller ones. The hill hides their feet, so a name without g, p or y reads best. It looks the same in light and dark mode.",
  props: [
    { name: "brand", about: "Your name. It stands next to the logo, and in huge letters behind the hill." },
    { name: "logo", about: "A small mark in front of the name, about 28px high." },
    { name: "tagline", about: "A line or two under the name." },
    { name: "columns", about: "The groups of links: a title, and a label and href for each link. Up to four fit in one row." },
    {
      name: "socials",
      about: "One icon each: label, href and a 24×24 icon path d. Set fill for solid icons; without it the path is drawn as a stroke.",
    },
    { name: "note", about: "The small print under the links, such as your copyright line." },
    { name: "className", about: "Extra classes. With a minimum height, the extra room goes between the links and the scene." },
  ],
  notes: [
    "All of it is code: every blade of grass, the daisies and the clouds are drawn with WebGL. There are no pictures to load. Without WebGL 2, a plain green hill stays.",
    "The letters come up from behind the hill when the footer is first seen, and hop when you hover them.",
    "It follows the width of its parent, so it also fits a narrow column. On small screens the links sit in two columns.",
    "The grass is drawn 30 times a second at most, and rests while it is off screen.",
    "With reduced motion the scene is a still picture and the letters are in place from the start.",
    "The links are real links in a labelled nav. The scene and the big letters are hidden from assistive technology.",
  ],
};
