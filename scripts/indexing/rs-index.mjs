// The symbol index (SymbolIndex in src/lib/types.ts) for Rust files, built with the Lezer Rust grammar (`@codemirror/lang-rust`,
// already the app's highlighter), so declarations come from a real parse, not a regex scanner.
//
//   symbols   function   `fn` at module level (also inside an inline `mod`, with `parent` = the module)
//             method     `fn` inside `impl Type` / `impl Trait for Type` (`parent` = Type) or inside `trait T` (`parent` = T)
//             struct     `struct` and `union`;  enum `enum`;  trait `trait`;  typedef `type X = …` (also associated types)
//             namespace  an inline `mod name { … }` (a `mod name;` declaration is an import, below)
//             macro      `macro_rules! name`
//             variable   `const` and `static` items (in an impl or trait: `parent` = the type), struct fields and enum variants
//                        (`parent` = the struct or enum)
//             range      first line of the item, including the `#[…]` attributes and `///` doc comments directly above it, to its last line
//             exported   the item is `pub` (any `pub(…)` too); fields and variants follow their parent's `pub` for variants, their own for fields
//   imports   `use` declarations: { source: the path as written (`crate::lexer::Token`), names: the names it binds (`Token`, or the
//             alias after `as`; a glob binds none), resolvedFile: the repo file of the module the path names, when one exists }
//             `mod name;` declarations: { source: 'mod name', names: ['name'], resolvedFile: `name.rs` or `name/mod.rs` next to the
//             declaring module (src/main.rs and src/lib.rs declare their siblings; src/a.rs declares src/a/name.rs) }
//   refs      every identifier (value, type, field or method name) that names a symbol declared anywhere in the repo, with its 1-based
//             line and column (characters); the declaring tokens themselves are not references
// Files that do not parse cleanly are still indexed (Lezer recovers); hand-listed repo.json symbols win (scripts/indexing/content-index.mjs).
import { posix } from 'node:path';
import { rustLanguage } from '@codemirror/lang-rust';

const RS_FILE = /\.rs$/;
export const isRustFile = (file) => RS_FILE.test(file);

const ITEM_KIND = { StructItem: 'struct', UnionItem: 'struct', EnumItem: 'enum', TraitItem: 'trait', TypeItem: 'typedef', AssociatedType: 'typedef', ModItem: 'namespace', MacroDefinition: 'macro', ConstItem: 'variable', StaticItem: 'variable' };
const ID_NODES = new Set(['Identifier', 'TypeIdentifier', 'FieldIdentifier', 'BoundIdentifier', 'ScopeIdentifier']);

/** 1-based line starts of a text, for offset → line/column. */
function lineTable(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) starts.push(i + 1);
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return { line: lo + 1, col: offset - starts[lo] + 1 };
  };
}

const childOf = (node, name) => {
  for (let c = node.firstChild; c; c = c.nextSibling) if (c.name === name) return c;
  return null;
};
const childrenOf = (node) => {
  const out = [];
  for (let c = node.firstChild; c; c = c.nextSibling) out.push(c);
  return out;
};

/** The name node of an item: the first identifier child (BoundIdentifier for fns, TypeIdentifier for types, Identifier for macros). */
function nameNode(node) {
  for (let c = node.firstChild; c; c = c.nextSibling) if (c.name === 'BoundIdentifier' || c.name === 'TypeIdentifier' || c.name === 'Identifier') return c;
  return null;
}
const isPub = (node) => !!childOf(node, 'Vis');

/** The type an `impl` block is for: `impl Foo`, `impl<T> Foo<T>`, `impl Trait for Foo` → Foo. */
function implTarget(node, text) {
  const kids = childrenOf(node);
  const forAt = kids.findIndex((k) => k.name === 'for');
  for (const k of forAt >= 0 ? kids.slice(forAt + 1) : kids.slice(1)) {
    if (k.name === 'DeclarationList') break;
    if (k.name === 'TypeIdentifier') return text.slice(k.from, k.to);
    if (k.name === 'GenericType' || k.name === 'ScopedTypeIdentifier') {
      const ids = childrenOf(k).filter((x) => x.name === 'TypeIdentifier');
      const id = k.name === 'GenericType' ? ids[0] ?? childOf(k, 'ScopedTypeIdentifier') : ids.at(-1);
      if (id?.name === 'ScopedTypeIdentifier') return text.slice(id.from, id.to).split('::').at(-1).trim();
      if (id) return text.slice(id.from, id.to);
    }
  }
  return undefined;
}

/** Start offset of an item including the attributes and doc comments directly above it. */
function itemStart(node, text) {
  // `#[derive(Debug)] struct P` parses as AttributeItem(Attribute, StructItem): the attribute wraps the item.
  while (node.parent?.name === 'AttributeItem') node = node.parent;
  let start = node.from;
  for (let p = node.prevSibling; p; p = p.prevSibling) {
    if (p.name !== 'AttributeItem' && p.name !== 'LineComment' && p.name !== 'BlockComment') break;
    if (p.name !== 'AttributeItem' && !/^\/\/[/!]|^\/\*[*!]/.test(text.slice(p.from, p.from + 3))) break;
    if (/\n\s*\n/.test(text.slice(p.to, start))) break; // a blank line ends the run
    start = p.from;
  }
  return start;
}

