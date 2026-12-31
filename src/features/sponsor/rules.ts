export type Sponsor = { name: string; href: string };

// How many brands take turns in the sponsor's place.
export const PLACES = 3;
export const MAX_NAME = 24;

// What the API says about a subscription, as far as it matters here.
export type Subscription = {
  created_at: string;
  next_billing_date: string;
  cancel_at_next_billing_date: boolean;
  metadata: Record<string, unknown>;
};

// Read again from the subscription and not only from the form: a payment link can carry any metadata.
export function readBrand(brand: unknown, site: unknown): Sponsor | null {
  if (typeof brand !== "string" || typeof site !== "string") return null;
  const name = brand.replace(/\s+/g, " ").trim();
  if (!name || name.length > MAX_NAME || site.length > 300 || !URL.canParse(site)) return null;
  const { protocol, hostname, username, href } = new URL(site);
  if (!/^https?:$/.test(protocol) || !hostname.includes(".") || username) return null;
  return { name, href };
}

// The website a link leads to: its pages, http or https, and "www." make no difference.
const websiteOf = (href: string) => new URL(href).hostname.replace(/^www\.|\.$/g, "");

export const isShown = (site: string, sponsors: Sponsor[]) => sponsors.some(({ href }) => websiteOf(href) === websiteOf(site));

// Everyone who has paid is shown, oldest first, even a fourth who paid in the same minute as the third.
export function readSponsors(subscriptions: Subscription[]) {
  const paid = subscriptions
    .toSorted((a, b) => a.created_at.localeCompare(b.created_at))
    .flatMap((sub) => {
      const sponsor = readBrand(sub.metadata.brand, sub.metadata.site);
      return sponsor ? [{ sponsor, ends: sub.cancel_at_next_billing_date ? sub.next_billing_date : null }] : [];
    });
  const open = Math.max(0, PLACES - paid.length);
  return {
    sponsors: paid.map(({ sponsor }) => sponsor),
    open,
    // The first day a place opens, known only once a sponsor has cancelled.
    opensOn: open ? null : (paid.flatMap(({ ends }) => ends ?? []).sort()[paid.length - PLACES] ?? null),
  };
}

type Price = { price: number; currency: string; payment_frequency_count: number; payment_frequency_interval: string };

export function formatPrice({ price, currency, payment_frequency_count: count, payment_frequency_interval: interval }: Price) {
  const format = new Intl.NumberFormat("en", { style: "currency", currency, trailingZeroDisplay: "stripIfInteger" });
  // The API counts in the smallest unit: cents, or whole yen.
  const amount = format.format(price / 10 ** new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits!);
  const unit = interval.toLowerCase();
  return count === 1 ? `${amount} a ${unit}` : `${amount} every ${count} ${unit}s`;
}
