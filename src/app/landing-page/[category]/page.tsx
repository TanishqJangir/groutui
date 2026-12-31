import { Suspense } from "react";
import { categoryMetadata, CategoryGallery, GallerySkeleton } from "@/features/component-library";
import { library } from "@/registry";

const { groups } = library("landing page");

export function generateStaticParams() {
  return groups.map(({ slug }) => ({ category: slug }));
}

export const generateMetadata = ({ params }: PageProps<"/landing-page/[category]">) => categoryMetadata("landing page", params);

export default function LandingPageCategoryPage({
  params,
}: PageProps<"/landing-page/[category]">) {
  // The param is read inside Suspense so every category shares one prefetched shell.
  return (
    <Suspense fallback={<GallerySkeleton />}>
      <CategoryGallery params={params} kind="landing page" />
    </Suspense>
  );
}
