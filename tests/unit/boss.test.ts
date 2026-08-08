import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  AVAILABLE_HP,
  bestRank,
  debrief,
  endRun,
  newRun,
  rankRun,
  runState,
  scoreLocation,
  scoreTrace,
  submit,
  type BossRun,
} from '../../src/lib/boss/engine';
import type { ContentPack, Repo } from '../../src/lib/types';

const pack = JSON.parse(readFileSync('public/content/js/pack.json', 'utf8')) as ContentPack;
const issue = pack.issues[0];
const repo = JSON.parse(readFileSync(`public/content/js/repos/${issue.repoId}.json`, 'utf8')) as Repo;
const T = 1_000_000;
const gold = issue.goldTrace;
const open = (file: string, ts: number) => ({ kind: 'open' as const, file, ts });

const locate = (run: BossRun, file: string, range: [number, number], ts: number) => {
  const g = scoreLocation([{ file, range }], issue, repo);
  return submit(run, { objective: 'files', answer: [{ file, range }], score: g.score, feedback: g.feedback, ts }, ts);
};
const trace = (run: BossRun, steps = gold, ts: number) => {
  const g = scoreTrace(steps, issue);
  return submit(run, { objective: 'dataFlow', answer: steps, score: g.score, feedback: g.feedback, ts }, ts);
};

describe('scoring', () => {
  it('location: gold range 1, same function or file 0.5, elsewhere 0, best pin counts, never says where', () => {
    expect(scoreLocation([{ file: 'src/policy.js', range: [8, 8] }], issue, repo)).toMatchObject({ score: 1, feedback: "That's where it goes wrong." });
    expect(scoreLocation([{ file: 'src/policy.js', range: [2, 2] }], issue, repo).score).toBe(0.5);
    const miss = scoreLocation([{ file: 'src/fees.js', range: [5, 7] }], issue, repo);
    expect(miss).toMatchObject({ score: 0, feedback: 'The bug is not there.' });
    expect(scoreLocation([{ file: 'src/fees.js', range: [5, 7] }, { file: 'src/policy.js', range: [7, 9] }], issue, repo).score).toBe(1);
    expect(scoreLocation([], issue, repo).score).toBe(0);
  });
  it('trace: graded like ordered_trace against the gold path', () => {
    expect(scoreTrace(gold, issue).score).toBe(1);
    expect(scoreTrace(gold.slice(0, 4), issue).score).toBeCloseTo(0.57, 2);
  });
});

describe('fight', () => {
  it('damage from the best score per objective; a wrong location costs stamina, a near one does not', () => {
    let r = newRun(issue.id, T);
    r = locate(r, 'src/fees.js', [5, 7], T + 1);
    r = locate(r, 'src/policy.js', [2, 2], T + 2);
    let st = runState(r);
    expect([st.stamina, st.damage.files, st.hp, st.over]).toEqual([2, 8, 92, false]); // 0.5 × 15 rounds to 8
    r = locate(r, 'src/policy.js', [8, 8], T + 3);
    st = runState(r);
    expect([st.damage.files, st.hp]).toEqual([15, 85]);
  });
  it('a trace under 50% costs stamina; clearing both objectives ends the fight; written objectives deal nothing yet', () => {
    let r = newRun(issue.id, T);
    r = trace(r, gold.slice(0, 2), T + 1);
    expect(runState(r).stamina).toBe(2);
    r = trace(r, gold, T + 2);
    r = locate(r, 'src/policy.js', [8, 8], T + 3);
    expect(r).toMatchObject({ endReason: 'cleared', endedAt: T + 3 });
    const st = runState(r);
    expect([st.dealt, st.hp, AVAILABLE_HP]).toEqual([35, 65, 35]);
    expect(st.damage).toMatchObject({ rootCause: 0, fix: 0, regressionTest: 0 });
  });
  it('running out of stamina ends the fight with no rank', () => {
    let r = newRun(issue.id, T);
    for (let i = 0; i < 3; i++) r = locate(r, 'src/money.js', [1, 1], T + i);
    expect(r.endReason).toBe('stamina');
    expect(runState(r).stamina).toBe(0);
    expect(rankRun(r, issue)).toBeNull();
  });
  it('ending early keeps the damage dealt; ending twice keeps the first end', () => {
    let r = locate(newRun(issue.id, T), 'src/policy.js', [8, 8], T + 1);
    r = endRun(r, T + 5);
    expect(endRun(r, T + 9)).toMatchObject({ endedAt: T + 5, endReason: 'ended' });
  });
});

