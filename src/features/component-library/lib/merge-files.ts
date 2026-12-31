import { readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import ts from "typescript";

export type ComponentSource = { file: string; code: string };

type Statement = { text: string; names: string[]; uses: Set<string>; keep: boolean };

// A component as the one file a reader copies. The files it imports from src/registry/ui are written into it,
// without what it does not use, and CSS modules become a <style> with their names prefixed by the file's.
// It throws on what it cannot merge. merge-files.test.mjs type-checks every merged file.
export function mergeFiles(root: string, main: string, component: string): ComponentSource {
  const imports = new Map<string, { bare: boolean; names: Map<string, string> }>();
  const statements: Statement[] = [];
  const css: string[] = [];
  const seen = new Set<string>();
  let client = false;

  function add(path: string) {
    if (seen.has(path)) return;
    seen.add(path);
    const code = readFileSync(path, "utf8").replaceAll("\r\n", "\n");
    const file = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    // Text to change, by its place in the file.
    const edits: { from: number; to: number; text: string }[] = [];
    const own: ts.Statement[] = [];
    let styles = "";

    for (const node of file.statements) {
      if (ts.isExpressionStatement(node) && ts.isStringLiteral(node.expression)) {
        client ||= node.expression.text === "use client";
      } else if (ts.isImportDeclaration(node)) {
        const from = (node.moduleSpecifier as ts.StringLiteral).text;
        const clause = node.importClause;
        const named = clause?.namedBindings;
        if (from.endsWith(".module.css") && from.startsWith(".")) {
          styles = clause!.name!.text;
          css.push(scopeCss(join(dirname(path), from)));
        } else if (from.startsWith(".")) {
          if (!named || !ts.isNamedImports(named) || clause.name || named.elements.some((el) => el.propertyName))
            throw new Error(`${path}: import from ${from} by plain names, so it can be merged`);
          add(resolveFile(join(dirname(path), from)));
        } else {
          const entry = imports.get(from) ?? { bare: false, names: new Map<string, string>() };
          imports.set(from, entry);
          entry.bare ||= !clause;
          const type = clause?.phaseModifier === ts.SyntaxKind.TypeKeyword ? "type " : "";
          const put = (name: string, text: string) => {
            // Imported both as a type and as a value: the value covers both.
            if (!entry.names.get(name) || entry.names.get(name)!.startsWith("type ")) entry.names.set(name, text);
          };
          if (clause?.name) put(clause.name.text, `${type}default ${clause.name.text}`);
          if (named && ts.isNamespaceImport(named)) put(named.name.text, `${type}* as ${named.name.text}`);
          if (named && ts.isNamedImports(named))
            for (const el of named.elements) put(el.name.text, type && !el.isTypeOnly ? type + el.getText() : el.getText());
        }
      } else if (ts.isExportDeclaration(node) || ts.isExportAssignment(node)) {
        throw new Error(`${path}: export where things are declared, so it can be merged`);
      } else own.push(node);
    }

    const scope = scopeOf(path);
    for (const node of own) {
      const uses = new Set<string>();
      const visit = (child: ts.Node) => {
        if (ts.isIdentifier(child)) uses.add(child.text);
        if (styles && ts.isPropertyAccessExpression(child) && child.expression.getText() === styles) {
          const attribute = ts.isJsxExpression(child.parent) && ts.isJsxAttribute(child.parent.parent);
          const at = attribute ? child.parent : child;
          edits.push({ from: at.getStart(), to: at.end, text: `"${scope}-${child.name.text}"` });
          return;
        }
        ts.forEachChild(child, visit);
      };
      visit(node);
      if (styles && uses.has(styles)) throw new Error(`${path}: only ${styles}.name can be merged`);

      const exported = ts.canHaveModifiers(node) && ts.getModifiers(node)?.find((m) => m.kind === ts.SyntaxKind.ExportKeyword);
      if (exported && path !== join(root, main)) edits.push({ from: exported.getStart(), to: exported.end + 1, text: "" });

      const isMain = ts.isFunctionDeclaration(node) && node.name?.text === component;
      if (isMain && css.length) {
        const root = node.body!.statements.findLast(ts.isReturnStatement)?.expression;
        const element = root && ts.isParenthesizedExpression(root) ? root.expression : root;
        if (!element || !ts.isJsxElement(element)) throw new Error(`${path}: ${component} must return an element, for its <style>`);
        const at = element.openingElement.end;
        // href and precedence have React put it in the head, once.
        edits.push({ from: at, to: at, text: `\n      <style href="${scope}" precedence="default">{CSS}</style>` });
        uses.add("CSS");
      }

      // With the comments above it, and one after it on its last line.
      const index = file.statements.indexOf(node);
      const start = index ? lineEnd(code, file.statements[index - 1].end) : 0;
      const end = lineEnd(code, node.end);
      let text = code.slice(start, end);
      for (const edit of edits.filter(({ from }) => from >= start && from < end).sort((a, b) => b.from - a.from))
        text = text.slice(0, edit.from - start) + edit.text + text.slice(edit.to - start);
      statements.push({
        text,
        names: namesOf(node),
        uses,
        keep: ts.isExpressionStatement(node) || path === join(root, main),
      });
    }
  }

  const whole = readFileSync(join(root, main), "utf8");
  if (!/from ["']\.\.?\//.test(whole)) return { file: main, code: whole };
  add(join(root, main));
  if (css.length) {
    const text = css.join("\n\n").replace(/[\\`]|\$\{/g, "\\$&");
    statements.unshift({ text: `\n\nconst CSS = \`\n${text}\n\`;`, names: ["CSS"], uses: new Set(), keep: false });
  }

  // From the component's own file, whatever is used, and what that uses in turn.
  const used = new Set<string>();
  const queue = statements.filter(({ keep }) => keep);
  for (const { uses } of queue)
    for (const name of uses) {
      if (used.has(name)) continue;
      used.add(name);
      for (const other of statements)
        if (!other.keep && other.names.includes(name)) {
          other.keep = true;
          queue.push(other);
        }
    }

  const kept = statements.filter(({ keep }) => keep);
  const head: string[] = [];
  const names = kept.flatMap((statement) => statement.names);
  for (const [from, entry] of imports) {
    const list = [...entry.names].filter(([name]) => used.has(name));
    names.push(...list.map(([name]) => name));
    const texts = list.map(([, text]) => text);
    const alone = texts.filter((text) => /^(type )?(default |\* as )/.test(text));
    const named = texts.filter((text) => !alone.includes(text));
    if (entry.bare) head.push(`import "${from}";`);
    for (const text of alone) head.push(`import ${text.replace("default ", "")} from "${from}";`);
    if (named.length) {
      const allTypes = named.every((text) => text.startsWith("type "));
      const inside = named.map((text) => (allTypes ? text.slice(5) : text)).join(", ");
      head.push(`import ${allTypes ? "type " : ""}{ ${inside} } from "${from}";`);
    }
  }
  const twice = names.find((name, index) => names.indexOf(name) !== index);
  if (twice) throw new Error(`${main}: "${twice}" is declared in two of its files. Rename one, so they can be merged.`);

  const body = kept.map(({ text }) => text).join("").trim();
  return {
    file: basename(main),
    code: `${client ? '"use client";\n\n' : ""}${head.join("\n")}\n\n${body}\n`,
  };
}

const scopeOf = (path: string) => basename(path).replace(/(\.module)?\.\w+$/, "");

function lineEnd(code: string, at: number) {
  return at + code.slice(at).match(/^[ \t]*(\/\/[^\n]*)?/)![0].length;
}

function resolveFile(path: string) {
  const found = [".ts", ".tsx"].map((end) => path + end).find((file) => ts.sys.fileExists(file));
  if (!found) throw new Error(`${path} is not a .ts or .tsx file`);
  return found;
}

function namesOf(node: ts.Statement): string[] {
  if (ts.isVariableStatement(node)) {
    const names: string[] = [];
    const collect = (name: ts.BindingName) => {
      if (ts.isIdentifier(name)) names.push(name.text);
      else for (const el of name.elements) if (ts.isBindingElement(el)) collect(el.name);
    };
    for (const { name } of node.declarationList.declarations) collect(name);
    return names;
  }
  const { name } = node as ts.Statement & { name?: ts.Node };
  return name && ts.isIdentifier(name) ? [name.text] : [];
}

// What a bundler does for a CSS module: class and animation names become the file's own.
function scopeCss(path: string) {
  const scope = scopeOf(path);
  const code = readFileSync(path, "utf8").replaceAll("\r\n", "\n").trim();
  const animations = [...code.matchAll(/@keyframes\s+([\w-]+)/g)].map(([, name]) => name);
  return code
    .split(/(\/\*[\s\S]*?\*\/)/)
    .map((part, index) => {
      if (index % 2) return part;
      const scoped = part
        .replace(/\.(-?[A-Za-z_][\w-]*)/g, `.${scope}-$1`)
        .replace(/:global\(((?:[^()]|\([^()]*\))*)\)/g, "$1")
        .replace(/(@keyframes\s+)([\w-]+)/g, `$1${scope}-$2`);
      return scoped.replace(/(animation(?:-name)?:)([^;}]*)/g, (_, property, value) =>
        property + value.replace(/(?<![\w-])[A-Za-z][\w-]*/g, (word: string) => (animations.includes(word) ? `${scope}-${word}` : word)),
      );
    })
    .join("");
}