function parseFile(file, text) {
  const tree = rustLanguage.parser.parse(text);
  const at = lineTable(text);
  const symbols = [];
  const declared = new Set(); // offsets of declaring identifiers (not references)
  const mods = []; // `mod name;` declarations
  const uses = [];
  const add = (node, kind, parent, exported, nameN = nameNode(node)) => {
    if (!nameN) return;
    declared.add(nameN.from);
    const name = text.slice(nameN.from, nameN.to);
    const end = at(Math.max(node.from, node.to - 1)).line;
    symbols.push({ name, kind, range: [at(itemStart(node, text)).line, end], exported, ...(parent ? { parent } : {}) });
  };
  // Walk items with their container (the impl target, trait or module the item sits in).
  const visit = (node, ctx) => {
    for (let c = node.firstChild; c; c = c.nextSibling) {
      const n = c.name;
      if (n === 'AttributeItem') visit(c, ctx); // the item an attribute decorates is its child
      else if (n === 'FunctionItem' || n === 'FunctionSignatureItem') {
        add(c, ctx.kind === 'impl' || ctx.kind === 'trait' ? 'method' : 'function', ctx.parent, isPub(c) || ctx.kind === 'trait');
        // nested fns inside a body are not indexed; their identifiers still count as references
      } else if (n === 'ImplItem') {
        const target = implTarget(c, text);
        const list = childOf(c, 'DeclarationList');
        if (list) visit(list, { kind: 'impl', parent: target });
      } else if (n === 'TraitItem') {
        add(c, 'trait', ctx.kind === 'mod' ? ctx.parent : undefined, isPub(c));
        const name = nameNode(c);
        const list = childOf(c, 'DeclarationList');
        if (list && name) visit(list, { kind: 'trait', parent: text.slice(name.from, name.to) });
      } else if (n === 'ModItem') {
        const list = childOf(c, 'DeclarationList');
        const name = nameNode(c);
        if (!name) continue;
        if (list) {
          add(c, 'namespace', ctx.kind === 'mod' ? ctx.parent : undefined, isPub(c));
          visit(list, { kind: 'mod', parent: text.slice(name.from, name.to) });
        } else {
          declared.add(name.from);
          mods.push(text.slice(name.from, name.to));
        }
      } else if (n === 'StructItem' || n === 'UnionItem' || n === 'EnumItem') {
        const name = nameNode(c);
        add(c, ITEM_KIND[n], ctx.kind === 'mod' ? ctx.parent : undefined, isPub(c));
        if (!name) continue;
        const owner = text.slice(name.from, name.to);
        const fields = childOf(c, 'FieldDeclarationList');
        if (fields) for (const f of childrenOf(fields)) if (f.name === 'FieldDeclaration') add(f, 'variable', owner, isPub(f), childOf(f, 'FieldIdentifier'));
        const variants = childOf(c, 'EnumVariantList');
        if (variants) for (const v of childrenOf(variants)) if (v.name === 'EnumVariant') add(v, 'variable', owner, isPub(c), nameNode(v));
      } else if (ITEM_KIND[n]) {
        add(c, ITEM_KIND[n], ctx.kind === 'top' ? undefined : ctx.parent, isPub(c) || ctx.kind === 'trait');
      } else if (n === 'UseDeclaration') {
        uses.push(c);
      } else if (n === 'MacroInvocation' || n === 'ExpressionStatement') {
        // macro_rules! name { … } parses as a MacroDefinition in this grammar; anything else is not an item
      }
    }
  };
  visit(tree.topNode, { kind: 'top' });
  // References: every identifier that is not a declaring token (filtered to repo names later).
  const idents = [];
  tree.iterate({
    enter: (n) => {
      if (!ID_NODES.has(n.name) || declared.has(n.from)) return;
      const { line, col } = at(n.from);
      idents.push({ name: text.slice(n.from, n.to), line, col });
    },
  });
  return { symbols, mods, uses: uses.map((u) => useEntries(u, text)).flat(), idents };
}

