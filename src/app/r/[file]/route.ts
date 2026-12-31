import { readAssets, readComponentSources } from "@/features/component-library/lib/component-source";
import { allDocs } from "@/registry";

// What `npx groutui add <slug>` downloads: /r/<slug>.json, one per doc, written at build time.
export function generateStaticParams() {
  // The command names a doc by its slug alone, so here two may not share one.
  const slugs = allDocs.map((doc) => doc.slug);
  const twice = slugs.find((slug, index) => slugs.indexOf(slug) !== index);
  if (twice) throw new Error(`Two docs have the slug "${twice}", so npx groutui add can't tell them apart.`);
  return slugs.map((slug) => ({ file: `${slug}.json` }));
}

export async function GET(_request: Request, { params }: RouteContext<"/r/[file]">) {
  const { file } = await params;
  const doc = allDocs.find(({ slug }) => file === `${slug}.json`);
  if (!doc) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({
    name: doc.name,
    requirements: doc.requirements,
    imports: doc.usage.imports,
    dependencies: doc.dependencies,
    files: readComponentSources(doc),
    assets: readAssets(doc),
  });
}
