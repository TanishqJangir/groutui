import type { Metadata } from "next";
import { Gallery } from "@/features/component-library";

export const metadata: Metadata = {
  title: "Landing pages - Grout UI",
  description: "Full landing pages available in Grout UI.",
};

export default function LandingPageIndexPage() {
  return <Gallery kind="landing page" />;
}