/** `use a::b::{C, D as E, f::*};` → [{ path: ['a','b','C'], name: 'C' }, { path: ['a','b','D'], name: 'E' }, { path: ['a','b','f'], name: null }]. */
function useEntries(node, text) {
  const src = text.slice(node.from, node.to).replace(/^\s*(?:pub(?:\([^)]*\))?\s+)?use\s+/, '').replace(/;\s*$/, '');
  const out = [];
  const walk = (prefix, s) => {
    s = s.trim();
    const brace = s.indexOf('{');
    if (brace >= 0 && s.endsWith('}')) {
      const head = s.slice(0, brace).replace(/::\s*$/, '');
      const inner = s.slice(brace + 1, -1);
      let depth = 0;
      let cur = '';
      const parts = [];
      for (const ch of inner) {
        if (ch === '{') depth++;
        if (ch === '}') depth--;
        if (ch === ',' && depth === 0) {
          parts.push(cur);
          cur = '';
        } else cur += ch;
      }
      parts.push(cur);
      const base = head ? [...prefix, ...head.split('::').map((x) => x.trim())] : prefix;
      for (const p of parts) if (p.trim()) walk(base, p);
      return;
    }
    const m = /^(.*?)(?:\s+as\s+(\w+))?$/.exec(s);
    const segs = m[1].split('::').map((x) => x.trim()).filter(Boolean);
    const path = [...prefix, ...segs];
    const last = path.at(-1);
    if (last === '*') out.push({ path: path.slice(0, -1), name: null, text: path.join('::') });
    else out.push({ path, name: m[2] ?? (last === 'self' ? path.at(-2) : last), text: path.join('::') });
  };
  walk([], src);
  return out;
}

/** The directory a file's child modules live in: src/main.rs, src/lib.rs, mod.rs → their directory; src/a.rs → src/a. */
const childDir = (file) => {
  const base = posix.basename(file);
  const dir = posix.dirname(file) === '.' ? '' : posix.dirname(file);
  if (['main.rs', 'lib.rs', 'mod.rs'].includes(base) || /(^|\/)(src\/bin|examples|tests|benches)$/.test(dir)) return dir;
  return posix.join(dir, base.replace(/\.rs$/, ''));
};
const modFile = (files, dir, name) => [posix.join(dir, `${name}.rs`), posix.join(dir, name, 'mod.rs')].find((f) => files[f] !== undefined);

/** The crate root of a file: the nearest src/lib.rs or src/main.rs above it, else the file's own directory (single-file programs). */
function crateRootDir(files, file) {
  for (let d = posix.dirname(file); ; d = posix.dirname(d)) {
    const dd = d === '.' ? '' : d;
    if (files[posix.join(dd, 'src/lib.rs')] !== undefined || files[posix.join(dd, 'src/main.rs')] !== undefined) return posix.join(dd, 'src');
    if (files[posix.join(dd, 'lib.rs')] !== undefined || files[posix.join(dd, 'main.rs')] !== undefined) return dd;
    if (d === '.' || d === '/' || d === '') return '';
  }
}

/** The deepest repo file a module path reaches (`crate::a::b::C` → src/a/b.rs if it exists, else src/a.rs). */
function resolvePath(files, file, path) {
  let dir;
  let segs = [...path];
  if (segs[0] === 'crate') {
    dir = crateRootDir(files, file);
    segs = segs.slice(1);
  } else if (segs[0] === 'self') {
    dir = childDir(file);
    segs = segs.slice(1);
  } else if (segs[0] === 'super') {
    dir = posix.dirname(childDir(file));
    segs = segs.slice(1);
    while (segs[0] === 'super') {
      dir = posix.dirname(dir);
      segs = segs.slice(1);
    }
    if (dir === '.') dir = '';
  } else {
    // `use mycrate::x` from a binary or test: the crate's own library; anything else (std, core) is external.
    dir = crateRootDir(files, file);
  }
  let hit;
  for (const s of segs) {
    const f = modFile(files, dir, s);
    if (!f) break;
    hit = f;
    dir = childDir(f);
  }
  return hit;
}

/**
 * Indexes the `.rs` files of a repo together (module declarations and `use` paths resolve between them; references look at the
 * whole repo).
 * @param {Record<string, string>} files path → source (other files are ignored)
 */
export function indexRustFiles(files) {
  const rs = Object.entries(files).filter(([f]) => isRustFile(f));
  if (!rs.length) return {};
  const parsed = Object.fromEntries(rs.map(([f, t]) => [f, parseFile(f, t)]));
  const names = new Set(Object.values(parsed).flatMap((p) => p.symbols.map((s) => s.name)));
  const out = {};
  for (const [file, p] of Object.entries(parsed)) {
    const imports = [];
    for (const m of p.mods) imports.push({ source: `mod ${m}`, names: [m], ...(modFile(files, childDir(file), m) ? { resolvedFile: modFile(files, childDir(file), m) } : {}) });
    for (const u of p.uses) {
      const resolved = resolvePath(files, file, u.path);
      const prev = imports.find((i) => i.source === u.text);
      if (prev) continue;
      imports.push({ source: u.text, names: u.name ? [u.name] : [], ...(resolved ? { resolvedFile: resolved } : {}) });
    }
    const bound = new Set(imports.flatMap((i) => i.names));
    const refs = p.idents.filter((r) => names.has(r.name) || bound.has(r.name));
    out[file] = { symbols: p.symbols, imports, refs };
  }
  return out;
}
