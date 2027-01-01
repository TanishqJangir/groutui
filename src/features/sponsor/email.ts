"use server";

import { headers } from "next/headers";
import { siteConfig } from "@/lib/site";
import { mayRequest } from "./limit";
import { requestMail } from "./request-mail";
import { MAX_NAME, readBrand } from "./rules";

// `again` is only ever set by startSponsorship in actions.ts, which this stands in for.
type Answer = { text: string; sent?: boolean; again?: string };

// shortcut: a request by email until Dodo turns live payments on, then give the form startSponsorship again.
export async function askToSponsor(_last: Answer | null, form: FormData): Promise<Answer> {
  const sponsor = readBrand(form.get("brand"), form.get("site"));
  if (!sponsor) return { text: `Give a name of up to ${MAX_NAME} letters and your site's full address, such as https://example.com.` };
  const email = form.get("email");
  if (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { text: "Give an email address, so that we can write back." };
  // Only a bot fills in the field that nobody sees.
  const visitor = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (form.get("leave-empty") || !mayRequest(visitor)) return { text: `This form cannot send your request right now. Please write to ${siteConfig.email}.` };
  try {
    const key = process.env.RESEND_API_KEY;
    if (!key) throw new Error("RESEND_API_KEY must be set");
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        // Resend's own sender needs no domain, but only delivers to the address of the Resend account.
        from: "Grout UI <onboarding@resend.dev>",
        to: siteConfig.email,
        reply_to: email,
        ...requestMail(sponsor, email),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Resend answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
  } catch (error) {
    console.error("Could not send the sponsor request", error);
    return { text: `The email did not go out. Please try again in a minute, or write to ${siteConfig.email}.` };
  }
  return { text: `Sent. We will write to you at ${email}.`, sent: true };
}
