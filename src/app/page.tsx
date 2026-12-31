import type { Metadata } from "next";
import { JsonLd } from "@/components/ui/json-ld";
import { HomePage } from "@/features/homepage";
import { siteConfig } from "@/lib/site";

const description =
  "Free, animated React components, backgrounds, sections and landing pages for Tailwind CSS. Copy the source into your project and make it yours.";

export const metadata: Metadata = {
  title: "Grout UI · React components to make your own",
  description,
};

export default function Home() {
  const { name, url, repoUrl } = siteConfig;
  return (
    <>
      <JsonLd
        data={{
          "@graph": [
            { "@type": "WebSite", name, url, description },
            { "@type": "Organization", name, url, logo: `${url}/apple-icon.png`, sameAs: [repoUrl, "https://www.npmjs.com/package/groutui"] },
          ],
        }}
      />
      <HomePage />
    </>
  );
}
