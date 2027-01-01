import localFont from "next/font/local";
import Link from "next/link";
import { Suspense } from "react";
import { SiteFooter } from "@/components/ui/site-footer";
import { SiteHeader } from "@/components/ui/site-header";
import { MobileMenu } from "@/components/ui/site-nav";
import { CornerArrow } from "@/components/ui/sponsor-slot";
import { siteConfig } from "@/lib/site";
import { allGroups } from "@/registry";
import { getSponsorship } from "./dodo";
import { SponsorForm, Unpaid } from "./sponsor-form";

const monaSans = localFont({
  src: "../../../node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wght-normal.woff2",
  weight: "200 900",
});

// The four libraries, and each category in them.
const pages = 4 + allGroups.length;
// Each opens the place itself.
const places = [
  { name: "At the top of every library page", text: `Beside the title, on all ${pages} of them. The sponsors take turns here, a few seconds each.`, href: "/component" },
  { name: "Above the footer", text: `On the homepage and the same ${pages} pages. Here you have a box of your own, with no turns.`, href: "/#sponsors" },
];

const answers = [
  { name: "Who shares it", text: "Three brands at most. Your name opens your site in both places." },
  { name: "If you cancel", text: "Your name stays up until the time you paid for ends. Nothing is charged after that." },
];

const terms = [
  {
    name: "What is not allowed",
    text: "Gambling, betting and poker. Adult content. Scams, malware, and fake or misleading offers. Drugs, weapons and anything illegal. Hate or abuse. Joke or meaningless names, sites that do not work, and brands that are not yours. We decide what falls under this.",
  },
  {
    name: "What happens if you do it anyway",
    text: "We take your brand down within 24 to 48 hours of it going up, and end your subscription so you are not charged again. What you have paid is not refunded.",
  },
  { name: "Payment", text: "You send us your details, and we write back with how to pay. The subscription then renews by itself at the same price until you cancel. Dodo Payments takes the payment, and your card details never reach this site." },
  { name: "Cancelling", text: "You can cancel at any time. Your brand stays up until the time you have paid for ends, and you are not charged after that." },
  { name: "Refunds", text: "There are none, not for a period that has started and not for a brand we took down, except where the law requires one." },
  { name: "Your place", text: "Up to three brands take turns at the top of the library pages, and each has a box of its own above the footer. If two pay for the last place at the same moment, there can be four for a while. We do not promise any number of views, clicks or sales." },
  { name: "Your details", text: "Your brand name, site and email reach us by email, sent through Resend, and go to Dodo Payments when you pay. The name and the site are shown here in public. The email is not." },
];

const day = new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const words = ["None", "One", "Two", "All"];

export async function SponsorPage() {
  const { open, opensOn, price } = await getSponsorship();
  return (
    <div className={`${monaSans.className} flex-1`}>
      <SiteHeader className="mx-auto max-w-[1400px] px-5! sm:px-8! lg:px-12!" after={<MobileMenu />} />
      <main className="mx-auto w-full max-w-[46rem] px-5 pt-14 pb-24 lg:pt-20 lg:pb-32">
        <div className="text-center">
          <h1 className="text-[clamp(2.5rem,4.6vw,4rem)] leading-[1.02] font-[540] tracking-[-0.04em] text-balance">Your name at the top of Grout UI.</h1>
          <p className="mx-auto mt-5 max-w-[46ch] text-[17px] leading-relaxed text-balance text-muted-foreground lg:text-lg">
            Seen by developers and designers while they choose what to build with.
          </p>
          <div className="mt-10 lg:mt-12">
            <Suspense><Unpaid /></Suspense>
            {open ? (
              <SponsorForm />
            ) : (
              <div className="rounded-2xl bg-muted px-6 py-14">
                <p className="text-2xl font-[540] tracking-[-0.03em]">All three places are taken</p>
                <p className="mt-2 text-pretty text-muted-foreground">
                  {opensOn ? `The next one opens on ${day.format(new Date(opensOn))}.` : "One opens when a sponsor does not renew."}
                </p>
              </div>
            )}
          </div>
          {open > 0 && (
            <>
              <p className="mt-6 leading-relaxed text-balance">
                {price && `${price}, until you cancel. `}
                <span className="text-muted-foreground">{words[open]} of three places {open === 1 ? "is" : "are"} open.</span>
              </p>
              <p className="mt-1 text-sm leading-relaxed text-balance text-muted-foreground">
                Sending this costs nothing. We write back with how to pay. If you do, there are no refunds, and you agree to the{" "}
                <a href="#terms" className="rounded-sm underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2">terms</a>.
              </p>
            </>
          )}
        </div>
        <section aria-labelledby="places" className="mt-24 lg:mt-32">
          <h2 id="places" className="text-center text-2xl font-[520] tracking-[-0.025em] lg:text-3xl">Where your name shows</h2>
          <ul className="mt-8 grid gap-[3px] sm:grid-cols-2 [&>li]:grid">
            {places.map(({ name, text, href }) => (
              <li key={href} className="group/place">
                <Link
                  href={href}
                  className="group flex flex-col gap-8 rounded-[3px] bg-muted p-5 transition-colors duration-200 group-first/place:rounded-t-2xl group-last/place:rounded-b-2xl hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground sm:min-h-56 sm:justify-between sm:p-6 sm:group-first/place:rounded-l-2xl sm:group-first/place:rounded-tr-[3px] sm:group-last/place:rounded-r-2xl sm:group-last/place:rounded-bl-[3px]"
                >
                  <CornerArrow />
                  <span>
                    <span className="block text-xl leading-tight font-[540] tracking-[-0.03em] text-balance">{name}</span>
                    <span className="mt-2 block text-[15px] leading-relaxed text-pretty text-muted-foreground">{text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <dl className="mt-12 grid gap-x-10 gap-y-8 px-5 sm:grid-cols-2 sm:gap-x-[3px] sm:px-0 sm:[&>div]:px-6">
          {answers.map(({ name, text }) => (
            <div key={name}>
              <dt className="font-medium">{name}</dt>
              <dd className="mt-1.5 text-[15px] leading-relaxed text-pretty text-muted-foreground">{text}</dd>
            </div>
          ))}
        </dl>
        <details className="group mt-16 border-y border-border py-5 text-[15px]">
          <summary className="-my-2 flex cursor-pointer list-none items-baseline justify-between gap-6 rounded-sm py-2 leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-4 [&::-webkit-details-marker]:hidden">
            <span className="font-medium">Terms</span>
            <span aria-hidden className="text-xl leading-none font-light transition-transform duration-200 ease-snappy group-open:rotate-45">+</span>
          </summary>
          {/* Inside, so that a link to it also opens it. */}
          <dl id="terms" className="mt-6 scroll-mt-20 space-y-6">
            {terms.map(({ name, text }) => (
              <div key={name}>
                <dt className="font-medium">{name}</dt>
                <dd className="mt-1 max-w-[68ch] leading-relaxed text-pretty text-muted-foreground">{text}</dd>
              </div>
            ))}
          </dl>
        </details>
        <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">
          Questions? Write to{" "}
          <a href={`mailto:${siteConfig.email}`} className="rounded-sm underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2">{siteConfig.email}</a>.
        </p>
      </main>
      <SiteFooter className="max-w-[1400px] px-5 sm:px-8 lg:px-12" />
    </div>
  );
}
