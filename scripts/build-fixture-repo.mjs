// Builds a test-fixture repo bundle (files + precomputed SymbolIndex) from fixtures/repos/<id>/.
// Interim tool: uses the TypeScript compiler's JS parser. The M8 ingestion CLI (tree-sitter) replaces it.
// Usage: node scripts/build-fixture-repo.mjs <id> <sizeTier>
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, posix, relative } from 'node:path';
import ts from 'typescript';

const [id, sizeTier = 'small'] = process.argv.slice(2);
if (!id) throw new Error('usage: build-fixture-repo.mjs <id> [sizeTier]');
const root = join('fixtures/repos', id);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const files = {};
for (const p of walk(root).sort()) files[relative(root, p).split('\\').join('/')] = readFileSync(p, 'utf8');

const index = { files: {}, defs: {} };

for (const [file, text] of Object.entries(files)) {
  if (!file.endsWith('.js')) continue;
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const line = (pos) => sf.getLineAndCharacterOfPosition(pos).line + 1;
  const range = (node) => [line(node.getStart(sf)), line(node.end)];
  const isExported = (node) => !!node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);

  const symbols = [];
  const imports = [];
  const declNames = new Set(); // identifier nodes that declare something (not refs)

  const markBinding = (name) => {
    if (ts.isIdentifier(name)) declNames.add(name);
    else for (const el of name.elements ?? []) if (!ts.isOmittedExpression(el)) markBinding(el.name);
  };

  const isFn = (init) => init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init));

  // Top level, plus one level into top-level functions (nested functions and body variables).
  function collect(statements, parent) {
    for (const st of statements) {
      if (ts.isFunctionDeclaration(st) && st.name) {
        symbols.push({ name: st.name.text, kind: 'function', range: range(st), exported: !parent && isExported(st), ...(parent && { parent }) });
        if (!parent && st.body) collect(st.body.statements, st.name.text);
      } else if (ts.isClassDeclaration(st) && st.name) {
        symbols.push({ name: st.name.text, kind: 'class', range: range(st), exported: !parent && isExported(st), ...(parent && { parent }) });
        for (const m of st.members)
          if (ts.isMethodDeclaration(m) && m.name && ts.isIdentifier(m.name))
            symbols.push({ name: m.name.text, kind: 'method', range: range(m), exported: false, parent: st.name.text });
      } else if (ts.isVariableStatement(st)) {
        for (const d of st.declarationList.declarations)
          if (ts.isIdentifier(d.name))
            symbols.push({
              name: d.name.text,
              kind: isFn(d.initializer) ? 'function' : 'variable',
              range: range(st),
              exported: !parent && isExported(st),
              ...(parent && { parent }),
            });
      } else if (parent && ts.isReturnStatement(st) && st.expression && ts.isObjectLiteralExpression(st.expression)) {
        // Factory functions returning an object of methods: index the methods under the factory.
        for (const m of st.expression.properties) {
          const fnLike = ts.isMethodDeclaration(m) || (ts.isPropertyAssignment(m) && isFn(m.initializer));
          if (fnLike && m.name && ts.isIdentifier(m.name))
            symbols.push({ name: m.name.text, kind: 'method', range: range(m), exported: false, parent });
        }
      } else if (ts.isImportDeclaration(st) && !parent) {
        const source = st.moduleSpecifier.text;
        const names = [];
        const clause = st.importClause;
        if (clause?.name) names.push(clause.name.text);
        if (clause?.namedBindings && ts.isNamedImports(clause.namedBindings))
          for (const s of clause.namedBindings.elements) names.push(s.name.text);
        if (clause?.namedBindings && ts.isNamespaceImport(clause.namedBindings)) names.push(clause.namedBindings.name.text);
        const resolved = source.startsWith('.') ? posix.normalize(posix.join(posix.dirname(file), source)) : undefined;
        imports.push({ source, names, ...(resolved && files[resolved] !== undefined && { resolvedFile: resolved }) });
      }
    }
  }
  collect(sf.statements, undefined);

  // Declaration names are not references.
  (function visit(node) {
    if ((ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isClassDeclaration(node)) && node.name) declNames.add(node.name);
    if (ts.isVariableDeclaration(node) || ts.isParameter(node) || ts.isBindingElement(node)) markBinding(node.name);
    if (ts.isBindingElement(node) && node.propertyName && ts.isIdentifier(node.propertyName)) declNames.add(node.propertyName);
    if ((ts.isMethodDeclaration(node) || ts.isPropertyAssignment(node)) && ts.isIdentifier(node.name)) declNames.add(node.name);
    if (ts.isImportSpecifier(node) || ts.isExportSpecifier(node) || ts.isNamespaceImport(node)) {
      declNames.add(node.name);
      if (node.propertyName) declNames.add(node.propertyName);
    }
    if (ts.isImportClause(node) && node.name) declNames.add(node.name);
    ts.forEachChild(node, visit);
  })(sf);

  const refs = [];
  (function visit(node) {
    if (ts.isIdentifier(node) && !declNames.has(node)) {
      const { line: l, character } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
      refs.push({ name: node.text, line: l + 1, col: character + 1 });
    }
    ts.forEachChild(node, visit);
  })(sf);

  index.files[file] = { symbols, imports, refs };
  for (const s of symbols) if (!s.parent) (index.defs[s.name] ??= []).push({ file, range: s.range });
}

const bundle = { id, language: 'js', sizeTier, files, symbolIndex: index };
const out = `public/content/js/repos/${id}.json`;
writeFileSync(out, JSON.stringify(bundle, null, 2) + '\n');
console.log(`wrote ${out}: ${Object.keys(files).length} files, ${Object.keys(index.defs).length} top-level defs`);
