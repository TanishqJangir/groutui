import type { Metadata } from "next";
import { siteConfig } from "@/lib/site";
import { componentHref, getComponentDoc, groupOf, library, type ComponentDoc, type LibraryGroup, type LibraryKind } from "@/registry";

export const intro: Record<LibraryKind, string> = {
  component: "Cards, charts, banners and small effects, with their motion built in.",
  background: "Moving scenes to put behind your words.",
  section: "One full band of a page, such as the hero.",
  "landing page": "Whole pages, from the first screen to the footer.",
};

export function libraryMetadata(kind: LibraryKind): Metadata {
  const { title } = library(kind);
  return {
    title: `Animated React ${title.toLowerCase()} - Grout UI`,
    description: `${title} for React and Tailwind CSS. ${intro[kind]} Free to copy into your project and change.`,
  };
}

export async function categoryMetadata(kind: LibraryKind, params: Promise<{ category: string }>): Promise<Metadata> {
  const { category } = await params;
  const { groups, title } = library(kind);
  const group = groups.find(({ slug }) => slug === category);
  if (!group) return {};
  // "Charts" says what it is by itself, "3D" and "Space" do not.
  const name = kind === "component" && group.name !== "3D" ? group.name : `${group.name} ${title.toLowerCase()}`;
  const names = group.items.slice(0, 4).map((doc) => doc.name).join(", ");
  return {
    title: `${name} for React - Grout UI`,
    description: `${group.description} ${name} for React and Tailwind CSS, free to copy: ${names}${group.items.length > 4 ? " and more" : ""}.`,
  };
}

export async function docMetadata(kind: LibraryKind, params: Promise<{ category: string; slug: string }>): Promise<Metadata> {
  const { category, slug } = await params;
  const doc = getComponentDoc(`${library(kind).href}/${category}/${slug}`);
  if (!doc) return {};
  return { title: `${doc.name}, a React ${kind} - Grout UI`, description: doc.description };
}

// The way to a category, or to a doc in it, for the trail search shows above a result.
export function breadcrumbs(kind: LibraryKind, group: LibraryGroup, doc?: ComponentDoc) {
  const lib = library(kind);
  const trail = [
    { name: lib.title, href: lib.href },
    { name: group.name, href: group.href },
    ...(doc ? [{ name: doc.name, href: componentHref(doc) }] : []),
  ];
  return {
    "@type": "BreadcrumbList",
    itemListElement: trail.map(({ name, href }, i) => ({ "@type": "ListItem", position: i + 1, name, item: siteConfig.url + href })),
  };
}

export function docJsonLd(kind: LibraryKind, doc: ComponentDoc) {
  return {
    "@graph": [
      {
        "@type": "SoftwareSourceCode",
        name: doc.name,
        description: doc.description,
        url: siteConfig.url + componentHref(doc),
        programmingLanguage: "TypeScript",
        runtimePlatform: "React",
        codeRepository: siteConfig.repoUrl,
        license: "https://opensource.org/license/mit",
        isAccessibleForFree: true,
        author: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
      },
      breadcrumbs(kind, groupOf(doc), doc),
    ],
  };
}
