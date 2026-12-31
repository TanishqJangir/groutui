import { Icon } from "@/components/ui/icons";
import { IntentLink } from "@/components/ui/intent-link";
import { library, type LibraryKind } from "@/registry";
import { display, frame, heading } from "../components/styles";

const shelves: [LibraryKind, string][] = [
  ["component", "Cards, charts, wheels and other small parts."],
  ["background", "Moving scenes to put behind your words."],
  ["section", "One band of a page, ready to fill in."],
  ["landing page", "Everything from the first screen to the footer."],
];

export function Inside() {
  return (
    <section aria-labelledby="inside" className={`${frame} py-24 lg:py-36`}>
      <h2 id="inside" className={heading}>What’s in the box.</h2>
      <ul className="mt-12 border-t border-border lg:mt-16">
        {shelves.map(([kind, line]) => {
          const { href, title, items } = library(kind);
          return (
            <li key={kind} className="border-b border-border">
              <IntentLink href={href} className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 py-7 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground md:grid-cols-[1fr_1.2fr_auto] lg:py-9">
                <span className={`${display} text-[1.6rem] lg:text-[2rem]`}>
                  {title} <span className="font-[420] text-muted-foreground">{items.length}</span>
                </span>
                <span className="col-start-1 row-start-2 text-muted-foreground md:col-start-2 md:row-start-1">{line}</span>
                <Icon name="arrowRight" className="row-span-2 size-5 text-muted-foreground transition-[translate,color] duration-200 ease-snappy group-hover:translate-x-1 group-hover:text-foreground md:row-span-1" />
              </IntentLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
