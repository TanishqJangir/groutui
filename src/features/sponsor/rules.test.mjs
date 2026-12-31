import assert from "node:assert/strict";
import test from "node:test";
import { formatPrice, isShown, readBrand, readSponsors } from "./rules.ts";

const sub = (brand, day, more) => ({
  created_at: `2026-01-0${day}T00:00:00Z`,
  next_billing_date: `2026-02-0${day}T00:00:00Z`,
  cancel_at_next_billing_date: false,
  metadata: { brand, site: "https://a.example" },
  ...more,
});
const ending = { cancel_at_next_billing_date: true };

test("only a short name and a web address make a sponsor", () => {
  assert.deepEqual(readBrand("  Acme   Co ", "https://acme.example"), { name: "Acme Co", href: "https://acme.example/" });
  for (const site of ["javascript:alert(1)", "acme", "https://localhost", "https://bank.example@evil.example", undefined]) assert.equal(readBrand("Acme", site), null);
  for (const name of ["", "   ", "a".repeat(25), 5]) assert.equal(readBrand(name, "https://acme.example"), null);
});

test("three places, oldest first, and an unreadable brand takes none", () => {
  const two = readSponsors([sub("B", 2), sub("A", 1), sub("", 3)]);
  assert.deepEqual(two.sponsors.map(({ name }) => name), ["A", "B"]);
  assert.equal(two.open, 1);
  assert.equal(readSponsors([sub("A", 1), sub("B", 2), sub("C", 3)]).open, 0);
});

test("a website that is up is recognised, whatever its name", () => {
  const up = [{ name: "Acme", href: "https://acme.example/" }];
  for (const same of ["https://acme.example/", "http://www.acme.example/pricing?ref=1", "https://ACME.example"]) assert.equal(isShown(same, up), true);
  for (const other of ["https://acme.test/", "https://shop.acme.example/", "https://notacme.example/"]) assert.equal(isShown(other, up), false);
  assert.equal(isShown("https://acme.example/", []), false);
});

test("the day a place opens", () => {
  assert.equal(readSponsors([sub("A", 1), sub("B", 2), sub("C", 3)]).opensOn, null);
  assert.equal(readSponsors([sub("A", 1), sub("B", 2, ending), sub("C", 3, ending)]).opensOn, "2026-02-02T00:00:00Z");
  // With a fourth sponsor, two have to leave.
  assert.equal(readSponsors([sub("A", 1), sub("B", 2, ending), sub("C", 3, ending), sub("D", 4)]).opensOn, "2026-02-03T00:00:00Z");
});

test("prices", () => {
  const month = { payment_frequency_count: 1, payment_frequency_interval: "Month" };
  assert.equal(formatPrice({ price: 5000, currency: "USD", ...month }), "$50 a month");
  assert.equal(formatPrice({ price: 4950, currency: "USD", ...month, payment_frequency_count: 3 }), "$49.50 every 3 months");
  assert.equal(formatPrice({ price: 5000, currency: "JPY", ...month }), "¥5,000 a month");
});
