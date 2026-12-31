import { Gallery, libraryMetadata } from "@/features/component-library";

export const metadata = libraryMetadata("section");

export default function SectionIndexPage() {
  return <Gallery kind="section" />;
}
