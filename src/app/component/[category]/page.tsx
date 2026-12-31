import { Suspense } from "react";
import { categoryMetadata, CategoryGallery, GallerySkeleton } from "@/features/component-library";
import { library } from "@/registry";

const { groups } = library("component");

export function generateStaticParams() {
  return groups.map(({ slug }) => ({ category: slug }));
}

export const generateMetadata = ({ params }: PageProps<"/component/[category]">) => categoryMetadata("component", params);

export default function ComponentCategoryPage({
  params,
}: PageProps<"/component/[category]">) {
  // The param is read inside Suspense so every category shares one prefetched shell.
  return (
    <Suspense fallback={<GallerySkeleton />}>
      <CategoryGallery params={params} kind="component" />
    </Suspense>
  );
}
