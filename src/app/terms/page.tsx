import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/ui/text-page";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms - Grout UI",
  description: "What you may do with Grout UI, and what it does not promise.",
};

const sections = [
  {
    name: "The code is yours to use",
    text: <>The code of every component, background, section and landing page is under the <a href={`${siteConfig.repoUrl}/blob/main/LICENSE`}>MIT license</a>. Use it in personal and commercial work, change it, and ship it to clients. You do not have to show a credit, but keep the license text if you pass on the code itself, or a large part of it.</>,
  },
  {
    name: "Demo pictures are not included",
    text: "The photos, artwork, characters, names and logos in the demos are there to show how a component looks. The MIT license does not cover them, and some belong to other people. Put your own in before you publish.",
  },
  {
    name: "Packages from others",
    text: "Some components use npm packages made by other people. Each has a license of its own.",
  },
  {
    name: "No warranty",
    text: "Grout UI is free and comes as it is. Try a component in your own project before you rely on it. As far as the law allows, we are not responsible for loss or damage that comes from using the site or the code.",
  },
  {
    name: "Using the site",
    text: "Please do not try to break the site, overload it or get into parts that are not public. Components may change, move or be taken down. What you have already copied stays yours to use.",
  },
  {
    name: "Sponsors",
    text: <>Sponsors pay for their place, and we do not vouch for what they offer. If you sponsor Grout UI, the <Link href="/sponsor#terms">sponsor terms</Link> apply as well.</>,
  },
  {
    name: "Refunds and cancelling",
    text: "Only the sponsorship costs money. You can cancel it at any time: your brand stays up until the time you have paid for ends, and you are not charged after that. There are no refunds, except where the law requires one.",
  },
  {
    name: "Changes and questions",
    text: <>If these terms change, the new ones are put on this page with a new date. Questions go to <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>.</>,
  },
];

export default function Terms() {
  return <TextPage title="Terms" intro="The short version: take the code, build with it, and use your own pictures." updated="31 December 2026" sections={sections} />;
}
