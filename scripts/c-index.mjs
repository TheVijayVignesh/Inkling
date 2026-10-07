// The app's symbol index (SymbolIndex in src/lib/types.ts) for C and C++ sources, without a parser dependency (no
// tree-sitter, docs/DECISIONS.md M9): a scanner over the source with comments and string contents blanked, which walks
// declaration scopes (file, namespace, extern "C", struct/union/class bodies, enums) and reads each declaration's header.
//   function definitions      kind function (C++: `method` with a `parent` in a class or for `A::f`; `template` for templates)
//   struct / union / enum / class tags   struct, enum, class (a template class or function: template)
//   typedef names, `using X = ...`       typedef
//   #define names                         macro (include guards are skipped)
//   namespaces                            namespace (members get it as `parent`)
//   globals, struct fields, enumerators   variable (fields and scoped enumerators carry a `parent`)
//   #include "x.h"                        imports, with resolvedFile for files in the repo (angle includes only when they resolve)
// Prototypes, forward declarations, `extern` declarations, K&R definitions and `using` declarations are skipped. This is
// the practical level the lessons and bosses need: macro-heavy code and unusual declarators may be missed (a symbol that is
// missing can be hand-listed in repo.json, which wins over generated symbols, see scripts/content-index.mjs).
import { posix } from 'node:path';

export const NATIVE_FILE = /\.(c|h|cc|cpp|cxx|hpp|hh|ipp)$/i;
const HEADER_FILE = /\.(h|hh|hpp|ipp)$/i;
export const isNativeFile = (file) => NATIVE_FILE.test(file);

const IDENT = /[A-Za-z_]\w*/g;
const NOT_A_FUNCTION = new Set([
  'if', 'for', 'while', 'switch', 'return', 'sizeof', 'alignof', 'decltype', 'noexcept', 'typeof', '__typeof__', 'throw', 'catch', 'requires', 'static_assert', '_Static_assert',
  'defined', 'operator', 'new', 'delete', 'typeid', 'co_await', 'co_return', 'co_yield', '__declspec', '__attribute__', 'alignas', '_Alignas', 'explicit',
]);

// ---------------------------------------------------------------------------------------------------------------------
// Masking: same-length copies of the source

/**
 * `noComments`: comments replaced by spaces; `code`: comments and the insides of string and character literals too.
 * Newlines and offsets are kept, so an offset means the same place in all three texts.
 */
