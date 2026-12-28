// The app's symbol index (SymbolIndex in src/lib/types.ts) for any track, without new dependencies:
//   .js/.mjs/.cjs/.ts   scripts/indexing/js-index.mjs (TypeScript compiler; .ts parsed as TypeScript)
//   .jsx/.tsx           the same indexer in JSX/TSX mode (React track): components are functions, <Row /> is a reference to Row,
//                       extensionless imports ('./Row') resolve to .jsx/.tsx/.js/.ts files
//   .svelte             each <script> block through the same indexer (line-offset), plus references in the markup
//   .c .h .cpp .cc .cxx .hpp .hh .ipp   scripts/indexing/c-index.mjs (declaration scanner: functions, structs, enums, typedefs, macros, classes,
//                       namespaces, templates; #include resolution; references to repo-defined names)
//   .py                 scripts/indexing/py-index.mjs (Python's `ast` on Pyodide: functions, classes, methods, module variables and class
//                       attributes; imports resolved to repo files; references to repo-defined names)
//   .rs                 scripts/indexing/rs-index.mjs (the Lezer Rust grammar: fns, methods by impl/trait, structs, enums, traits, type
//                       aliases, inline modules, macro_rules!, consts and statics, fields and variants; `mod x;` and `use` paths
//                       resolved to repo files; references to repo-defined names)
//   .sql                CREATE TABLE/VIEW/FUNCTION/PROCEDURE/TRIGGER statements and CTEs (WITH name AS (...)), found
//                       by a small scanner that skips comments, strings and dollar-quoted bodies only when looking for
//                       statement ends; references are identifiers that name an indexed object
// Hand-listed symbols from content/<t>/repos/<id>/repo.json (checked against the files by the content builds) are
// merged in and win over generated ones with the same file and name: answer keys, traces and grader spans use them.
import { posix } from 'node:path';
import { indexScript } from './js-index.mjs';
import { indexNativeFiles, isNativeFile } from './c-index.mjs';
import { indexPythonFiles } from './py-index.mjs';
import { indexRustFiles } from './rs-index.mjs';
import { sqlStatements } from '../../shared/runner/sqlSplit.js';

const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/g;
const IDENT = /[A-Za-z_$][\w$]*/g;

/** Line number (1-based) of a character offset. */
const lineAt = (text, offset) => text.slice(0, offset).split('\n').length;

