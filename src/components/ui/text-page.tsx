import localFont from "next/font/local";
import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { MobileMenu } from "./site-nav";

const monaSans = localFont({
  src: "../../../node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wght-normal.woff2",
  weight: "200 900",
});

// A page of plain reading, such as the terms.
export function TextPage({ title, intro, updated, sections }: { title: string; intro: string; updated: string; sections: { name: string; text: ReactNode }[] }) {
  return (
    <div className={`${monaSans.className} flex-1`}>
      <SiteHeader className="mx-auto max-w-[1400px] px-5! sm:px-8! lg:px-12!" after={<MobileMenu />} />
      <main className="mx-auto w-full max-w-[46rem] px-5 pt-14 pb-24 lg:pt-20 lg:pb-32">
        <h1 className="text-[clamp(2.5rem,4.6vw,4rem)] leading-[1.02] font-[540] tracking-[-0.04em]">{title}</h1>
        <p className="mt-5 max-w-[56ch] text-[17px] leading-relaxed text-pretty text-muted-foreground lg:text-lg">{intro}</p>
        <div className="mt-14 space-y-10 lg:mt-16">
          {sections.map(({ name, text }) => (
            <section key={name}>
              <h2 className="text-xl font-[540] tracking-[-0.02em]">{name}</h2>
              <p className="mt-2 max-w-[68ch] leading-relaxed text-pretty text-muted-foreground [&_a]:rounded-sm [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_a]:focus-visible:outline-2 [&_a]:focus-visible:outline-offset-2">{text}</p>
            </section>
          ))}
        </div>
        <p className="mt-14 text-sm text-muted-foreground">Last updated on {updated}.</p>
      </main>
      <SiteFooter className="max-w-[1400px] px-5 sm:px-8 lg:px-12" />
    </div>
  );
}