export function maskSource(text) {
  const n = text.length;
  const noComments = text.split('');
  const code = text.split('');
  const blank = (arr, a, b) => {
    for (let k = a; k < b; k++) if (arr[k] !== '\n' && arr[k] !== '\r') arr[k] = ' ';
  };
  let i = 0;
  while (i < n) {
    const c = text[i];
    const d = text[i + 1];
    if (c === '/' && d === '/') {
      let j = i;
      while (j < n && text[j] !== '\n') {
        if (text[j] === '\\' && (text[j + 1] === '\n' || (text[j + 1] === '\r' && text[j + 2] === '\n'))) j += text[j + 1] === '\n' ? 1 : 2;
        j++;
      }
      blank(noComments, i, j);
      blank(code, i, j);
      i = j;
    } else if (c === '/' && d === '*') {
      const e = text.indexOf('*/', i + 2);
      const j = e < 0 ? n : e + 2;
      blank(noComments, i, j);
      blank(code, i, j);
      i = j;
    } else if (c === '"') {
      // C++ raw string: R"delim( ... )delim" (optionally prefixed L, u, U, u8)
      const raw = /(?:^|[^\w])(?:u8|u|U|L)?R$/.test(text.slice(Math.max(0, i - 4), i));
      let end = -1;
      if (raw) {
        const open = text.indexOf('(', i);
        const delim = open > 0 && open - i <= 17 ? text.slice(i + 1, open) : null;
        if (delim !== null && !/[\s)\\]/.test(delim)) {
          const close = text.indexOf(`)${delim}"`, open);
          end = close < 0 ? n : close + delim.length + 2;
          blank(code, i + 1, end - 1);
        }
      }
      if (end < 0) {
        let j = i + 1;
        while (j < n && text[j] !== '"' && text[j] !== '\n') j += text[j] === '\\' && j + 1 < n ? 2 : 1;
        end = Math.min(j + 1, n);
        blank(code, i + 1, Math.min(j, n));
      }
      i = end;
    } else if (c === "'") {
      // 1'000'000 (C++14 digit separator) is not a character literal
      let k = i - 1;
      while (k >= 0 && /[\w.']/.test(text[k])) k--;
      if (i > 0 && /\d/.test(text[k + 1] ?? '') && /[0-9a-fA-F]/.test(text[i - 1])) {
        i++;
        continue;
      }
      let j = i + 1;
      while (j < n && text[j] !== "'" && text[j] !== '\n') j += text[j] === '\\' && j + 1 < n ? 2 : 1;
      blank(code, i + 1, Math.min(j, n));
      i = Math.min(j + 1, n);
    } else i++;
  }
  return { noComments: noComments.join(''), code: code.join('') };
}

// ---------------------------------------------------------------------------------------------------------------------
// Small helpers on same-length strings

const blankRange = (s, a, b) => s.slice(0, a) + s.slice(a, b).replace(/[^\n]/g, ' ') + s.slice(b);

/** Index of the bracket matching the one at `open` (or -1). */
function matchClose(s, open, o, c, limit = s.length) {
  let depth = 0;
  for (let i = open; i < limit; i++) {
    if (s[i] === o) depth++;
    else if (s[i] === c && --depth === 0) return i;
  }
  return -1;
}

/** `s` with attributes, template headers, operator symbols and template arguments neutralised (same length). */
function simplify(h) {
  let s = h;
  // __attribute__((..)), __declspec(..), alignas(..), [[..]]
  for (const m of [...s.matchAll(/\b(?:__attribute__|__declspec|alignas|_Alignas)\s*\(/g)]) {
    const open = s.indexOf('(', m.index);
    const close = matchClose(s, open, '(', ')');
    s = blankRange(s, m.index, close < 0 ? s.length : close + 1);
  }
  for (let at = s.indexOf('[['); at >= 0; at = s.indexOf('[[')) {
    const close = s.indexOf(']]', at);
    s = blankRange(s, at, close < 0 ? s.length : close + 2);
  }
  // template <...> prefixes
  let template = false;
  for (let m = /^\s*template\s*</.exec(s); m; m = /^\s*template\s*</.exec(s)) {
    template = true;
    const open = s.indexOf('<', m.index);
    const close = matchClose(s, open, '<', '>');
    s = blankRange(s, 0, close < 0 ? s.length : close + 1);
  }
  // operator(), operator+, operator<<, operator->: keep the word, hide the punctuation from the scans below
  s = s.replace(/\boperator\s*(\(\s*\)|\[\s*\]|->\*?|<<=?|>>=?|<=>|[-+*/%^&|~!=<>,]=?|&&|\|\||\+\+|--)/g, (m) =>
    m.replace(/[^\sA-Za-z_0-9]/g, '\u0001'),
  );
  // template arguments: Name<...> (a `<` that follows an identifier or `>`, not a shift)
  let out = '';
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '<' && s[i + 1] !== '<' && s[i - 1] !== '<' && (depth > 0 || /[\w>]\s*$/.test(s.slice(0, i)))) depth++;
    else if (ch === '>' && depth > 0 && s[i - 1] !== '-') depth--;
    else {
      out += depth > 0 && ch !== '\n' ? ' ' : ch;
      continue;
    }
    out += ' ';
  }
  return { text: out, template };
}

