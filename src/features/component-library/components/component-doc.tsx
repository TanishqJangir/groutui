import { notFound } from "next/navigation";
import { componentHref, getComponentDoc, groupOf, library, type LibraryKind } from "@/registry";
import { framingOf } from "@/registry/framing";
import { documentedProps, readAssets, readComponentSources } from "../lib/component-source";
import { newestFirst, previewOf } from "../lib/previews";
import { Installation } from "./documentation/installation";
import { Overview } from "./documentation/overview";
import { PropsTable } from "./documentation/props-table";
import { Usage } from "./documentation/usage";
import { gutters } from "./gallery";
import { Tile } from "./tile";
import { Workspace } from "./workspace";

export async function ComponentDocView({
  params,
  kind = "component",
}: {
  params: Promise<{ category: string; slug: string }>;
  kind?: LibraryKind;
}) {
  const { category, slug } = await params;
  const lib = library(kind);
  const doc = getComponentDoc(`${lib.href}/${category}/${slug}`);
  if (!doc) notFound();

  const sources = readComponentSources(doc);
  const props = documentedProps(doc, sources);
  const group = groupOf(doc);
  const href = componentHref(doc);
  // In the order the gallery shows them.
  const all = newestFirst(lib.items);
  const place = (at: number) => all[at] && { href: componentHref(all[at]), name: all[at].name };
  const at = all.indexOf(doc);
  // The rest of its category, filled up from the rest of the library.
  const more = [...new Set([...newestFirst(group.items), ...all])].filter((other) => other !== doc).slice(0, 4);
  const { zoom, scroll } = framingOf(href);

  return (
    <main className="flex-1 pb-24">
      <Workspace
        doc={{
          href,
          name: doc.name,
          library: { href: lib.href, name: lib.title },
          category: { href: group.href, name: group.name },
          wholePage: kind === "landing page",
          // A close-up would jump when the whole component takes its place.
          still: kind !== "component" && zoom === 1 && !scroll ? previewOf(doc) : undefined,
          ownColours: doc.ownColours,
          demoContent: doc.demoContent,
        }}
        hint={doc.hint}
        previous={place(at - 1)}
        next={place(at + 1)}
        sections={{
          overview: <Overview doc={doc} />,
          install: <Installation doc={doc} sources={sources} assets={readAssets(doc)} />,
          usage: <Usage doc={doc} />,
          props: <PropsTable name={doc.name} props={props} />,
        }}
      />
      <div className={`${gutters} mt-16 lg:mt-24`}>
        {/* Below the component on wider screens. */}
        <p className="mb-8 text-[15px] leading-relaxed text-pretty text-muted-foreground sm:hidden">{doc.hint}.</p>
        <p className="max-w-[46ch] text-[clamp(1.375rem,2vw,1.875rem)] leading-[1.35] font-[460] tracking-[-0.02em] text-pretty">{doc.description}</p>
        <p className="mt-5 max-w-[60ch] text-[15px] leading-relaxed text-pretty text-muted-foreground">
          {doc.dependencies.length ? `Needs ${doc.dependencies.join(", ")}` : "Needs nothing but React and Tailwind"}. {doc.files.length === 1 ? "One file" : `${doc.files.length} files`} to copy
          {props.length > 0 && `, ${props.length === 1 ? "one prop" : `${props.length} props`} to change`}.
        </p>
        {more.length > 0 && (
          <section aria-labelledby="more" className="mt-20 lg:mt-28">
            <h2 id="more" className="text-2xl font-[540] tracking-[-0.03em]">More {lib.title.toLowerCase()}</h2>
            <ul className="mt-6 grid gap-x-3 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {more.map((other) => (
                <li key={componentHref(other)}>
                  <Tile href={componentHref(other)} name={other.name} note={other.category} preview={previewOf(other)} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
