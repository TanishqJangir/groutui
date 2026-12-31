import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryGallery, GallerySkeleton } from "@/features/component-library";
import { library } from "@/registry";

const { groups, title } = library("background");

export function generateStaticParams() {
  return groups.map(({ slug }) => ({ category: slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/background/[category]">): Promise<Metadata> {
  const { category } = await params;
  const group = groups.find(({ slug }) => slug === category);
  if (!group) return {};
  return { title: `${group.name} ${title.toLowerCase()} - Grout UI`, description: group.description };
}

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
