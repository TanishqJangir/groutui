// Merges every component that is made of several files, and type-checks the result as a reader's project would.
//   node --test src/features/component-library/lib/merge-files.test.mjs
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { test } from "node:test";
import ts from "typescript";
import { mergeFiles } from "./merge-files.ts";

const ui = resolve("src/registry/ui");
const docs = globSync("src/registry/metadata/**/*.ts")
  .map((path) => readFileSync(path, "utf8"))
  .filter((text) => /^  file: "/m.test(text))
  .map((text) => ({
    main: text.match(/^  file: "([^"]+)"/m)[1],
    component: text.match(/^  component: "([^"]+)"/m)[1],
    imports: text.match(/^    imports: `([^`]+)`/m)?.[1] ?? "",
  }));

test("merged files type-check, and hold what their example imports", () => {
  const files = new Map();
  for (const { main, component, imports } of docs) {
    const { file, code } = mergeFiles(ui, main, component);
    if (code === readFileSync(join(ui, main), "utf8")) continue;
    assert.doesNotMatch(code, /from "\.|import\("\./, `${file} still imports a file`);
    assert.ok(imports.includes(`"@/components/ui/${file.replace(/\.tsx$/, "")}"`), `the example of ${file} imports another path`);
    files.set(join(ui, "merged", file).replaceAll("\\", "/"), code);
    files.set(join(ui, "merged", `use-${file}`).replaceAll("\\", "/"), imports.replace("@/components/ui/", "./"));
  }
  assert.ok(files.size > 20);

  const { options } = ts.parseJsonConfigFileContent(ts.readConfigFile("tsconfig.json", ts.sys.readFile).config, ts.sys, ".");
  const host = ts.createCompilerHost({ ...options, incremental: false });
  const { fileExists, readFile, getSourceFile } = host;
  // The folder is not on the disk.
  host.directoryExists = (path) => path.endsWith("/ui/merged") || ts.sys.directoryExists(path);
  host.fileExists = (path) => files.has(path) || fileExists(path);
  host.readFile = (path) => files.get(path) ?? readFile(path);
  host.getSourceFile = (path, ...rest) =>
    files.has(path) ? ts.createSourceFile(path, files.get(path), ts.ScriptTarget.Latest, true) : getSourceFile(path, ...rest);
  const program = ts.createProgram([...files.keys(), resolve("next-env.d.ts")], { ...options, incremental: false }, host);
  const problems = [...files.keys()].flatMap((path) => {
    const file = program.getSourceFile(path);
    return [...program.getSyntacticDiagnostics(file), ...program.getSemanticDiagnostics(file)].map(
      (d) => `${path.split("/").pop()}:${file.getLineAndCharacterOfPosition(d.start).line + 1} ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`,
    );
  });
  assert.deepEqual(problems, []);
});