/** Names declared by a comma-separated declarator list (`int a, *b[3], (*cb)(int) = f;` gives a, b, cb). */
function declaratorNames(h, needType = true) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < h.length; i++) {
    if ('([{'.includes(h[i])) depth++;
    else if (')]}'.includes(h[i])) depth--;
    else if (h[i] === ',' && depth === 0) {
      parts.push([start, i]);
      start = i + 1;
    }
  }
  parts.push([start, h.length]);
  const out = [];
  for (const [a, b] of parts) {
    let p = h.slice(a, b);
    const eq = p.search(/=(?!=)/);
    if (eq >= 0) p = p.slice(0, eq);
    p = p.replace(/(?<!:):(?!:)[^]*$/, ''); // bit field width
    const fp = /\(\s*[*^&]+\s*([A-Za-z_]\w*)\s*(?:\[[^\]]*\])?\s*\)\s*\(/.exec(p);
    if (fp) {
      out.push({ name: fp[1], at: a + fp.index + fp[0].indexOf(fp[1]) });
      continue;
    }
    p = p.replace(/\[[^\]]*\]/g, (m) => ' '.repeat(m.length));
    const ids = [...p.matchAll(IDENT)];
    const last = ids.at(-1);
    if (last && ids.length >= (a === 0 && needType ? 2 : 1)) out.push({ name: last[0], at: a + last.index });
  }
  return out;
}

/** The function declared by a header with a `(`: { qualifier, at, len, paren } (the name is `len` characters at `at`) or null. Offsets are in `h`. */
function declaratorId(h) {
  let depth = 0;
  for (let p = 0; p < h.length; p++) {
    if (h[p] === ')' || h[p] === ']') depth = Math.max(0, depth - 1);
    else if (h[p] === '[') depth++;
    else if (h[p] === '(') {
      if (depth++ > 0) continue;
      const pre = h.slice(0, p).replace(/\s+$/, '');
      const m = /((?:[A-Za-z_]\w*\s*::\s*)*)(~\s*[A-Za-z_]\w*|[A-Za-z_]\w*|operator\s*\u0001+|operator\s+[A-Za-z_][\w\s:*&]*?)$/.exec(pre);
      if (!m) continue;
      const word = m[2].replace(/\s+/g, ' ');
      if (NOT_A_FUNCTION.has(word)) continue;
      const qual = m[1].replace(/\s*::\s*$/, '').split(/\s*::\s*/).filter(Boolean).at(-1);
      return { qualifier: qual, at: m.index + m[1].length, len: m[2].length, paren: p };
    }
  }
  return null;
}