function indexSvelte(file, text, files) {
  const out = { symbols: [], imports: [], refs: [] };
  const spans = [];
  for (const m of text.matchAll(SCRIPT)) {
    const start = m.index + m[0].indexOf('>') + 1;
    spans.push([m.index, m.index + m[0].length]);
    const r = indexScript(file, m[2], files, { typescript: /lang=["']ts["']/.test(m[1]), lineOffset: lineAt(text, start) - 1 });
    out.symbols.push(...r.symbols);
    out.refs.push(...r.refs);
    for (const i of r.imports) {
      // .svelte imports resolve like JS; './x.svelte.js' may be './x.svelte.ts' in TypeScript projects.
      if (!i.resolvedFile && i.source.startsWith('.')) {
        const p = posix.normalize(posix.join(posix.dirname(file), i.source));
        const hit = [p, p.replace(/\.js$/, '.ts'), p + '.ts', p + '.js'].find((x) => files[x] !== undefined);
        if (hit) i.resolvedFile = hit;
      }
      out.imports.push(i);
    }
  }
  // Markup references: identifiers inside {…} expressions and directive values that name something the script declares.
  const names = new Set(out.symbols.map((s) => s.name).concat(out.imports.flatMap((i) => i.names)));
  const inScript = (o) => spans.some(([a, b]) => o >= a && o < b);
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if (inScript(i)) continue;
    const c = text[i];
    if (c === '{') depth++;
    else if (c === '}') depth = Math.max(0, depth - 1);
    else if (depth > 0 && /[A-Za-z_$]/.test(c) && !/[\w$.#@:]/.test(text[i - 1] ?? ' ')) {
      IDENT.lastIndex = i;
      const id = IDENT.exec(text)[0];
      if (names.has(id)) {
        const line = lineAt(text, i);
        out.refs.push({ name: id, line, col: i - text.lastIndexOf('\n', i - 1) });
      }
      i += id.length - 1;
    }
  }
  // Components used in the markup (<Row …>) refer to their imports.
  for (const m of text.matchAll(/<([A-Z][\w$]*)[\s/>]/g))
    if (!inScript(m.index) && names.has(m[1])) out.refs.push({ name: m[1], line: lineAt(text, m.index), col: m.index - text.lastIndexOf('\n', m.index - 1) + 1 });
  return out;
}

const CREATE =
  /^CREATE\s+(?:OR\s+REPLACE\s+)?(?:(?:TEMP|TEMPORARY|UNLOGGED)\s+)?(TABLE|MATERIALIZED\s+VIEW|VIEW|FUNCTION|PROCEDURE|TRIGGER)\s+(?:IF\s+NOT\s+EXISTS\s+)?((?:"[^"]+"|[\w$]+)(?:\.(?:"[^"]+"|[\w$]+))?)/i;
const KIND = { TABLE: 'table', VIEW: 'view', FUNCTION: 'function', PROCEDURE: 'function', TRIGGER: 'trigger' };
const bare = (n) => n.split('.').pop().replace(/"/g, '');

function indexSql(file, text) {
  const symbols = [];
  for (const [a, b] of sqlStatements(text)) {
    const stmt = text.slice(a, b + 1);
    const m = CREATE.exec(stmt);
    let parent;
    if (m) {
      const kind = KIND[m[1].toUpperCase().replace(/\s+/g, ' ').replace('MATERIALIZED ', '')];
      parent = bare(m[2]);
      symbols.push({ name: parent, kind, range: [lineAt(text, a), lineAt(text, b)], exported: false });
    }
    // CTEs: WITH [RECURSIVE] name [(cols)] AS [[NOT] MATERIALIZED] ( … ), name AS ( … )
    const CTE = /(\bWITH\s+(?:RECURSIVE\s+)?|,\s*)([A-Za-z_][\w$]*)\s*(?:\([^()]*\)\s*)?AS\s+(?:(?:NOT\s+)?MATERIALIZED\s+)?\(/gi;
    for (const c of stmt.matchAll(CTE)) {
      if (/^,/.test(c[1]) && !precededByCte(stmt, c.index)) continue;
      const open = c.index + c[0].length - 1;
      const close = matchParen(stmt, open);
      const nameAt = a + c.index + c[0].indexOf(c[2], c[1].length);
      symbols.push({
        name: c[2],
        kind: 'cte',
        range: [lineAt(text, nameAt), lineAt(text, a + (close < 0 ? stmt.length - 1 : close))],
        exported: false,
        ...(parent && { parent }),
      });
    }
  }
  return { symbols, imports: [], refs: [] };
}

function matchParen(s, open) {
  let d = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === "'") {
      i = s.indexOf("'", i + 1);
      if (i < 0) return -1;
    } else if (s[i] === '(') d++;
    else if (s[i] === ')' && --d === 0) return i;
  }
  return -1;
}

/** A `, name AS (` continues a WITH list only if the text before it ends a CTE body: `) ,`. */
function precededByCte(stmt, at) {
  return /\)\s*$/.test(stmt.slice(0, at)) && /\bWITH\b/i.test(stmt.slice(0, at));
}

/** SQL references: identifiers outside comments and strings that name an indexed SQL object (case-insensitive). */
function sqlRefs(text, defs, ownDecls) {
  const refs = [];
  const lines = text.split('\n');
  lines.forEach((raw, i) => {
    const code = raw.replace(/--.*$/, '').replace(/'(?:[^']|'')*'/g, (s) => ' '.repeat(s.length));
    for (const m of code.matchAll(/[A-Za-z_][\w$]*/g)) {
      const name = defs.get(m[0].toLowerCase());
      if (!name || ownDecls.has(`${i + 1}:${name}`)) continue;
      refs.push({ name, line: i + 1, col: m.index + 1 });
    }
  });
  return refs;
}

