// Makes what a gallery tile shows of each component: a still picture and, if it moves, a short loop of it.
// Both are recorded from the real component on its /preview page. Run it after adding a component or changing
// how one looks, with the site running and ffmpeg installed:
//   npm i --no-save playwright-core
//   node scripts/previews.mjs http://localhost:3000 [part of a URL, to redo only those]
// The page's clock is stepped by hand, one frame at a time, so every loop is smooth however heavy the scene is.
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { framingOf } from "../src/registry/framing.ts";

const [site = "http://localhost:3000", only = ""] = process.argv.slice(2);
const LIST = "src/features/component-library/previews.json";
const FPS = 30;
const LOOP = 4 * FPS;
// The end of a loop fades into the frames just before its start, so it has no seam.
const FADE = 18;
// What a component without colours of its own stands on: a little off the page, so its tile has an edge.
const surface = { dark: "#161617", light: "#f1f1f3" };

const list = existsSync(LIST) ? JSON.parse(readFileSync(LIST, "utf8")) : {};
const docs = globSync("src/registry/metadata/**/*.ts").map((file) => {
  const path = file.replaceAll("\\", "/");
  const added = execFileSync("git", ["log", "--follow", "--diff-filter=A", "--format=%aI", "--", path], { encoding: "utf8" }).trim().split("\n").at(-1);
  return { href: path.slice("src/registry/metadata".length, -3), themed: !readFileSync(path, "utf8").includes("ownColours: true"), added: added || new Date().toISOString() };
});
for (const href of Object.keys(list)) if (!docs.some((doc) => doc.href === href)) delete list[href];

const failed = [];

async function record(browser, href, theme, name, moving) {
  const { width, height, zoom, x, y, scroll, stroke, drag, travel, settle } = framingOf(href);
  const seen = { width: width / zoom, height: height / zoom };
  const page = await browser.newPage({
    viewport: { width, height },
    colorScheme: theme,
    deviceScaleFactor: Math.min(1600 / seen.width, 3200 / width),
  });
  try {
    await page.clock.install();
    await page.goto(`${site}/preview${href}`, { waitUntil: "load" });
    await page.evaluate(([theme, colour]) => {
      document.documentElement.dataset.theme = theme;
      document.documentElement.style.scrollbarWidth = "none";
      if (colour) document.body.style.backgroundColor = colour;
      const style = document.createElement("style");
      style.textContent = "nextjs-portal, [data-preview-controls], button[aria-label^='Switch to'] { display: none !important }";
      document.head.append(style);
    }, [theme, name.includes(".") && surface[theme]]);
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(5000);
    await page.evaluate((top) => scrollTo(0, top), scroll);
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 500));

    const step = async (ms) => {
      await page.clock.fastForward(ms);
      // CSS animations and transitions keep the browser's own time, so they are moved along here.
      await page.evaluate((ms) => {
        for (const a of document.getAnimations()) {
          // Driven by scrolling, not by time.
          if (a.timeline !== document.timeline) continue;
          const end = a.effect?.getComputedTiming().endTime ?? Infinity;
          const to = Number(a.currentTime ?? 0) + (a.__held ? ms : 0);
          if (!a.__held) { a.pause(); a.__held = true; }
          if (to >= end) a.finish(); else a.currentTime = to;
        }
      }, ms);
    };
    // Until its opening has ended.
    for (let t = 0; t < settle; t += 50) await step(50);

    const cdp = await page.context().newCDPSession(page);
    const clip = { x: (width - seen.width) / 2 + x, y: (height - seen.height) / 2 + y, ...seen };
    // The area is measured from the top of the page, not of the window.
    const shoot = async (format, scale) => {
      const y = clip.y + (await page.evaluate(() => scrollY));
      return Buffer.from((await cdp.send("Page.captureScreenshot", { format, quality: format === "jpeg" ? 95 : undefined, clip: { ...clip, y, scale } })).data, "base64");
    };
    const at = (frame) => {
      const turn = (2 * Math.PI * (frame - FADE)) / LOOP;
      return drag
        ? [width * (0.5 + 0.22 * Math.sin(turn)), height * 0.5]
        : [width / 2 + x + seen.width * 0.36 * Math.sin(turn), height / 2 + y + seen.height * 0.28 * Math.sin(turn * 2)];
    };
    if (stroke || drag) {
      // Once round first, so trails and springs are already going.
      await page.mouse.move(...at(FADE));
      if (drag) await page.mouse.down();
      for (let i = -LOOP / 2; i < 0; i++) { await page.mouse.move(...at(i)); await step(33); }
    }

    const frames = [];
    let still;
    for (let i = 0; i < FADE + LOOP; i++) {
      if (stroke || drag) await page.mouse.move(...at(i));
      if (travel) await page.evaluate((top) => scrollTo(0, top), scroll + travel * (0.5 - 0.5 * Math.cos((2 * Math.PI * (i - FADE)) / LOOP)));
      await step(i % 3 ? 33 : 34);
      // The still is the loop's first frame, so playing starts without a jump.
      if (i === FADE) still = await shoot("png", 1);
      frames.push(await shoot("jpeg", 800 / 1600));
    }

    const out = `public/previews${name}`;
    mkdirSync(dirname(out), { recursive: true });
    const picture = sharp(still).resize(1600, 1000);
    await picture.clone().avif({ quality: 58 }).toFile(`${out}.avif`);
    await picture.clone().resize(800, 500).avif({ quality: 58 }).toFile(`${out}.800.avif`);

    // How much of the picture changes, from a few frames made very small.
    const small = await Promise.all([18, 48, 78, 108].map((i) => sharp(frames[i]).resize(200, 125).greyscale().raw().toBuffer()));
    const change = Math.max(...small.slice(1).map((b) => b.reduce((sum, v, i) => sum + (Math.abs(v - small[0][i]) > 6 ? 1 : 0), 0) / b.length));
    // The light take moves if the dark one did, so both have a loop.
    const moves = moving || change > 0.002;
    if (moves) {
      const ffmpeg = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-", "-filter_complex",
        `[0]scale=800:500:flags=lanczos,split[a][b];[a]trim=start_frame=${FADE},setpts=PTS-STARTPTS[main];[b]trim=end_frame=${FADE},setpts=PTS-STARTPTS[head];[main][head]xfade=fade:duration=${FADE / FPS}:offset=${(LOOP - FADE) / FPS},scale=out_range=tv:out_color_matrix=bt709,format=yuv420p[v]`,
        "-map", "[v]", "-an",
        // Plays on every browser's own hardware, but only in video colours: the full range of the frames is refused by some.
        "-c:v", "libx264", "-preset", "veryslow", "-crf", "28", "-maxrate", "1100k", "-bufsize", "2200k", "-movflags", "+faststart",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", `${out}.mp4`], { stdio: ["pipe", "inherit", "inherit"] });
      const done = new Promise((ok, no) => ffmpeg.on("close", (code) => (code ? no(new Error(`ffmpeg ended with ${code}`)) : ok())));
      for (const frame of frames) if (!ffmpeg.stdin.write(frame)) await new Promise((ok) => ffmpeg.stdin.once("drain", ok));
      ffmpeg.stdin.end();
      await done;
    } else rmSync(`${out}.mp4`, { force: true });
    return { moves, hash: createHash("sha1").update(still).digest("hex").slice(0, 8) };
  } finally {
    await page.close();
  }
}

