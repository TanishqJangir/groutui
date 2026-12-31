import { notFound } from "next/navigation";
import { componentHref, library, type LibraryKind } from "@/registry";
import { newestFirst, previewOf } from "../lib/previews";
import { CategoryTabs } from "./category-tabs";
import { Tile } from "./tile";

export const gutters = "mx-auto w-full max-w-[1920px] px-5 sm:px-8 lg:px-10";
const title = "text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.04] font-[540] tracking-[-0.04em] text-balance";

const intro: Record<LibraryKind, string> = {
  component: "Cards, charts, banners and small effects, with their motion built in.",
  background: "Moving scenes to put behind your words.",
  section: "One full band of a page, such as the hero.",
  "landing page": "Whole pages, from the first screen to the footer.",
};

// A library, or one category of it.
export function Gallery({ kind, category }: { kind: LibraryKind; category?: string }) {
  const lib = library(kind);
  const group = lib.groups.find(({ slug }) => slug === category);
  if (category && !group) notFound();
  const docs = newestFirst(group?.items ?? lib.items);
  // Two share the width; otherwise the newest is as large as four, with smaller ones beside it.
  const pair = docs.length === 2;

  return (
    <main className="flex-1 pb-24">
      <header className={`${gutters} pt-10 pb-5 lg:pt-14 lg:pb-7`}>
        <h1 className={title}>{group?.name ?? lib.title}</h1>
        <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-pretty text-muted-foreground">{group?.description ?? intro[kind]}</p>
      </header>
      <div className="sticky top-16 z-20 bg-background">
        <div className={`${gutters} flex items-center justify-between gap-8`}>
          <CategoryTabs
            label={`${lib.title} by category`}
            current={group?.href ?? lib.href}
            tabs={[{ href: lib.href, name: "All", count: lib.items.length }, ...lib.groups.map(({ href, name, items }) => ({ href, name, count: items.length }))]}
          />
          {docs.length > 3 && <p className="shrink-0 text-sm text-muted-foreground max-xl:hidden">Newest first</p>}
        </div>
      </div>
      <ul className={`${gutters} mt-5 grid gap-x-3 gap-y-8 sm:grid-cols-2 ${pair ? "" : "lg:grid-cols-3 min-[1800px]:grid-cols-4"}`}>
        {docs.map((doc, index) => {
          const lead = index === 0 && !pair;
          return (
            <li key={componentHref(doc)} className={lead ? `sm:col-span-2 ${docs.length > 1 ? "lg:row-span-2" : ""}` : ""}>
              <Tile
                href={componentHref(doc)}
                name={doc.name}
                note={group ? undefined : doc.category}
                preview={previewOf(doc)}
                lead={lead}
                about={lead ? doc.description : undefined}
                first={index < 3}
                sizes={lead || pair ? "(min-width: 1800px) 940px, (min-width: 1024px) 66vw, 100vw" : "(min-width: 1800px) 460px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
              />
            </li>
          );
        })}
      </ul>
    </main>
  );
}

export async function CategoryGallery({ params, kind }: { params: Promise<{ category: string }>; kind: LibraryKind }) {
  return <Gallery kind={kind} category={(await params).category} />;
}

export function GallerySkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading category" className={`${gutters} pt-10 lg:pt-14`}>
      <div className="h-[clamp(2.34rem,4.16vw,3.64rem)] w-56 rounded-md bg-muted" />
      <div className="mt-3 h-7 w-80 max-w-full rounded-md bg-muted" />
      <div className="mt-24 grid gap-x-3 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        <div className="aspect-[16/10] rounded-md bg-surface sm:col-span-2 lg:row-span-2" />
        <div className="aspect-[16/10] rounded-md bg-surface" />
        <div className="aspect-[16/10] rounded-md bg-surface" />
      </div>
    </div>
  );
}
