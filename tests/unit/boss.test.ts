import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  bestRank,
  debrief,
  endRun,
  newRun,
  rankRun,
  runState,
  scoreLocation,
  scoreTrace,
  submit,
  resolveWritten,
  type BossRun,
  type WrittenObjective,
} from '../../src/lib/boss/engine';
import type { GradeStatus, LlmGrading } from '../../src/lib/grading/llm/types';
import type { ContentPack, Repo } from '../../src/lib/types';

const pack = JSON.parse(readFileSync('tests/fixtures/content/js/pack.json', 'utf8')) as ContentPack;
const issue = pack.issues[0];
const repo = JSON.parse(readFileSync(`tests/fixtures/content/js/repos/${issue.repoId}.json`, 'utf8')) as Repo;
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
const grading = (score: number, status: GradeStatus = 'final'): LlmGrading => ({
  status,
  task: 'boss-root-cause',
  promptVersion: 'v',
  score,
  items: [],
  errors: [],
  notes: '',
  flags: status === 'held' ? ['model-unsure'] : [],
});
const write = (run: BossRun, objective: WrittenObjective, score: number, ts: number, status: GradeStatus = 'final') =>
  submit(run, { objective, answer: `answer ${ts}`, score: status === 'final' ? score : 0, feedback: '', ts, grading: grading(score, status) }, ts);
