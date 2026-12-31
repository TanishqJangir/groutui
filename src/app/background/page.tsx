import { Gallery, libraryMetadata } from "@/features/component-library";

export const metadata = libraryMetadata("background");

export default function BackgroundIndexPage() {
  return <Gallery kind="background" />;
}
