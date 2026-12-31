"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { dodo, PRODUCT, sponsorsNow } from "./dodo";
import { isShown, MAX_NAME, readBrand } from "./rules";

// `again` is the website that is already up, for the button that goes on with it all the same.
type Problem = { text: string; again?: string };

// Opens Dodo's checkout, if a place is still open. Returns what went wrong.
export async function startSponsorship(_last: Problem | null, form: FormData): Promise<Problem | null> {
  const sponsor = readBrand(form.get("brand"), form.get("site"));
  if (!sponsor) return { text: `Give a name of up to ${MAX_NAME} letters and your site's full address, such as https://example.com.` };
  const email = form.get("email");
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { text: "Give an email address, for the receipts and renewals." };
  let checkout: string;
  try {
    const { sponsors, open } = await sponsorsNow();
    if (!open) return { text: "The last place was just taken. Please come back when one opens." };
    const { hostname } = new URL(sponsor.href);
    if (form.get("again") !== hostname && isShown(sponsor.href, sponsors)) {
      return { text: `${hostname} is already up as a sponsor. If you continue, it takes a second place, paid for separately.`, again: hostname };
    }
    const session = await dodo<{ checkout_url: string }>("/checkouts", {
      product_cart: [{ product_id: PRODUCT, quantity: 1 }],
      // Filled in at the checkout. Dodo writes to it about payments and renewals.
      customer: { email, name: sponsor.name },
      metadata: { brand: sponsor.name, site: sponsor.href },
      return_url: `${(await headers()).get("origin")}/sponsor/done`,
      // Short, so that few people can be paying for the same last place.
      session_expires_in_minutes: 30,
    });
    checkout = session.checkout_url;
  } catch (error) {
    console.error("Could not open the checkout", error);
    return { text: "The checkout did not open. Please try again in a minute." };
  }
  redirect(checkout);
}
