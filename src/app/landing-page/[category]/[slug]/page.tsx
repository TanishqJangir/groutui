import { Suspense } from "react";
import { ComponentDocView, docMetadata, WorkspaceSkeleton } from "@/features/component-library";
import { library } from "@/registry";

export function generateStaticParams() {
  return library("landing page").groups.flatMap((group) =>
    group.items.map((doc) => ({ category: group.slug, slug: doc.slug })),
  );
}

export const generateMetadata = ({ params }: PageProps<"/landing-page/[category]/[slug]">) => docMetadata("landing page", params);

export default function LandingPageDocPage({ params }: PageProps<"/landing-page/[category]/[slug]">) {
  // The param is read inside Suspense so every doc shares one prefetched shell.
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <ComponentDocView params={params} kind="landing page" />
    </Suspense>
  );
}
