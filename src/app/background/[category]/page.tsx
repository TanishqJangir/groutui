import { Suspense } from "react";
import { categoryMetadata, CategoryGallery, GallerySkeleton } from "@/features/component-library";
import { library } from "@/registry";

const { groups } = library("background");

export function generateStaticParams() {
  return groups.map(({ slug }) => ({ category: slug }));
}

export const generateMetadata = ({ params }: PageProps<"/background/[category]">) => categoryMetadata("background", params);

export default function BackgroundCategoryPage({
  params,
}: PageProps<"/background/[category]">) {
  // The param is read inside Suspense so every category shares one prefetched shell.
  return (
    <Suspense fallback={<GallerySkeleton />}>
      <CategoryGallery params={params} kind="background" />
    </Suspense>
  );
}
