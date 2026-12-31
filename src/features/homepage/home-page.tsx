import localFont from "next/font/local";
import { SiteHeader } from "@/components/ui/site-header";
import { MobileMenu } from "@/components/ui/site-nav";
import { Footer } from "./components/footer";
import { Hero } from "./sections/hero";
import { How } from "./sections/how";
import { Inside } from "./sections/inside";

// Anybody: squarish letters that sit on a tile as if made for it.
const anybody = localFont({
  src: "../../../node_modules/@fontsource-variable/anybody/files/anybody-latin-wdth-normal.woff2",
  variable: "--font-display",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "50% 150%" }],
});

export function HomePage() {
  return (
    <div className={`${anybody.variable} flex-1`}>
      <div className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-lg">
        <SiteHeader className="mx-auto max-w-[1200px] px-5! sm:px-8!" after={<MobileMenu />} />
      </div>
      <main>
        <Hero />
        <How />
        <Inside />
      </main>
      <Footer />
    </div>
  );
}