/** struct/union/enum/class header: { kw, name, typedef, scoped } or null when it is something else (function, variable). */
function parseTag(t) {
  const m = /^(typedef\s+)?(?:(?:static|extern|const|volatile|inline|constexpr|register|friend)\s+)*(struct|union|class|enum(?:\s+(?:class|struct))?)\b([^]*)$/.exec(t);
  if (!m) return null;
  const head = m[3].split(/(?<!:):(?!:)/)[0]; // before the base clause or the enum's underlying type
  if (/[(=*&,[\]]/.test(head)) return null;
  const ids = (head.match(/[A-Za-z_]\w*(?:\s*::\s*[A-Za-z_]\w*)*/g) ?? []).filter((x) => x !== 'final');
  if (ids.length > 1 && !ids.slice(0, -1).every((x) => /^[A-Z][A-Z0-9_]*$/.test(x))) return null;
  const kw = m[2].split(/\s+/)[0];
  return { kw, name: ids.at(-1)?.split(/\s*::\s*/).at(-1) ?? null, typedef: !!m[1], scoped: /\s/.test(m[2]) };
}

// ---------------------------------------------------------------------------------------------------------------------
// One file

/**
 * @param {string} file @param {string} text
 * @param {{ classes?: Set<string>, namespaces?: Set<string> }} [ctx] names known in the whole repo (for `A::f`)
 */
export function indexNativeFile(file, text, ctx = {}) {
  const { noComments, code } = maskSource(text);
  const lineStarts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') lineStarts.push(i + 1);
  const lineOf = (off) => {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= off) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
  const colOf = (off) => off - lineStarts[lineOf(off) - 1] + 1;
  const isHeader = HEADER_FILE.test(file);
  const classes = ctx.classes ?? new Set();
  const namespaces = ctx.namespaces ?? new Set();

  // ---- preprocessor: includes, macros; the directive lines are blanked in `decl`
  const symbols = [];
  const imports = [];
  const decls = new Set(); // "line:col" of every declaring name, so references skip them
  let decl = code;
  const lines = noComments.split('\n');
  let off = 0;
  let guard = null;
  for (let ln = 0; ln < lines.length; ln++) {
    const start = off;
    let end = off + lines[ln].length;
    let last = ln;
    const dir = /^[ \t]*#[ \t]*(\w+)/.exec(lines[ln]);
    if (dir) {
      while (/\\\r?$/.test(lines[last]) && last + 1 < lines.length) {
        last++;
        end += 1 + lines[last].length;
      }
      const body = noComments.slice(start, end);
      decl = blankRange(decl, start, end);
      if (dir[1] === 'include') {
        const m = /#[ \t]*include[ \t]*([<"])([^>"\n]+)[>"]/.exec(body);
        if (m) imports.push({ source: m[2].trim(), angle: m[1] === '<', names: [], line: ln + 1 });
      } else if (dir[1] === 'ifndef') guard = { name: /ifndef[ \t]+(\w+)/.exec(body)?.[1], line: ln };
      else if (dir[1] === 'define') {
        const m = /#[ \t]*define[ \t]+([A-Za-z_]\w*)/.exec(body);
        if (m) {
          const isGuard = guard && guard.name === m[1];
          const at = start + m.index + m[0].length - m[1].length;
          if (!isGuard) {
            symbols.push({ name: m[1], kind: 'macro', range: [ln + 1, last + 1], exported: isHeader });
            decls.add(`${ln + 1}:${colOf(at)}`);
          }
        }
        guard = null;
      } else guard = null;
    } else if (lines[ln].trim() !== '') guard = null;
    ln = last;
    off = end + 1;
  }

  const add = (name, kind, a, b, { parent, exported, at } = {}) => {
    const range = [lineOf(a), lineOf(b)];
    if (symbols.some((s) => s.name === name && s.range[0] === range[0] && s.kind === kind)) return;
    symbols.push({ name, kind, range, exported: !!exported, ...(parent && { parent }) });
    if (at !== undefined) decls.add(`${lineOf(at)}:${colOf(at)}`);
  };
  const matchBrace = (open, limit) => {
    const c = matchClose(decl, open, '{', '}', limit);
    return c < 0 ? limit : c;
  };

  // ---- declaration scopes
  // scope: { kind: 'file' | 'class' | 'enum', name?: string (class/enum name), anon?: boolean, exported: boolean, scoped?: boolean }
  // Members of a class (and scoped enumerators) get it as `parent`; namespace members stay flat (no parent) so that
  // cross-file "go to definition" finds them.
  const memberOf = (scope) => (scope.kind === 'class' ? scope.name : undefined);

  function scan(from, to, scope) {
    let i = from;
    let knr = false; // inside the parameter declarations of a K&R definition: `int f(a, b) int a; int b; { ... }`
    while (i < to) {
      i += /^[\s;]*/.exec(decl.slice(i, to))[0].length;
      if (i >= to) break;
      const label = /^(?:public|private|protected|signals|slots|Q_SIGNALS|Q_SLOTS)\s*:(?!:)/.exec(decl.slice(i, i + 24));
      if (label) {
        i += label[0].length;
        continue;
      }
      if (scope.kind === 'enum') {
        enumerators(i, to, scope);
        return;
      }
      const stmtStart = i;
      const blanks = []; // brace initializers inside this statement
      let depth = 0;
      let j = i;
      let next = -1; // where scanning resumes when the statement was a block (function, tag, namespace)
      for (; j < to; j++) {
        const ch = decl[j];
        if (ch === '(' || ch === '[') depth++;
        else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
        else if (ch === '}' && j === stmtStart) {
          next = j + 1; // a stray closer from unbalanced #if branches
          break;
        } else if (ch === ';' && depth === 0) break;
        else if (ch === '{') {
          const close = matchBrace(j, to);
          if (depth > 0) {
            j = close;
            continue;
          }
          const r = block(stmtStart, j, close, scope, blanks);
          if (r >= 0) {
            knr = false;
            next = r;
            break;
          }
          blanks.push([j, close]); // brace initializer (`int a[] = {1, 2};`, `Point p{1, 2};`): the statement goes on to its `;`
          j = close;
        }
      }
      if (next >= 0) {
        i = next;
        continue;
      }
      let s = decl.slice(stmtStart, j);
      for (const [a, b] of blanks) s = blankRange(s, a - stmtStart, b - stmtStart + 1);
      if (knr) {
        // a K&R parameter declaration: skipped
      } else if (statement(s, stmtStart, Math.min(j, to - 1), scope) === 'knr') knr = true;
      i = j + 1;
    }
  }

  /**
   * A `{` at statement level: handles namespaces, extern "C", tags and function definitions and returns where scanning
   * resumes; returns -1 when the block is an initializer (the statement continues).
   */
  function block(stmtStart, j, close, scope, blanks) {
    let header = decl.slice(stmtStart, j);
    for (const [a, b] of blanks) header = blankRange(header, a - stmtStart, b - stmtStart + 1);
    const { text: h, template } = simplify(header);
    const t = h.trim();
    const exported = scope.kind === 'class' ? scope.exported : !/\bstatic\b/.test(h) && !scope.anon;
    const ns = /^(?:inline\s+)?namespace\b\s*([^]*)$/.exec(t);
    if (ns || /^extern\s*"[^"]*"\s*$/.test(t)) {
      const name = ns ? ns[1].trim() : '';
      if (name) add(name, 'namespace', stmtStart, close, { exported: isHeader, at: stmtStart + h.indexOf(name.split('::')[0]) });
      scan(j + 1, close, { kind: 'file', anon: scope.anon || (!!ns && !name), exported: scope.exported });
      return close + 1;
    }
    const tag = parseTag(t);
    if (tag) {
      let semi = decl.indexOf(';', close);
      if (semi < 0) semi = decl.length;
      const trailing = decl.slice(close + 1, semi);
      const names = trailing.trim() ? declaratorNames(trailing, false) : [];
      const tagName = tag.name ?? (tag.typedef ? names[0]?.name : undefined) ?? scope.name;
      const kind = template && tag.kw !== 'enum' ? 'template' : tag.kw === 'class' ? 'class' : tag.kw.startsWith('enum') ? 'enum' : 'struct';
      if (tag.name) add(tag.name, kind, stmtStart, close, { exported: isHeader, parent: memberOf(scope), at: stmtStart + h.lastIndexOf(tag.name) });
      for (const n of names) {
        const at = close + 1 + n.at;
        // `typedef struct Entry { … } Entry;` is one declaration: the tag symbol covers it (the Outline keys symbols by name and line).
        if (tag.typedef && n.name === tag.name) continue;
        if (tag.typedef) add(n.name, 'typedef', stmtStart, semi, { exported: isHeader, at, parent: memberOf(scope) });
        else add(n.name, 'variable', stmtStart, semi, { exported: !/\bstatic\b/.test(h), at, parent: memberOf(scope) });
      }
      scan(j + 1, close, { kind: tag.kw.startsWith('enum') ? 'enum' : 'class', name: tagName, exported: isHeader, scoped: tag.scoped });
      return semi + 1;
    }
    if (/\(/.test(h) && !/=/.test(h.slice(0, h.indexOf('(')))) {
      const id = declaratorId(h);
      // `A() : x_{1}, y_{2} {}`: a brace right after a member name in a constructor's initializer list is not the body
      if (id && /^\s*(?:noexcept\b[^:]*)?:(?!:)/.test(h.slice(matchClose(h, id.paren, '(', ')') + 1)) && /[\w>]\s*$/.test(decl.slice(stmtStart, j))) return -1;
      if (id) {
        const q = id.qualifier;
        const asMethod = scope.kind === 'class' || (q && !(namespaces.has(q) && !classes.has(q)));
        const kind = template && !q ? 'template' : asMethod ? 'method' : 'function';
        add(decl.slice(stmtStart + id.at, stmtStart + id.at + id.len).replace(/\s+/g, ' '), kind, stmtStart, close, {
          parent: scope.kind === 'class' ? scope.name : asMethod ? q : undefined,
          exported: scope.kind === 'class' ? scope.exported : exported && !/\binline\b/.test(h),
          at: stmtStart + id.at,
        });
      }
      return decl[close + 1] === ';' ? close + 2 : close + 1;
    }
    if (t === '') return close + 1; // K&R parameter declarations leave a bare block; so do stray compound statements
    return -1;
  }

  function enumerators(from, to, scope) {
    let depth = 0;
    let start = from;
    const flush = (end) => {
      const piece = decl.slice(start, end);
      const m = /^\s*([A-Za-z_]\w*)/.exec(piece);
      if (!m) return;
      const a = start + m[0].length - m[1].length;
      add(m[1], 'variable', a, Math.max(a, start + piece.trimEnd().length - 1), { exported: isHeader, at: a, parent: scope.scoped ? scope.name : undefined });
    };
    for (let k = from; k < to; k++) {
      const ch = decl[k];
      if ('([{'.includes(ch)) depth++;
      else if (')]}'.includes(ch)) depth--;
      else if (ch === ',' && depth === 0) {
        flush(k);
        start = k + 1;
      }
    }
    flush(to);
  }

  /** A declaration without a body: typedef, using-alias, variable. Prototypes and forward declarations add nothing. */
  function statement(s, a, b, scope) {
    const { text: h } = simplify(s);
    const t = h.trim();
    if (!t || !/\s|[*&]/.test(t)) return;
    const first = a + h.search(/\S/);
    const exported = scope.kind === 'class' ? scope.exported : !/\bstatic\b/.test(h) && !scope.anon;
    const parent = memberOf(scope);
    if (/^(?:friend|static_assert|_Static_assert|using\s+namespace|namespace)\b/.test(t)) return;
    const alias = /^using\s+([A-Za-z_]\w*)\s*=/.exec(t);
    if (alias) return add(alias[1], 'typedef', first, b, { exported: isHeader, at: first + alias[0].indexOf(alias[1]), parent });
    if (/^using\b/.test(t)) return;
    if (/^typedef\b/.test(t)) {
      const rest = t.replace(/^typedef\s+/, '');
      const base = h.indexOf(rest);
      for (const n of declaratorNames(rest)) add(n.name, 'typedef', first, b, { exported: isHeader, at: a + base + n.at, parent });
      return;
    }
    if (/^extern\b/.test(t) && !/=/.test(t)) return;
    // forward declarations: `struct S;`, `class C;`, `enum E : int;`
    if (/^(?:struct|union|class|enum(?:\s+(?:class|struct))?)\s+[\w:]+\s*(?:(?<!:):(?!:)[^=]*)?$/.test(t)) return;
    // function pointer variables (`int (*cb)(int) = f;`) are variables; any other `(` before the initializer is a prototype or a call
    const fp = /\(\s*[*^&]+\s*([A-Za-z_]\w*)\s*(?:\[[^\]]*\])?\s*\)\s*\(/.exec(t);
    if (!fp && /\(/.test(t.replace(/=[^]*$/, ''))) {
      const id = declaratorId(h);
      const after = id ? h.slice(matchClose(h, id.paren, '(', ')') + 1) : '';
      return /^\s*(?!const\b|volatile\b|noexcept\b|override\b|final\b|throw\b|requires\b|->|=|__attribute__)[A-Za-z_]\w*[\s*]+[A-Za-z_]/.test(after) && scope.kind === 'file' ? 'knr' : undefined;
    }
    for (const n of declaratorNames(h)) add(n.name, 'variable', first, b, { exported, at: a + n.at, parent });
  }

  scan(0, decl.length, { kind: 'file', exported: isHeader });

  const sorted = symbols.sort((x, y) => x.range[0] - y.range[0] || y.range[1] - x.range[1]);
  return { symbols: sorted, imports, refs: [], decls, codeAll: code };
}

// ---------------------------------------------------------------------------------------------------------------------
// A repo

const SKIP_REF = new Set(['variable']); // fields and locals shadow too easily: only named things of the repo are references

/**
 * Index every C/C++ file of `files`. Includes resolve against the repo's files (the including file's folder, the root,
 * then any file with that path suffix); references are identifiers that name a type, function, macro, class, namespace
 * or global the repo defines (approximate: a local that shadows one counts).
 * @param {Record<string, string>} files @returns {Record<string, { symbols: any[], imports: any[], refs: any[] }>}
 */
export function indexNativeFiles(files) {
  const names = Object.keys(files).filter(isNativeFile);
  const classes = new Set();
  const namespaces = new Set();
  const stripped = {};
  for (const f of names) {
    stripped[f] = maskSource(files[f]).code;
    for (const m of stripped[f].matchAll(/\b(?:class|struct|union)\s+(?:[A-Z][A-Z0-9_]*\s+)*([A-Za-z_]\w*)\s*(?:final\s*)?[:{<]/g)) classes.add(m[1]);
    for (const m of stripped[f].matchAll(/\bnamespace\s+([A-Za-z_]\w*)/g)) namespaces.add(m[1]);
  }
  const out = {};
  const raw = {};
  for (const f of names) raw[f] = indexNativeFile(f, files[f], { classes, namespaces });

  // includes
  for (const f of names) {
    const keep = [];
    for (const imp of raw[f].imports) {
      const cands = [posix.normalize(posix.join(posix.dirname(f), imp.source)), posix.normalize(imp.source)];
      let resolved = cands.find((c) => files[c] !== undefined && isNativeFile(c));
      if (!resolved) {
        const hits = names.filter((n) => n === imp.source || n.endsWith(`/${imp.source}`));
        if (hits.length === 1) resolved = hits[0];
      }
      if (imp.angle && !resolved) continue;
      keep.push({ imp, resolved });
    }
    raw[f].imports = keep.map(({ imp, resolved }) => ({ imp, resolved }));
  }
  for (const f of names) {
    raw[f].imports = raw[f].imports.map(({ imp, resolved }) => {
      const top = resolved ? [...new Set(raw[resolved].symbols.filter((s) => !s.parent).map((s) => s.name))] : [];
      const base = posix.basename(imp.source);
      return { source: imp.source, names: top.length ? top.slice(0, 12) : [base], ...(resolved && { resolvedFile: resolved }) };
    });
  }

  // references
  const defined = new Set();
  for (const f of names) for (const s of raw[f].symbols) if (!SKIP_REF.has(s.kind) || !s.parent) defined.add(s.name.replace(/^~/, '').replace(/^operator.*$/, ''));
  defined.delete('');
  defined.delete('main');
  for (const f of names) {
    const refs = [];
    const lines = raw[f].codeAll.split('\n');
    lines.forEach((line, i) => {
      if (/^\s*#\s*include\b/.test(line)) return;
      for (const m of line.matchAll(IDENT)) {
        if (!defined.has(m[0])) continue;
        if (raw[f].decls.has(`${i + 1}:${m.index + 1}`)) continue;
        refs.push({ name: m[0], line: i + 1, col: m.index + 1 });
      }
    });
    out[f] = { symbols: raw[f].symbols, imports: raw[f].imports, refs };
  }
  return out;
}
