import type { Metadata } from "next";
import { Gallery } from "@/features/component-library";

export const metadata: Metadata = {
  title: "Sections - Grout UI",
  description: "Whole page sections available in Grout UI.",
};

export default function SectionIndexPage() {
  return <Gallery kind="section" />;
}
