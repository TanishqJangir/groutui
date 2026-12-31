import type { Metadata } from "next";
import { Gallery } from "@/features/component-library";

export const metadata: Metadata = {
  title: "Components - Grout UI",
  description: "All the components available in Grout UI.",
};

export default function ComponentIndexPage() {
  return <Gallery kind="component" />;
}