describe('rank (provisional)', () => {
  it('damage scaled to 100 over the HP available − 5 per hint − 5 per stamina lost + efficiency', () => {
    let r: BossRun = { ...newRun(issue.id, T), hintsUsed: 2 };
    const needed = ['src/index.js', 'src/loans.js', 'src/policy.js', 'src/dates.js', 'src/fees.js'];
    r.telemetry = [...needed, 'src/members.js', 'src/notices.js', 'src/money.js'].map((f, i) => open(f, T + i * 1000));
    r = trace(r, gold, T + 10_000);
    r = locate(r, 'src/money.js', [1, 1], T + 11_000); // −1 stamina
    r = locate(r, 'src/policy.js', [8, 8], T + 12_000);
    expect(rankRun(r, issue)).toEqual({
      damage: 100,
      hintPenalty: 10,
      staminaPenalty: 5,
      efficiency: 6, // 5 needed / 8 opened
      needed: 5,
      opened: 8,
      score: 91,
      rank: 'S',
      provisional: true,
    });
  });
  it('thresholds S 90, A 75, B 55, else C; best rank across finished runs', () => {
    const half = endRun(locate(newRun(issue.id, T), 'src/policy.js', [8, 8], T + 1), T + 2); // 15/35 → 43
    expect(rankRun(half, issue)).toMatchObject({ damage: 43, efficiency: 0, rank: 'C' });
    let full = trace(newRun(issue.id, T), gold, T + 1);
    full = locate(full, 'src/policy.js', [8, 8], T + 2);
    expect(rankRun(full, issue)!.rank).toBe('S');
    expect(bestRank([half, full, newRun(issue.id, T)], issue)).toBe('S');
    expect(bestRank([], issue)).toBeNull();
  });
});

describe('debrief', () => {
  it('your path with time per visit (capped), searches, gold path, missed and extra files, aligned trace', () => {
    let r = newRun(issue.id, T);
    r.telemetry = [
      open('src/index.js', T),
      open('src/fees.js', T + 30_000),
      { kind: 'search', query: 'due', ts: T + 40_000 },
      open('src/notices.js', T + 60_000),
      open('src/fees.js', T + 90_000),
    ];
    const mine = [gold[0], gold[1], gold[4], gold[5]];
    r = trace(r, mine, T + 100_000);
    r = endRun(r, T + 10 * 60_000);
    const d = debrief(r, issue);
    expect(d.path).toEqual([
      { file: 'src/index.js', ms: 30_000 },
      { file: 'src/fees.js', ms: 30_000 },
      { file: 'src/notices.js', ms: 30_000 },
      { file: 'src/fees.js', ms: 5 * 60_000 },
    ]);
    expect(d.timeByFile['src/fees.js']).toBe(330_000);
    expect(d.searches).toEqual(['due']);
    expect(d.goldPath.map((g) => [g.file, g.functions.join(','), g.faulty])).toEqual([
      ['src/index.js', 'main', false],
      ['src/loans.js', 'checkout', false],
      ['src/policy.js', 'loanDays', true],
      ['src/dates.js', 'addDays', false],
      ['src/loans.js', 'returnBook', false],
      ['src/fees.js', 'lateFee', false],
      ['src/dates.js', 'daysBetween', false],
    ]);
    expect(d.missed).toEqual(['src/loans.js', 'src/policy.js', 'src/dates.js']);
    expect(d.extra).toEqual(['src/notices.js']);
    expect(d.trace!.yours.every((s) => s.onPath)).toBe(true);
    expect(d.trace!.gold.map((s) => s.found)).toEqual([true, true, false, false, true, true, false]);
    expect(d.pins).toBeNull();
  });
});
