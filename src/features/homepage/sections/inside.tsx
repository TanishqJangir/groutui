import type { ReactNode } from "react";
import { IntentLink } from "@/components/ui/intent-link";
import { library, type LibraryKind } from "@/registry";
import { Contours, HutList, Pane, ProfileCard, SiteHero, SiteNav, StayCard, WeatherCard } from "../components/site";
import { frame, heading } from "../components/styles";

const square = "aspect-square";

// From the smallest to the largest, each a part of the page in the hero. On a wide screen the landing
// page stands beside the rest.
const shelves: { kind: LibraryKind; text: string; place?: string; picture: ReactNode }[] = [
  {
    kind: "component",
    text: "Cards, charts, banners and small effects.",
    picture: (
      <Pane scale={3.1} className={square}>
        <div className="absolute top-[2.4em] left-[2.4em]"><ProfileCard /></div>
        <div className="absolute top-[11.4em] left-[18.4em]"><WeatherCard /></div>
        <div className="absolute top-[18.6em] left-[4.6em]"><StayCard /></div>
      </Pane>
    ),
  },
  {
    kind: "section",
    text: "One full band of a page, such as the hero.",
    picture: (
      <Pane scale={2.3} className={square}>
        <div className="absolute inset-x-[2.6em] -top-[1em] h-[5.5em] rounded-b-[1em] border border-(--edge)" />
        <div className="absolute inset-x-[2.6em] top-[6.6em] h-[30em] overflow-hidden rounded-[1em] border border-(--edge-strong)">
          <Contours className="opacity-60" />
          <div className="relative"><SiteHero /></div>
        </div>
        <div className="absolute inset-x-[2.6em] top-[38.6em] h-[8em] rounded-t-[1em] border border-(--edge)" />
      </Pane>
    ),
  },
  {
    kind: "background",
    text: "Moving scenes to put behind your words: water, glass, space, pixel art.",
    place: "sm:col-span-2",
    picture: <Pane scale={1} className="aspect-[2/1]"><Contours /></Pane>,
  },
  {
    kind: "landing page",
    text: "Everything from the first screen to the footer.",
    place: "sm:col-span-2 lg:col-span-1 lg:col-start-3 lg:row-span-2 lg:row-start-1",
    picture: (
      <Pane scale={2.45} className="aspect-[4/5] sm:max-lg:aspect-square lg:aspect-auto lg:grow">
        <div className="relative h-[43em] overflow-hidden border-b border-(--edge)">
          <Contours className="opacity-60" />
          <div className="relative"><SiteNav /><SiteHero /></div>
        </div>
        <div className="flex justify-center pt-[3em]"><div className="text-[1.62em]"><ProfileCard /></div></div>
        <HutList />
      </Pane>
    ),
  },
];

export function Inside() {
  return (
    <section aria-labelledby="inside" className={`${frame} pt-24 pb-20 lg:pt-36 lg:pb-24`}>
      <h2 id="inside" className={`${heading} max-w-[18ch]`}>From one small part to a whole page.</h2>
      <ul className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3 lg:gap-y-14">
        {shelves.map(({ kind, text, place = "", picture }) => {
          const { href, title, items } = library(kind);
          return (
            <li key={kind} className={`flex ${place}`}>
              <IntentLink href={href} className="group flex w-full flex-col rounded-lg focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-foreground">
                <div className="flex grow flex-col overflow-hidden rounded-lg ring-1 ring-(--edge) transition-shadow duration-200 group-hover:ring-(--edge-strong)">{picture}</div>
                <p className="mt-5 flex items-baseline gap-2.5 text-[1.375rem] leading-tight font-[540] tracking-[-0.02em]">
                  <span className="underline decoration-transparent decoration-1 underline-offset-4 transition-colors duration-150 group-hover:decoration-current">{title}</span>
                  <span className="font-[420] text-muted-foreground">{items.length}</span>
                </p>
                <p className="mt-1.5 max-w-[64ch] leading-relaxed text-pretty text-muted-foreground">{text}</p>
              </IntentLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
