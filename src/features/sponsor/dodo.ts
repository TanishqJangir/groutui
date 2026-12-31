import { cacheLife, cacheTag } from "next/cache";
import { formatPrice, PLACES, readSponsors, type Subscription } from "./rules";

// Dodo Payments keeps the sponsors: each is an active subscription, with the brand and its site as metadata.
export const PRODUCT = process.env.DODO_SPONSOR_PRODUCT_ID;
export const SPONSORS_TAG = "sponsors";

export async function dodo<T>(path: string, body?: object): Promise<T> {
  const key = process.env.DODO_PAYMENTS_API_KEY;
  if (!key || !PRODUCT) throw new Error("DODO_PAYMENTS_API_KEY and DODO_SPONSOR_PRODUCT_ID must both be set");
  // The key says which of the two it is for. The base URL is only set to try things against a stand-in.
  const base = process.env.DODO_PAYMENTS_BASE_URL ?? `https://${key.startsWith("dodo_test_") ? "test" : "live"}.dodopayments.com`;
  const response = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Dodo Payments answered ${response.status} to ${path}: ${(await response.text()).slice(0, 300)}`);
  return response.json();
}

// As it is this moment. A sponsor whose renewal failed keeps the place while Dodo still tries the card (past_due).
export async function sponsorsNow() {
  const lists = await Promise.all(
    ["active", "past_due"].map((status) => dodo<{ items: Subscription[] }>(`/subscriptions?product_id=${PRODUCT}&status=${status}&page_size=100`)),
  );
  return readSponsors(lists.flatMap(({ items }) => items));
}

// For the pages: at most a minute old, so sponsors come and go without a new deploy.
export async function getSponsorship() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 60, expire: 86400 });
  cacheTag(SPONSORS_TAG);
  const none = { sponsors: [], open: PLACES, opensOn: null, price: null };
  if (!process.env.DODO_PAYMENTS_API_KEY || !PRODUCT) return none;
  try {
    const [now, product] = await Promise.all([sponsorsNow(), dodo<{ price: Parameters<typeof formatPrice>[0] }>(`/products/${PRODUCT}`)]);
    return { ...now, price: formatPrice(product.price) };
  } catch (error) {
    // The pages must still open when Dodo is down.
    console.error("Could not read the sponsors", error);
    return none;
  }
}
