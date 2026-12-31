#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { createInterface } from "node:readline/promises";

// GROUTUI_URL points it at a local copy of the site.
const site = process.env.GROUTUI_URL ?? "https://groutui.com";
const root = process.cwd();

const utils = `// Joins class names, skipping falsy ones.
export function cn(...inputs: (string | false | null | undefined)[]) {
  return inputs.filter(Boolean).join(" ");
}
`;

function stop(message) {
  console.error(message);
  process.exit(1);
}

async function download(path) {
  const response = await fetch(`${site}/${path}`).catch(() => stop(`Could not reach ${site}. Check your connection.`));
  if (response.status === 404) return null;
  if (!response.ok) stop(`${site}/${path} answered ${response.status}. Try again in a moment.`);
  return response;
}

// Where "@/" points, from the config. Without one, src if there is a src folder.
function sourceFolder() {
  for (const name of ["tsconfig.json", "tsconfig.app.json", "jsconfig.json"]) {
    if (!existsSync(join(root, name))) continue;
    // shortcut: read with a pattern, as these files may hold comments; parse them if an "extends" ever matters.
    const config = readFileSync(join(root, name), "utf8");
    const target = config.match(/"@\/\*"\s*:\s*\[\s*"([^"*]*)\*"/)?.[1];
    const base = config.match(/"baseUrl"\s*:\s*"([^"]*)"/)?.[1] ?? ".";
    if (target !== undefined) return { folder: join(base, target), alias: true };
  }
  return { folder: existsSync(join(root, "src")) ? "src" : ".", alias: false };
}

// The site sends the paths, so none may lead out of the project.
function inside(...parts) {
  const path = resolve(root, ...parts);
  if (!path.startsWith(root.endsWith(sep) ? root : root + sep)) stop(`Refused to write outside this project: ${path}`);
  return path;
}

// Looks upwards too: in a monorepo the lockfile is at the top.
function installer() {
  const lockfiles = {
    "pnpm-lock.yaml": "pnpm add",
    "yarn.lock": "yarn add",
    "bun.lock": "bun add",
    "bun.lockb": "bun add",
    "package-lock.json": "npm install",
  };
  for (let folder = root; ; folder = dirname(folder)) {
    const found = Object.keys(lockfiles).find((name) => existsSync(join(folder, name)));
    if (found) return lockfiles[found];
    if (folder === dirname(folder)) return "npm install";
  }
}

const sameText = (a, b) => a.toString().replaceAll("\r\n", "\n") === b.toString().replaceAll("\r\n", "\n");

async function add(slug) {
  const packageFile = join(root, "package.json");
  if (!existsSync(packageFile)) stop("There is no package.json here. Run this in your project's folder.");
  const item = await (await download(`r/${slug}.json`))?.json();
  if (!item) stop(`There is nothing called "${slug}". Browse everything at ${site}`);

  // Everything is downloaded before anything is written, so a lost connection leaves no half of it behind.
  const { folder, alias } = sourceFolder();
  const files = item.files.map(({ file, code }) => ({ path: inside(folder, "components/ui", file), data: Buffer.from(code) }));
  files.push(
    ...(await Promise.all(
      item.assets.map(async (asset) => {
        const response = await download(asset);
        if (!response) stop(`${site}/${asset} is missing. Nothing was added.`);
        return { path: inside("public", asset), data: Buffer.from(await response.arrayBuffer()) };
      }),
    )),
  );
  const needsUtils = item.files.some(({ code }) => code.includes('"@/lib/utils"'));
  const hasUtils = ["ts", "tsx", "js", "jsx"].some((end) => existsSync(join(root, folder, `lib/utils.${end}`)));
  if (needsUtils && !hasUtils) files.push({ path: inside(folder, "lib/utils.ts"), data: Buffer.from(utils) });

  const show = (path) => relative(root, path).replaceAll("\\", "/");
  const changed = files.filter(({ path, data }) => existsSync(path) && !sameText(readFileSync(path), data));
  let keep = [];
  if (changed.length) {
    console.log(`These files are already here and differ:\n${changed.map(({ path }) => `  ${show(path)}`).join("\n")}`);
    let answer = "";
    if (process.stdin.isTTY) {
      const prompt = createInterface({ input: process.stdin, output: process.stdout });
      answer = await prompt.question("Replace them? (y/N) ");
      prompt.close();
    }
    if (!/^y(es)?$/i.test(answer.trim())) keep = changed;
  }
  for (const file of files) {
    if (keep.includes(file)) continue;
    mkdirSync(dirname(file.path), { recursive: true });
    writeFileSync(file.path, file.data);
    console.log(`  + ${show(file.path)}`);
  }
  if (keep.length) console.log(`Kept your ${keep.length === 1 ? "file" : `${keep.length} files`} as before.`);

  const project = JSON.parse(readFileSync(packageFile, "utf8"));
  const installed = { ...project.dependencies, ...project.devDependencies };
  const packages = item.dependencies.filter((name) => !installed[name.replace(/(?<=.)@.*$/, "")]);
  // They go through a shell below.
  if (packages.some((name) => !/^[\w@/.-]+$/.test(name))) stop(`Refused to install: ${packages.join(" ")}`);
  if (packages.length) {
    const command = `${installer()} ${packages.join(" ")}`;
    console.log(`\n${command}`);
    // A shell, because on Windows npm and the others are .cmd files.
    if (spawnSync(command, { shell: true, stdio: "inherit", cwd: root }).status !== 0)
      stop(`\nThe files are in, but the packages are not. Run this yourself: ${command}`);
  }

  console.log(`\n${item.name} is in your project. Use it with:\n\n${item.imports}\n\n${item.requirements}`);
  if (!alias) console.log(`\nYour project has no "@/" import path. Set one to ${folder === "." ? "./" : `./${folder}/`}, or change the "@/" imports by hand.`);
}

const [command, ...slugs] = process.argv.slice(2);
if (command !== "add" || !slugs.length || slugs.some((slug) => !/^[a-z0-9-]+$/.test(slug)))
  stop(`Usage: npx groutui@latest add <name>\nFor example: npx groutui@latest add earthrise\nBrowse the names at ${site}`);
for (const slug of slugs) await add(slug);
