import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("index.mjs", import.meta.url));
const picture = Buffer.from([0, 255, 13, 10, 128]);
const item = (more) =>
  JSON.stringify({ name: "Box", requirements: "React.", imports: "import Box", dependencies: [], assets: [], files: [], ...more });
const pages = {
  "/r/box.json": item({
    files: [{ file: "box/box.tsx", code: 'import { cn } from "@/lib/utils";\n' }],
    assets: ["demo/box/a.webp"],
    dependencies: ["@scope/thing@1.2.3"],
  }),
  "/demo/box/a.webp": picture,
  "/r/escape.json": item({ files: [{ file: "../../../../out.tsx", code: "" }] }),
  "/r/broken.json": item({ files: [{ file: "broken.tsx", code: "" }], assets: ["demo/gone.webp"] }),
};
const server = createServer((request, response) => {
  const page = pages[request.url];
  response.writeHead(page ? 200 : 404).end(page);
});
const made = [];
before(() => new Promise((done) => server.listen(0, done)));
after(() => {
  server.close();
  for (const folder of made) rmSync(folder, { recursive: true });
});

function project(files = {}) {
  const folder = mkdtempSync(join(tmpdir(), "groutui-"));
  made.push(folder);
  // The package counts as installed, so the test never runs npm.
  writeFileSync(join(folder, "package.json"), '{ "dependencies": { "@scope/thing": "1.2.3" } }');
  for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text);
  return folder;
}
const run = (cwd, ...args) =>
  new Promise((done) => {
    const env = { ...process.env, GROUTUI_URL: `http://localhost:${server.address().port}` };
    const child = execFile(process.execPath, [cli, ...args], { cwd, env }, (error, stdout, stderr) =>
      done({ code: error?.code ?? 0, out: stdout + stderr }),
    );
    child.stdin.end();
  });

test("adds the code, the pictures and cn where @/ points", async () => {
  const folder = project({ "tsconfig.json": '{ /* paths */ "paths": { "@/*": ["./src/*"] } }' });
  const { code, out } = await run(folder, "add", "box");
  assert.equal(code, 0, out);
  assert.ok(existsSync(join(folder, "src/components/ui/box/box.tsx")));
  assert.ok(existsSync(join(folder, "src/lib/utils.ts")));
  assert.deepEqual(readFileSync(join(folder, "public/demo/box/a.webp")), picture);
});

test("keeps a changed file when nobody can answer", async () => {
  const folder = project();
  mkdirSync(join(folder, "components/ui/box"), { recursive: true });
  writeFileSync(join(folder, "components/ui/box/box.tsx"), "mine");
  const { out } = await run(folder, "add", "box");
  assert.match(out, /Kept your file/);
  assert.equal(readFileSync(join(folder, "components/ui/box/box.tsx"), "utf8"), "mine");
});

test("writes nothing for a wrong name, a missing picture or a path out of the project", async () => {
  const folder = project();
  for (const slug of ["nope", "broken", "escape", "../box"]) assert.equal((await run(folder, "add", slug)).code, 1, slug);
  assert.ok(!existsSync(join(folder, "components")));
});
