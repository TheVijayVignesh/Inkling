// The boss fixture's ground truth is checked by running the code, like every other answer key.
import { describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import type { ContentPack, Repo } from '../../src/lib/types';

const pack = JSON.parse(readFileSync('tests/fixtures/content/js/pack.json', 'utf8')) as ContentPack;
const issue = pack.issues.find((i) => i.id === 'boss-phantom-fine')!;
const repo = JSON.parse(readFileSync(`tests/fixtures/content/js/repos/${issue.repoId}.json`, 'utf8')) as Repo;

/** Writes the repo to a temp dir (optionally transformed) and returns console output of main() and the call log. */
async function run(transform: (file: string, text: string) => string = (_f, t) => t) {
  const dir = mkdtempSync(join(tmpdir(), 'boss-'));
  for (const [file, text] of Object.entries(repo.files)) {
    mkdirSync(join(dir, file, '..'), { recursive: true });
    writeFileSync(join(dir, file), transform(file, text));
  }
  const out: string[] = [];
  const log = console.log;
  (globalThis as { __calls?: string[] }).__calls = [];
  console.log = (...a: unknown[]) => void out.push(a.join(' '));
  try {
    const mod = await import(pathToFileURL(join(dir, 'src/index.js')).href);
    mod.main();
  } finally {
    console.log = log;
  }
  return { out: out.join('\n'), calls: (globalThis as { __calls?: string[] }).__calls! };
}

/** Inserts a call-log statement at the start of every named function and method. */
function instrument(file: string, text: string) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const inserts: { pos: number; name: string }[] = [];
  const visit = (n: ts.Node) => {
    if ((ts.isFunctionDeclaration(n) || ts.isMethodDeclaration(n)) && n.name && n.body)
      inserts.push({ pos: n.body.getStart(sf) + 1, name: n.name.getText(sf) });
    ts.forEachChild(n, visit);
  };
  visit(sf);
  let s = text;
  for (const { pos, name } of inserts.sort((a, b) => b.pos - a.pos))
    s = `${s.slice(0, pos)} globalThis.__calls.push(${JSON.stringify(`${file}:${name}`)});${s.slice(pos)}`;
  return s;
}

const applyDiff = (file: string, text: string) => {
  if (!issue.referenceDiff.includes(`+++ b/${file}`)) return text;
  const minus = issue.referenceDiff.split('\n').filter((l) => l.startsWith('-') && !l.startsWith('---')).map((l) => l.slice(1));
  const plus = issue.referenceDiff.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).map((l) => l.slice(1));
  let s = text;
  minus.forEach((m, i) => {
    expect(s).toContain(m);
    s = s.replace(m, plus[i]);
  });
  return s;
};

describe('boss fixture: The Phantom Fine', () => {
  it('reproduces the reported bug', async () => {
    const { out } = await run();
    expect(out).toContain('Dr. Okafor returned "Refactoring": late fee $1.00');
    expect(out).toContain('Loan 1 is 2 day(s) overdue');
  });

  it('the reference fix removes the staff fee and keeps the student fee', async () => {
    const { out } = await run(applyDiff);
    expect(out).toContain('Dr. Okafor returned "Refactoring": no fee');
    expect(out).toContain('Lina Park returned "Eloquent JavaScript": late fee $1.00');
    expect(out).not.toContain('Loan 1 is');
  });

  it('gold ranges, files and functions point at the faulty code', () => {
    for (const g of issue.goldRanges) {
      const lines = repo.files[g.file].split('\n').slice(g.range[0] - 1, g.range[1]).join('\n');
      expect(lines).toContain('member.role');
    }
    for (const f of issue.goldFunctions) expect(repo.symbolIndex.files[f.file].symbols.some((s) => s.name === f.name)).toBe(true);
    expect(issue.goldFiles).toEqual([...new Set(issue.goldRanges.map((g) => g.file))]);
    // The issue text never names the file or function.
    expect(issue.text).not.toMatch(/policy|loanDays|role/);
  });

  it('the gold trace is the real call order (a subsequence of what actually runs)', async () => {
    const { calls } = await run(instrument);
    const gold = issue.goldTrace.map((s) => `${s.file}:${s.name}`);
    let i = 0;
    for (const c of calls) if (c === gold[i]) i++;
    expect(i, `calls: ${calls.join(' > ')}`).toBe(gold.length);
    for (const s of issue.goldTrace) expect(repo.symbolIndex.files[s.file].symbols.some((x) => x.name === s.name)).toBe(true);
  });
});
