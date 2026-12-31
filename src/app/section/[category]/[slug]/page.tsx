import { Suspense } from "react";
import { ComponentDocView, docMetadata, WorkspaceSkeleton } from "@/features/component-library";
import { library } from "@/registry";

export function generateStaticParams() {
  return library("section").groups.flatMap((group) =>
    group.items.map((doc) => ({ category: group.slug, slug: doc.slug })),
  );
}

export const generateMetadata = ({ params }: PageProps<"/section/[category]/[slug]">) => docMetadata("section", params);

export default function SectionDocPage({ params }: PageProps<"/section/[category]/[slug]">) {
  // The param is read inside Suspense so every doc shares one prefetched shell.
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <ComponentDocView params={params} kind="section" />
    </Suspense>
  );
}
