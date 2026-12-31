import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

// The /preview pages are not blocked here: a crawler has to open one to see its noindex.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