const queue = docs.filter(({ href }) => href.includes(only));
const total = queue.length;
if (!total) throw new Error(`Nothing matches ${only}.`);

async function make({ href, themed, added }) {
  // Its own browser: a scene that brings the graphics process down leaves every later one in that browser blank.
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
  // A page that has crashed never answers.
  let timer;
  const late = new Promise((_, no) => (timer = setTimeout(() => no(new Error("took over 3 minutes")), 180_000)));
  try {
    const takes = [];
    for (const theme of themed ? ["dark", "light"] : ["dark"])
      takes.push(await Promise.race([late, record(browser, href, theme, themed ? `${href}.${theme}` : href, takes.some((take) => take.moves))]));
    list[href] = { v: takes.map((t) => t.hash).join("").slice(0, 10), added: list[href]?.added ?? added, themed, clip: takes.some((t) => t.moves) };
    // After each one, so a run that is stopped keeps what it has made.
    writeFileSync(LIST, JSON.stringify(Object.fromEntries(Object.entries(list).sort(([a], [b]) => (a < b ? -1 : 1))), null, 2) + "\n");
  } finally {
    clearTimeout(timer);
    await browser.close();
  }
}

await Promise.all(Array.from({ length: 2 }, async () => {
  for (let doc; (doc = queue.shift()); ) {
    try {
      await make(doc).catch(() => make(doc));
      console.log(`${total - queue.length}/${total} ${doc.href}${list[doc.href].clip ? "" : " (still)"}`);
    } catch (error) {
      failed.push(`${doc.href}: ${error.message}`);
      console.log(`FAILED ${failed.at(-1)}`);
    }
  }
}));
if (failed.length) throw new Error(`Failed:\n${failed.join("\n")}`);
