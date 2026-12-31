import { Gallery, libraryMetadata } from "@/features/component-library";

export const metadata = libraryMetadata("landing page");

export default function LandingPageIndexPage() {
  return <Gallery kind="landing page" />;
}