const allWritten = (run: BossRun, ts: number) => write(write(write(run, 'rootCause', 1, ts), 'fix', 1, ts + 1), 'regressionTest', 1, ts + 2);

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
  it('a trace under 50% costs stamina; clearing locate and trace no longer ends the fight (written objectives remain)', () => {
    let r = newRun(issue.id, T);
    r = trace(r, gold.slice(0, 2), T + 1);
    expect(runState(r).stamina).toBe(2);
    r = trace(r, gold, T + 2);
    r = locate(r, 'src/policy.js', [8, 8], T + 3);
    expect(r.endedAt).toBeNull();
    const st = runState(r);
    expect([st.dealt, st.hp, st.over]).toEqual([35, 65, false]);
    r = allWritten(r, T + 4);
    expect(r).toMatchObject({ endReason: 'cleared', endedAt: T + 6 });
    expect(runState(r)).toMatchObject({ hp: 0, dealt: 100, cleared: true });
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

describe('rank', () => {
  it('damage over 100 HP − 5 per hint − 5 per stamina lost + efficiency', () => {
    let r: BossRun = { ...newRun(issue.id, T), hintsUsed: 2 };
    const needed = ['src/index.js', 'src/loans.js', 'src/policy.js', 'src/dates.js', 'src/fees.js'];
    r.telemetry = [...needed, 'src/members.js', 'src/notices.js', 'src/money.js'].map((f, i) => open(f, T + i * 1000));
    r = trace(r, gold, T + 10_000);
    r = locate(r, 'src/money.js', [1, 1], T + 11_000); // −1 stamina
    r = locate(r, 'src/policy.js', [8, 8], T + 12_000);
    r = allWritten(r, T + 13_000);
    expect(rankRun(r, issue)).toEqual({
      damage: 100,
      countedHp: 100,
      excluded: [],
      waiting: false,
      hintPenalty: 10,
      clarifyPenalty: 0,
      staminaPenalty: 5,
      efficiency: 6, // 5 needed / 8 opened
      needed: 5,
      opened: 8,
      score: 91,
      rank: 'S',
    });
  });
  it('thresholds S 90, A 75, B 55, else C; best rank across finished runs; runs from before M7 are re-ranked over 100 HP', () => {
    let old = trace(newRun(issue.id, T), gold, T + 1);
    old = endRun(locate(old, 'src/policy.js', [8, 8], T + 2), T + 3); // a cleared M6 run: 35 of 100
    expect(rankRun(old, issue)).toMatchObject({ damage: 35, countedHp: 100, rank: 'C' });
    const half = endRun(locate(newRun(issue.id, T), 'src/policy.js', [8, 8], T + 1), T + 2);
    expect(rankRun(half, issue)).toMatchObject({ damage: 15, efficiency: 0, rank: 'C' });
    let full = trace(newRun(issue.id, T), gold, T + 1);
    full = allWritten(locate(full, 'src/policy.js', [8, 8], T + 2), T + 3);
    expect(rankRun(full, issue)!.rank).toBe('S');
    expect(bestRank([half, full, newRun(issue.id, T)], issue)).toBe('S');
    expect(bestRank([], issue)).toBeNull();
  });
});

describe('AI clarifications in a fight', () => {
  it('their hint units lower the rank like hints: 5 points per unit, rounded over the run', () => {
    let r = trace(newRun(issue.id, T), gold, T + 1);
    r = allWritten(locate(r, 'src/policy.js', [8, 8], T + 2), T + 3);
    const c = (units: number) => ({ ts: T, question: 'q', text: 't', level: 1 as const, units });
    expect(rankRun({ ...r, clarifications: [c(0), c(0.25), c(0.5)] }, issue)).toMatchObject({ clarifyPenalty: 4, score: 96 }); // 3.75 → 4
    expect(rankRun({ ...r, clarifications: [c(1), c(1.5)] }, issue)).toMatchObject({ clarifyPenalty: 13, score: 87, rank: 'A' });
  });
});

describe('written objectives (M7)', () => {
  const base = () => locate(trace(newRun(issue.id, T), gold, T + 1), 'src/policy.js', [8, 8], T + 2);

  it('damage is round(score × HP) from the best final grade; non-final grades deal nothing; never costs a life', () => {
    let r = write(base(), 'rootCause', 0.5, T + 3);
    r = write(r, 'rootCause', 0.83, T + 4);
    r = write(r, 'fix', 1, T + 5, 'held');
    r = write(r, 'regressionTest', 1, T + 6, 'pending');
    const st = runState(r);
    expect(st.damage).toMatchObject({ rootCause: 25, fix: 0, regressionTest: 0 }); // 0.83 × 30 = 24.9 → 25
    expect(st.stamina).toBe(3);
    expect(st.tries).toEqual({ rootCause: 2, fix: 1, regressionTest: 1 });
    expect(st.waiting).toEqual({ rootCause: false, fix: true, regressionTest: true });
  });

  it('three tries per objective; an unresolved grade refunds its try', () => {
    let r = write(base(), 'fix', 0.4, T + 3, 'unresolved');
    expect(runState(r).tries.fix).toBe(0);
    for (let i = 0; i < 3; i++) r = write(r, 'fix', 0.4, T + 4 + i);
    expect(runState(r)).toMatchObject({ tries: { fix: 3 }, done: { fix: true } });
  });

  it('ends as "done" once every objective is cleared or out of tries with HP left; waits for held or pending grades', () => {
    let r = write(write(base(), 'rootCause', 1, T + 3), 'fix', 1, T + 4);
    for (let i = 0; i < 2; i++) r = write(r, 'regressionTest', 0.5, T + 5 + i);
    r = write(r, 'regressionTest', 0.5, T + 7, 'held');
    expect(r.endedAt).toBeNull(); // out of tries, but the last grade isn't settled
    const held = r.submissions[r.submissions.length - 1];
    r = resolveWritten(r, 'regressionTest', held.ts, { ...grading(0.5), accepted: true }, '', T + 8);
    expect(r).toMatchObject({ endReason: 'done', endedAt: T + 8 });
    expect(runState(r).hp).toBe(7); // regression test: round(0.5 × 15) = 8 of 15 dealt, 7 HP left
  });

  it('settling a grade after the fight ended still updates damage and rank', () => {
    let r = write(base(), 'rootCause', 1, T + 3, 'pending');
    r = endRun(r, T + 4);
    expect(rankRun(r, issue)).toMatchObject({ excluded: ['rootCause'], countedHp: 70, waiting: true, damage: 50 }); // 35 of 70
    r = resolveWritten(r, 'rootCause', T + 3, grading(1), '', T + 9);
    expect(r).toMatchObject({ endedAt: T + 4, endReason: 'ended' });
    expect(rankRun(r, issue)).toMatchObject({ excluded: [], countedHp: 100, waiting: false, damage: 65 });
  });

  it('an unresolved objective is left out of the rank instead of counting as zero', () => {
    let r = write(base(), 'rootCause', 1, T + 3);
    r = write(r, 'fix', 0.9, T + 4, 'unresolved');
    r = endRun(r, T + 5);
    expect(rankRun(r, issue)).toMatchObject({ excluded: ['fix'], countedHp: 80, damage: 81 }); // 65 of 80
    r = write({ ...r, endedAt: null, endReason: null }, 'fix', 0.5, T + 6);
    expect(rankRun(endRun(r, T + 7), issue)).toMatchObject({ excluded: [], countedHp: 100, damage: 75 });
  });

  it('the debrief shows the best final answer per objective, else the latest', () => {
    let r = write(base(), 'rootCause', 0.8, T + 3);
    r = write(r, 'rootCause', 0.4, T + 4);
    r = write(r, 'fix', 1, T + 5, 'pending');
    const d = debrief(endRun(r, T + 6), issue);
    expect(d.written.rootCause).toMatchObject({ count: 2, shown: { ts: T + 3 } });
    expect(d.written.fix).toMatchObject({ count: 1, shown: { ts: T + 5 } });
    expect(d.written.regressionTest).toEqual({ count: 0, shown: null });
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
