// The app's JS symbol index (SymbolIndex in src/lib/types.ts), built with the TypeScript compiler's JS parser:
// top-level functions, classes (and methods), variables, one level into top-level functions, factory-returned
// methods; imports; identifier references. Shared by build-fixture-repo.mjs and publish-content.mjs. indexScript() also
// indexes TypeScript files and the <script> blocks of Svelte components (lineOffset), for scripts/indexing/content-index.mjs.
import { posix } from 'node:path';
import ts from 'typescript';

/** @param {Record<string, string>} files */
export function buildSymbolIndex(files) {
  const index = { files: {}, defs: {} };

  for (const [file, text] of Object.entries(files)) {
    if (!/\.(m?js|cjs)$/.test(file)) continue;
    const { symbols, imports, refs } = indexScript(file, text, files);
    index.files[file] = { symbols, imports, refs };
    for (const s of symbols) if (!s.parent) (Object.hasOwn(index.defs, s.name) ? index.defs[s.name] : (index.defs[s.name] = [])).push({ file, range: s.range });
  }

  return index;
}

/**
 * Symbols, imports and references of one script. `typescript`: parse as TypeScript; `lineOffset`: lines before the
 * script in its file (a Svelte component's <script> block).
 * @param {string} file @param {string} text @param {Record<string, string>} files
 * @param {{ typescript?: boolean, lineOffset?: number }} [opts]
 */
export function indexScript(file, text, files, { typescript = false, lineOffset = 0, jsx = false } = {}) {
  {
    // React files: .jsx parses as JSX, .tsx as TSX (JSX element names are identifiers, so <Row /> counts as a reference to Row).
    const kind = jsx ? (typescript ? ts.ScriptKind.TSX : ts.ScriptKind.JSX) : typescript ? ts.ScriptKind.TS : ts.ScriptKind.JS;
    const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
    const line = (pos) => sf.getLineAndCharacterOfPosition(pos).line + 1 + lineOffset;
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
          if (st.importClause?.isTypeOnly) continue;
          const names = [];
          const clause = st.importClause;
          if (clause?.name) names.push(clause.name.text);
          if (clause?.namedBindings && ts.isNamedImports(clause.namedBindings))
            for (const s of clause.namedBindings.elements) names.push(s.name.text);
          if (clause?.namedBindings && ts.isNamespaceImport(clause.namedBindings)) names.push(clause.namedBindings.name.text);
          const resolved = source.startsWith('.') ? posix.normalize(posix.join(posix.dirname(file), source)) : undefined;
          // TypeScript sources import './x.js' meaning './x.ts' (or leave the extension out).
          // React projects (Vite) leave the extension out: './Row' means './Row.jsx' or './Row.tsx'.
          const target = !resolved ? undefined
            : jsx ? [resolved, ...['.jsx', '.tsx', '.js', '.ts'].map((e) => resolved + e), resolved.replace(/\.js$/, '.ts'), resolved.replace(/\.js$/, '.tsx'), ...['.jsx', '.tsx', '.js', '.ts'].map((e) => `${resolved}/index${e}`)].find((p) => files[p] !== undefined)
            : !typescript ? (files[resolved] !== undefined ? resolved : undefined)
            : [resolved, resolved.replace(/\.js$/, '.ts'), resolved + '.ts', resolved + '.js', resolved + '/index.ts'].find((p) => files[p] !== undefined);
          imports.push({ source, names, ...(target && { resolvedFile: target }) });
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
        refs.push({ name: node.text, line: l + 1 + lineOffset, col: character + 1 });
      }
      ts.forEachChild(node, visit);
    })(sf);

    return { symbols, imports, refs };
  }
}
