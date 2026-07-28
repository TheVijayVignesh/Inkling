// Quick-open (spec §8.3): fuzzy subsequence match over file paths and top-level symbols.
import type { Repo, SymbolKind } from '../types';

export type QuickItem =
  | { type: 'file'; label: string; file: string }
  | { type: 'symbol'; label: string; file: string; line: number; kind: SymbolKind };

export function quickItems(repo: Repo): QuickItem[] {
  const files: QuickItem[] = Object.keys(repo.files)
    .sort()
    .map((f) => ({ type: 'file', label: f, file: f }));
  const symbols: QuickItem[] = [];
  for (const [file, fs] of Object.entries(repo.symbolIndex.files))
    for (const s of fs.symbols) if (!s.parent) symbols.push({ type: 'symbol', label: s.name, file, line: s.range[0], kind: s.kind });
  symbols.sort((a, b) => a.label.localeCompare(b.label));
  return [...files, ...symbols];
}

/** Score a subsequence match; null if `query` is not a subsequence of `text`. Higher is better. */
export function fuzzyScore(query: string, text: string): number | null {
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  if (!q) return 0;
  let score = 0;
  let ti = 0;
  let prev = -2;
  for (const ch of q) {
    const at = t.indexOf(ch, ti);
    if (at === -1) return null;
    score += at === prev + 1 ? 5 : 1; // consecutive run
    if (at === 0 || '/._-'.includes(t[at - 1])) score += 3; // word start
    prev = at;
    ti = at + 1;
  }
  // Prefer matches in the basename and shorter labels.
  const base = t.slice(t.lastIndexOf('/') + 1);
  if (base.includes(q)) score += 10;
  return score - text.length * 0.01;
}

export function filterQuick(items: QuickItem[], query: string, limit = 50): QuickItem[] {
  if (!query.trim()) return items.filter((i) => i.type === 'file').slice(0, limit);
  return items
    .map((item) => ({ item, s: fuzzyScore(query.trim(), item.label) }))
    .filter((x): x is { item: QuickItem; s: number } => x.s !== null)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.item);
}
