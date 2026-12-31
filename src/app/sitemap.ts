import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";
import { allDocs, allGroups, componentHref, library } from "@/registry";

export default function sitemap(): MetadataRoute.Sitemap {
  const libraries = (["component", "background", "section", "landing page"] as const).map((kind) => library(kind).href);
  return ["", ...libraries, ...allGroups.map(({ href }) => href), ...allDocs.map(componentHref), "/sponsor", "/contact", "/terms", "/privacy"].map((path) => ({
    url: siteConfig.url + path,
  }));
}
