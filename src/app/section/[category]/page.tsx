import { Suspense } from "react";
import { categoryMetadata, CategoryGallery, GallerySkeleton } from "@/features/component-library";
import { library } from "@/registry";

const { groups } = library("section");

export function generateStaticParams() {
  return groups.map(({ slug }) => ({ category: slug }));
}

export const generateMetadata = ({ params }: PageProps<"/section/[category]">) => categoryMetadata("section", params);

export default function SectionCategoryPage({
  params,
}: PageProps<"/section/[category]">) {
  // The param is read inside Suspense so every category shares one prefetched shell.
  return (
    <Suspense fallback={<GallerySkeleton />}>
      <CategoryGallery params={params} kind="section" />
    </Suspense>
  );
}
