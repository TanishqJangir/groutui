import type { Metadata } from "next";
import localFont from "next/font/local";
import { CopyButton } from "@/components/ui/copy-button";
import { SiteFooter } from "@/components/ui/site-footer";
import { SiteHeader } from "@/components/ui/site-header";
import { MobileMenu } from "@/components/ui/site-nav";
import { CornerArrow } from "@/components/ui/sponsor-slot";
import { siteConfig } from "@/lib/site";

const monaSans = localFont({
  src: "../../../node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wght-normal.woff2",
  weight: "200 900",
});

export const metadata: Metadata = {
  title: "Contact - Grout UI",
  description: "Write to Grout UI with a question, an idea or something that is broken.",
};

const tile =
  "group flex min-h-44 flex-col justify-between gap-8 rounded-[3px] bg-muted p-5 transition-colors duration-200 hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground sm:min-h-52 sm:p-6";

const others = [
  { name: "Something is broken", text: "Open an issue on GitHub, with the component's name and what you saw.", href: `${siteConfig.repoUrl}/issues/new`, corners: "sm:rounded-bl-2xl" },
  { name: "You have an idea", text: "A component you miss, or one that could be better. See what others have asked for.", href: `${siteConfig.repoUrl}/issues`, corners: "rounded-b-2xl sm:rounded-bl-[3px]" },
];

export default function Contact() {
  return (
    <div className={`${monaSans.className} flex-1`}>
      <SiteHeader className="mx-auto max-w-[1400px] px-5! sm:px-8! lg:px-12!" after={<MobileMenu />} />
      <main className="mx-auto w-full max-w-[46rem] px-5 pt-14 pb-24 lg:pt-20 lg:pb-32">
        <div className="text-center">
          <h1 className="text-[clamp(2.5rem,4.6vw,4rem)] leading-[1.02] font-[540] tracking-[-0.04em] text-balance">Write to us.</h1>
          <p className="mx-auto mt-5 max-w-[46ch] text-[17px] leading-relaxed text-balance text-muted-foreground lg:text-lg">
            A question, an idea, or a hello. Email is the best way to reach Grout UI.
          </p>
        </div>
        <div className="@container relative mt-10 lg:mt-12">
          <a href={`mailto:${siteConfig.email}`} className={`${tile} rounded-t-2xl sm:min-h-64`}>
            <CornerArrow />
            <span>
              <span className="block text-[15px] text-muted-foreground">Email</span>
              <span className="mt-1 block text-[clamp(1rem,5.6cqi,2.5rem)] leading-tight font-[540] tracking-[-0.04em] wrap-anywhere">{siteConfig.email}</span>
            </span>
          </a>
          {/* Beside the link, since a button cannot stand inside one. */}
          <CopyButton text={siteConfig.email} label="Copy email address" className="absolute top-3.5 left-3 sm:top-4.5 sm:left-4" />
        </div>
        <ul className="mt-[3px] grid gap-[3px] sm:grid-cols-2 [&>li]:grid">
          {others.map(({ name, text, href, corners }) => (
            <li key={name}>
              <a href={href} target="_blank" rel="noopener noreferrer" className={`${tile} ${corners}`}>
                <CornerArrow />
                <span>
                  <span className="block text-xl leading-tight font-[540] tracking-[-0.03em] text-balance">{name}</span>
                  <span className="mt-2 block text-[15px] leading-relaxed text-pretty text-muted-foreground">{text}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </main>
      <SiteFooter className="max-w-[1400px] px-5 sm:px-8 lg:px-12" />
    </div>
  );
}
