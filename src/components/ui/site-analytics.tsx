"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

// Gallery tiles load /preview pages in iframes, which would each count as a page view.
function skipPreviews(event: BeforeSendEvent) {
  return new URL(event.url).pathname.startsWith("/preview/") ? null : event;
}

export function SiteAnalytics() {
  return <Analytics beforeSend={skipPreviews} />;
}
