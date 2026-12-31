import { notFound } from "next/navigation";
import { JsonLd } from "@/components/ui/json-ld";
import { componentHref, getComponentDoc, groupOf, library, type LibraryKind } from "@/registry";
import { documentedProps, readAssets, readComponentSource } from "../lib/component-source";
import { docJsonLd } from "../lib/seo";
import { About } from "./documentation/about";
import { Files } from "./documentation/files";
import { Install } from "./documentation/install";
import { PropsTable } from "./documentation/props-table";
import { Usage } from "./documentation/usage";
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

  const source = readComponentSource(doc);
  const props = documentedProps(doc, source);
  const group = groupOf(doc);

  return (
    <main className="flex-1">
      <JsonLd data={docJsonLd(kind, doc)} />
      <Workspace
        doc={{
          href: componentHref(doc),
          name: doc.name,
          hint: doc.hint,
          category: { href: group.href, name: group.name },
          wholePage: kind === "landing page",
          ownColours: doc.ownColours,
          demoContent: doc.demoContent,
        }}
        sections={{
          about: <About doc={doc} />,
          install: <Install doc={doc} />,
          component: <Files source={source} assets={readAssets(doc)} packages={doc.dependencies} />,
          usage: <Usage doc={doc} />,
          props: <PropsTable name={doc.name} props={props} />,
        }}
      />
    </main>
  );
}
