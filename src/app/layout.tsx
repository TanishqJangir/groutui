import type { Metadata } from "next";
// Self-hosted, so dev/build never needs to reach fonts.googleapis.com.
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { SiteAnalytics } from "@/components/ui/site-analytics";
import { siteConfig } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: "Grout UI",
  description: "React components to copy and make your own.",
  applicationName: "Grout UI",
  // "./" is the address of whichever page is open.
  alternates: { canonical: "./" },
  // Each page fills in its own title and description. The picture is opengraph-image.jpg.
  openGraph: { siteName: "Grout UI", type: "website", url: "./" },
  twitter: { card: "summary_large_image" },
};

// Runs before anything is painted, so a saved theme never flashes the other one first.
const savedTheme = `try{const t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch{}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // Dark is the site's own look; the toggle switches it, and savedTheme puts the choice back.
      data-theme="dark"
      // The theme toggle and the docs preview set data-theme on this element.
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: savedTheme }} />
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}
