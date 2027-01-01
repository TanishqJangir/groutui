import type { Metadata } from "next";
import { TextPage } from "@/components/ui/text-page";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy - Grout UI",
  description: "What Grout UI knows about you, and who else sees it.",
};

const sections = [
  {
    name: "Visits",
    text: <>We count visits with <a href="https://vercel.com/docs/analytics/privacy-policy">Vercel Web Analytics</a>. It records the page and the time, the site you came from, your rough location (country, region and city), and your kind of browser and device. It uses no third-party cookies, and tells visitors apart by a code that is thrown away after 24 hours.</>,
  },
  {
    name: "Hosting",
    text: <>The site runs on <a href="https://vercel.com/legal/privacy-policy">Vercel</a>. Like any host, it handles your IP address to send you the pages and to keep the site safe. The groutui command downloads its files from this site in the same way, and sends nothing about you or your project.</>,
  },
  {
    name: "What stays in your browser",
    text: "If you switch between light and dark, your browser remembers it. That choice is not sent to us.",
  },
  {
    name: "If you become a sponsor",
    text: <>The form sends us your brand name, website and email through <a href="https://resend.com/legal/privacy-policy">Resend</a>, and we use them to write back to you. If you go on to pay, they go to <a href="https://dodopayments.com">Dodo Payments</a>, which takes the payment. Your card details go to them and never reach this site. They keep the record of your subscription, and we can see it there. Your brand name and website are shown on this site. Your email is not. To stop spam, the server also keeps your IP address in its memory for up to a day.</>,
  },
  {
    name: "If you write to us",
    text: "We use your email address and message to answer you, and for nothing else.",
  },
  {
    name: "What we do not do",
    text: "There are no accounts here. We do not sell your details or send newsletters.",
  },
  {
    name: "Your choices",
    text: <>To see, correct or delete what we have about you, write to <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>. Records of payments may have to be kept for as long as the law says. If this page changes, the new version is put here with a new date.</>,
  },
];

export default function Privacy() {
  return <TextPage title="Privacy" intro="You can use all of Grout UI without telling us who you are. This is the little that is collected, and who sees it." updated="1 January 2027" sections={sections} />;
}