/**
 * @param {Record<string, string>} files
 * @param {{ file: string, name: string, kind: string, range: [number, number], parent?: string, exported?: boolean }[]} [hand]
 */
export function buildContentIndex(files, hand = []) {
  const index = { files: {}, defs: {} };
  for (const [file, text] of Object.entries(files)) {
    if (/\.(m?js|cjs)$/.test(file)) index.files[file] = indexScript(file, text, files);
    else if (/\.ts$/.test(file) && !/\.d\.ts$/.test(file)) index.files[file] = indexScript(file, text, files, { typescript: true });
    else if (/\.jsx$/.test(file)) index.files[file] = indexScript(file, text, files, { jsx: true });
    else if (/\.tsx$/.test(file)) index.files[file] = indexScript(file, text, files, { jsx: true, typescript: true });
    else if (/\.svelte$/.test(file)) index.files[file] = indexSvelte(file, text, files);
    else if (/\.sql$/.test(file)) index.files[file] = indexSql(file, text);
  }
  // C and C++ files are indexed together: includes, `A::f` definitions and references look at the whole repo.
  Object.assign(index.files, indexNativeFiles(Object.fromEntries(Object.entries(files).filter(([f]) => isNativeFile(f)))));
  // Python files are indexed together too (imports resolve between them, references look at the whole repo).
  Object.assign(index.files, indexPythonFiles(files));
  // Rust files too (`mod` declarations and `use` paths resolve between them).
  Object.assign(index.files, indexRustFiles(files));
  // Hand-listed symbols win: a generated symbol with the same name whose lines overlap is replaced (keeping its
  // parent when the hand-listed one names none).
  const generated = new Set(Object.values(index.files).flatMap((f) => f.symbols));
  for (const h of hand) {
    const fs = (index.files[h.file] ??= { symbols: [], imports: [], refs: [] });
    const i = fs.symbols.findIndex((s) => generated.has(s) && s.name === h.name && s.range[0] <= h.range[1] && h.range[0] <= s.range[1]);
    const parent = h.parent ?? (i >= 0 ? fs.symbols[i].parent : undefined);
    const sym = { name: h.name, kind: h.kind, range: h.range, exported: !!h.exported, ...(parent && { parent }) };
    if (i >= 0) fs.symbols[i] = sym;
    else if (!fs.symbols.some((s) => s.name === h.name && s.range[0] === h.range[0] && s.range[1] === h.range[1])) fs.symbols.push(sym);
  }
  for (const fs of Object.values(index.files)) fs.symbols.sort((a, b) => a.range[0] - b.range[0] || b.range[1] - a.range[1]);
  // SQL references to any SQL object in the repo (tables, views, functions, triggers; CTEs only within their file).
  const sqlDefs = new Map();
  for (const [file, fs] of Object.entries(index.files))
    if (file.endsWith('.sql')) for (const s of fs.symbols) if (s.kind !== 'cte') sqlDefs.set(s.name.toLowerCase(), s.name);
  for (const [file, fs] of Object.entries(index.files)) {
    if (!file.endsWith('.sql')) continue;
    const own = new Map(sqlDefs);
    for (const s of fs.symbols) if (s.kind === 'cte') own.set(s.name.toLowerCase(), s.name);
    const decls = new Set(fs.symbols.map((s) => `${s.range[0]}:${s.name}`));
    fs.refs = sqlRefs(files[file], own, decls);
  }
  for (const [file, fs] of Object.entries(index.files))
    for (const s of fs.symbols) if (!s.parent && s.kind !== 'cte') (Object.hasOwn(index.defs, s.name) ? index.defs[s.name] : (index.defs[s.name] = [])).push({ file, range: s.range });
  return index;
}

/** The innermost non-variable symbol at each line, as The Study computes it (src/lib/ide/symbols.ts enclosingSymbols). */
export function innermostAt(index, file, line) {
  const syms = (index.files[file]?.symbols ?? []).filter((s) => s.kind !== 'variable' && s.range[0] <= line && line <= s.range[1]);
  syms.sort((a, b) => b.range[1] - b.range[0] - (a.range[1] - a.range[0]));
  return syms[syms.length - 1]?.name;
}
