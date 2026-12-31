import { IntentLink } from "@/components/ui/intent-link";
import { library, type LibraryKind } from "@/registry";
import { frame, heading } from "../components/styles";

const kinds: LibraryKind[] = ["component", "background", "section", "landing page"];

// Every category in the library, as one big index.
export function Start() {
  return (
    <section aria-labelledby="start" className={`${frame} py-20 lg:py-24`}>
      <h2 id="start" className={heading}>Start anywhere.</h2>
      <dl className="mt-12 grid gap-y-12 lg:mt-16 lg:grid-cols-[1fr_3fr] lg:gap-y-14">
        {kinds.map((kind) => {
          const { title, groups } = library(kind);
          return (
            <div key={kind} className="contents">
              <dt className="text-muted-foreground max-lg:-mb-9 lg:pt-3">{title}</dt>
              <dd>
                <ul className="-my-1 flex flex-wrap gap-x-7 lg:gap-x-10">
                  {groups.map(({ name, href, items }) => (
                    <li key={href}>
                      <IntentLink
                        href={href}
                        className="group inline-flex items-start gap-1.5 rounded-sm py-1.5 text-[clamp(1.625rem,3vw,2.625rem)] leading-tight font-[480] tracking-[-0.03em] focus-visible:outline-2 focus-visible:outline-foreground"
                      >
                        <span className="underline decoration-transparent decoration-2 underline-offset-[0.18em] transition-colors duration-150 group-hover:decoration-current">{name}</span>
                        <span className="mt-[0.35em] text-sm font-normal tracking-normal text-muted-foreground">{items.length}</span>
                      </IntentLink>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
