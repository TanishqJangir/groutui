import type { Metadata } from "next";
import { SponsorPage } from "@/features/sponsor";

export const metadata: Metadata = {
  title: "Sponsor - Grout UI",
  description: "Put your brand at the top of every Grout UI library page.",
};

export default function Sponsor() {
  return <SponsorPage />;
}
