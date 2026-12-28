// Takes the still picture that each library card shows until its live preview has started.
// Run it after adding a component or changing how one looks, with the site running:
//   npm i --no-save playwright-core
//   node scripts/posters.mjs http://localhost:3000 [part of a URL, to redo only those]
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { framingOf } from "../src/registry/framing.ts";

const [site = "http://localhost:3000", only = ""] = process.argv.slice(2);

// The pages say which pictures they want.
const wanted = new Set();
for (const page of ["/component", "/background", "/section", "/landing-page"]) {
  const response = await fetch(site + page);
  if (!response.ok) throw new Error(`${page} answered ${response.status}`);
  for (const [src] of (await response.text()).matchAll(/\/posters\/[\w/.-]+\.webp/g)) if (src.includes(only)) wanted.add(src);
}
if (!wanted.size) throw new Error("No pictures to take.");

const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const queue = [...wanted];
const failed = [];

async function take(src) {
  const [, href, theme = "dark"] = src.match(/^\/posters(\/.+?)(?:\.(dark|light))?\.webp$/);
  const { width, height, zoom, x, y, scroll, stroke } = framingOf(href);
  const page = await browser.newPage({ viewport: { width, height }, colorScheme: theme });
  try {
    await page.goto(`${site}/preview${href}`, { waitUntil: "load" });
    await page.evaluate(([theme, scroll]) => {
      document.documentElement.dataset.theme = theme;
      document.documentElement.style.scrollbarWidth = "none";
      scrollTo(0, scroll);
      // The theme button and the props button, which a card does not show.
      const style = document.createElement("style");
      style.textContent = "nextjs-portal, [data-preview-controls], button[aria-label^='Switch to'] { display: none !important }";
      document.head.append(style);
    }, [theme, scroll]);
    // Long enough for the scenes to load and the opening animations to end. The landing pages open with a loader.
    await page.waitForTimeout(href.startsWith("/landing-page") ? 12000 : 3500);
    for (let t = 0; stroke && t < 6; t += 0.05)
      await page.mouse.move(width * (0.5 + 0.36 * Math.sin(t)), height * (0.5 + 0.28 * Math.sin(t * 2)));
    const shot = await page.screenshot();
    // The same part of the page that LivePreview shows.
    const w = Math.round(width / zoom), h = Math.round(height / zoom);
    const left = Math.round((width - w) / 2 + x), top = Math.round((height - h) / 2 + y);
    const file = join("public", src);
    await mkdir(dirname(file), { recursive: true });
    await sharp(shot).extract({ left, top, width: w, height: h }).resize(800, 500).webp({ quality: 72 }).toFile(file);
  } catch (error) {
    failed.push(`${src}: ${error.message}`);
  } finally {
    await page.close();
  }
}

await Promise.all(Array.from({ length: 4 }, async () => {
  for (let src; (src = queue.pop()); ) await take(src);
}));
await browser.close();
console.log(`${wanted.size - failed.length} pictures taken.`);
if (failed.length) throw new Error(`Failed:\n${failed.join("\n")}`);
