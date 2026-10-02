// Approximate navigation over the precomputed SymbolIndex (spec §8.2): import resolution plus identifier matching.
import type { LineRange, Repo, SymbolKind } from '../types';

export interface SymbolHit {
  file: string;
  name: string;
  kind: SymbolKind;
  range: LineRange;
}

export interface RefHit {
  file: string;
  line: number;
  col: number;
  name: string;
}

const IDENT = /[A-Za-z0-9_$]/;

const KIND_LABELS: Partial<Record<SymbolKind, string>> = {
  function: 'fn',
  variable: 'var',
  typedef: 'type',
  macro: '#def',
  namespace: 'ns',
  template: 'tmpl',
};
/** Short kind label in the symbol outline (`fn`, `var`, `struct`, `enum`, `type`, `#def`, `ns`, `tmpl`; others spell the kind). */
export const symbolKindLabel = (kind: SymbolKind): string => KIND_LABELS[kind] ?? kind;

/** The identifier touching `offset` in `text`, or null. */
export function identifierAt(text: string, offset: number): { name: string; from: number; to: number } | null {
  let from = offset;
  let to = offset;
  while (from > 0 && IDENT.test(text[from - 1])) from--;
  while (to < text.length && IDENT.test(text[to])) to++;
  if (from === to || /[0-9]/.test(text[from])) return null;
  return { name: text.slice(from, to), from, to };
}

/**
 * Where `name`, used in `file`, is defined. Order of preference:
 * a symbol declared in the same file, then the file it is imported from, then any top-level def in the repo.
 */
export function findDefinition(repo: Repo, file: string, name: string): SymbolHit[] {
  const fs = repo.symbolIndex.files[file];
  const local = fs?.symbols.filter((s) => s.name === name) ?? [];
  if (local.length) return local.map((s) => ({ file, name, kind: s.kind, range: s.range }));

  const imp = fs?.imports.find((i) => i.names.includes(name) && i.resolvedFile);
  if (imp?.resolvedFile) {
    const target = repo.symbolIndex.files[imp.resolvedFile]?.symbols.filter((s) => s.name === name && !s.parent) ?? [];
    if (target.length) return target.map((s) => ({ file: imp.resolvedFile!, name, kind: s.kind, range: s.range }));
  }

  return (repo.symbolIndex.defs[name] ?? []).map((d) => {
    const s = repo.symbolIndex.files[d.file]?.symbols.find((x) => x.name === name && !x.parent);
    return { file: d.file, name, kind: s?.kind ?? 'variable', range: d.range };
  });
}

/** Every indexed use of `name` across the repo (declarations excluded), in file then position order. */
export function findReferences(repo: Repo, name: string): RefHit[] {
  const out: RefHit[] = [];
  for (const file of Object.keys(repo.symbolIndex.files).sort()) {
    for (const r of repo.symbolIndex.files[file].refs) if (r.name === name) out.push({ file, ...r });
  }
  return out.sort((a, b) => (a.file === b.file ? a.line - b.line || a.col - b.col : a.file < b.file ? -1 : 1));
}

/** Innermost symbols containing `line`, outermost first (for breadcrumbs). */
export function enclosingSymbols(repo: Repo, file: string, line: number): SymbolHit[] {
  const syms = repo.symbolIndex.files[file]?.symbols ?? [];
  return syms
    .filter((s) => s.kind !== 'variable' && s.range[0] <= line && line <= s.range[1])
    .sort((a, b) => b.range[1] - b.range[0] - (a.range[1] - a.range[0]))
    .map((s) => ({ file, name: s.name, kind: s.kind, range: s.range }));
}
