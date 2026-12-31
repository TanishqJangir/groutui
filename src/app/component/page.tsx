import { Gallery, libraryMetadata } from "@/features/component-library";

export const metadata = libraryMetadata("component");

export default function ComponentIndexPage() {
  return <Gallery kind="component" />;
}
