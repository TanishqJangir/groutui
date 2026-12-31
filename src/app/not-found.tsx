import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { LavenderField } from "@/components/ui/lavender-field";
import { SiteHeader } from "@/components/ui/site-header";
import { MobileMenu } from "@/components/ui/site-nav";
import { button } from "@/features/homepage/components/styles";

const monaSans = localFont({
  src: "../../node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wght-normal.woff2",
  weight: "200 900",
});

export const metadata: Metadata = { title: "Page not found - Grout UI" };

// The number stands in the field at the foot of every page, in place of the name.
export default function NotFound() {
  return (
    <div className={`${monaSans.className} @container flex min-h-svh flex-1 flex-col`}>
      <SiteHeader className="mx-auto w-full max-w-[1400px] px-5! sm:px-8! lg:px-12!" after={<MobileMenu />} />
      <main className="relative z-10 mx-auto px-5 pt-10 text-center lg:pt-14">
        <h1 className="text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.04] font-[540] tracking-[-0.04em] text-balance">You wandered off the path.</h1>
        <p className="mx-auto mt-4 max-w-[42ch] text-[17px] leading-relaxed text-pretty text-muted-foreground">
          There is no page at this address, only lavender. The components are all back this way.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/component" className={`${button} bg-primary text-primary-foreground hover:bg-primary/85`}>Browse components</Link>
          <Link href="/" className={`${button} bg-foreground/8 hover:bg-foreground/14`}>Go home</Link>
        </div>
      </main>
      <div className="mt-auto">
        <LavenderField text="404" />
      </div>
    </div>
  );
}
