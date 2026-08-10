// Code excerpts for grader context: exactly the lines a task needs, numbered, merged per file. Plus the delimited data
// blocks every task's user message is made of.
import { randomBytes } from 'node:crypto';
import type { CodeSpan, LineRange, Repo, Rubric } from '../src/lib/types.ts';

export interface Excerpt {
  file: string;
  ranges: LineRange[];
}

const lines = (repo: Repo, file: string) => {
  const text = repo.files[file];
  if (text === undefined) throw new Error(`no file ${file} in repo ${repo.id}`);
  return text.replace(/\n$/, '').split('\n');
};

/** The lines a span covers: a named symbol's range, an explicit range, or the whole file. */
export function spanRange(repo: Repo, s: CodeSpan): LineRange {
  const n = lines(repo, s.file).length;
  if (s.range) return [Math.max(1, s.range[0]), Math.min(n, s.range[1])];
  if (s.name) {
    const sym = repo.symbolIndex.files[s.file]?.symbols.find((x) => x.name === s.name);
    if (!sym) throw new Error(`no symbol ${s.name} in ${s.file}`);
    return sym.range;
  }
  return [1, n];
}

/** Top-level constants of the same file that a range refers to (e.g. BULK_THRESHOLD inside applyDiscount). */
export function referencedConstants(repo: Repo, file: string, range: LineRange): CodeSpan[] {
  const fs = repo.symbolIndex.files[file];
  if (!fs) return [];
  const used = new Set(fs.refs.filter((r) => r.line >= range[0] && r.line <= range[1]).map((r) => r.name));
  return fs.symbols
    .filter((s) => s.kind === 'variable' && !s.parent && used.has(s.name) && (s.range[1] < range[0] || s.range[0] > range[1]))
    .map((s) => ({ file, range: s.range }));
}

/** Imported functions a file calls, with the constants they use: what "explain this file" needs beyond the file. */
export function importedDefinitions(repo: Repo, file: string): CodeSpan[] {
  const fs = repo.symbolIndex.files[file];
  if (!fs) return [];
  const out: CodeSpan[] = [];
  for (const imp of fs.imports) {
    if (!imp.resolvedFile) continue;
    for (const name of imp.names) {
      const sym = repo.symbolIndex.files[imp.resolvedFile]?.symbols.find((s) => s.name === name && !s.parent);
      if (!sym) continue;
      out.push({ file: imp.resolvedFile, range: sym.range }, ...referencedConstants(repo, imp.resolvedFile, sym.range));
    }
  }
  return out;
}

/** Spans → excerpts: ranges grown by `pad` lines, merged when they overlap or touch, files in first-seen order. */
export function excerpts(repo: Repo, spans: CodeSpan[], pad = 0): Excerpt[] {
  const byFile = new Map<string, LineRange[]>();
  for (const s of spans) {
    const n = lines(repo, s.file).length;
    const [a, b] = spanRange(repo, s);
    byFile.set(s.file, [...(byFile.get(s.file) ?? []), [Math.max(1, a - pad), Math.min(n, b + pad)]]);
  }
  return [...byFile].map(([file, rs]) => {
    const sorted = [...rs].sort((x, y) => x[0] - y[0]);
    const merged: LineRange[] = [];
    for (const r of sorted) {
      const last = merged[merged.length - 1];
      if (last && r[0] <= last[1] + 1) last[1] = Math.max(last[1], r[1]);
      else merged.push([r[0], r[1]]);
    }
    return { file, ranges: merged };
  });
}

/** Numbered source, "  12 | code", with "…" between separate ranges of one file. */
export function renderExcerpt(repo: Repo, e: Excerpt): string {
  const ls = lines(repo, e.file);
  const w = String(ls.length).length;
  return e.ranges.map(([a, b]) => ls.slice(a - 1, b).map((t, i) => `${String(a + i).padStart(w)} | ${t}`).join('\n')).join('\n…\n');
}

export const renderCode = (code: string) => {
  const ls = code.replace(/\n$/, '').split('\n');
  const w = String(ls.length).length;
  return ls.map((t, i) => `${String(i + 1).padStart(w)} | ${t}`).join('\n');
};

export const rubricText = (rubric: Rubric) => rubric.map((r) => `- [${r.id}] ${r.point}`).join('\n');

/** A typed data block. The tag carries a random nonce, so text inside can't close it or open a fake one. */
export interface Block {
  tag:
    | 'question'
    | 'issue'
    | 'code'
    | 'reference_fix'
    | 'rubric'
    | 'learner_answer'
    | 'outline'
    | 'concept'
    | 'protected_answer'
    | 'earlier_clarifications'
    | 'learner_question'
    | 'draft';
  attrs?: Record<string, string>;
  text: string;
}

export function renderBlocks(blocks: Block[], nonce = randomBytes(6).toString('hex')): { text: string; nonce: string } {
  // A nonce that appears in the data could be used to fake a tag: pick another one (never alter the data).
  while (blocks.some((b) => b.text.includes(nonce) || Object.values(b.attrs ?? {}).some((v) => v.includes(nonce))))
    nonce = randomBytes(6).toString('hex');
  const text = blocks
    .map((b) => {
      const attrs = Object.entries(b.attrs ?? {})
        .map(([k, v]) => ` ${k}="${v.replace(/"/g, "'")}"`)
        .join('');
      return `<${b.tag}-${nonce}${attrs}>\n${b.text}\n</${b.tag}-${nonce}>`;
    })
    .join('\n\n');
  return { text, nonce };
}
