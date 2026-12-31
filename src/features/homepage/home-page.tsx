import localFont from "next/font/local";
import { SiteFooter } from "@/components/ui/site-footer";
import { SiteHeader } from "@/components/ui/site-header";
import { MobileMenu } from "@/components/ui/site-nav";
import { SponsorBoxes } from "@/components/ui/sponsor-boxes";
import { ContourSource } from "./components/contours";
import styles from "./home-page.module.css";
import { File } from "./sections/file";
import { Hero } from "./sections/hero";
import { Inside } from "./sections/inside";
import { Start } from "./sections/start";

const monaSans = localFont({
  src: "../../../node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wght-normal.woff2",
  weight: "200 900",
});

export function HomePage() {
  return (
    <div className={`${monaSans.className} ${styles.page} flex-1`}>
      <ContourSource />
      <SiteHeader className="mx-auto max-w-[1400px] px-5! sm:px-8! lg:px-12!" after={<MobileMenu />} />
      <main className="pb-24 lg:pb-32">
        <Hero />
        <Inside />
        <File />
        <Start />
      </main>
      <SponsorBoxes className="max-w-[1400px] px-5 sm:px-8 lg:px-12" />
      <SiteFooter className="max-w-[1400px] px-5 sm:px-8 lg:px-12" />
    </div>
  );
}
