// Boss fights: objectives, damage, stamina, rank and the debrief, derived from a stored run. Pure and deterministic.
// Written objectives (root cause, fix plan, regression test) are graded by rubric through the grading proxy (M7);
// only final grades deal damage, and unresolved or still-pending ones are left out of the rank.
import type { Issue, LineRange, Repo, Rubric, TraceStep } from '../types';
import type { Clarification, LlmGrading, WrittenObjective } from '../grading/llm/types';
import { gradeOrderedTrace, type Grade } from '../grading/graders';
import { RULES } from '../progress/rules';

export type { WrittenObjective };

export type ObjectiveId = 'files' | 'dataFlow' | 'rootCause' | 'fix' | 'regressionTest';
export interface Objective {
  id: ObjectiveId;
  title: string;
  hp: number;
  /** Deterministic, or written (rubric-graded). */
  kind: 'locate' | 'trace' | 'written';
}

const D = RULES.boss.damage;
export const OBJECTIVES: Objective[] = [
  { id: 'files', title: 'Locate the cause', hp: D.files, kind: 'locate' },
  { id: 'dataFlow', title: 'Trace the data flow', hp: D.dataFlow, kind: 'trace' },
  { id: 'rootCause', title: 'Explain the root cause', hp: D.rootCause, kind: 'written' },
  { id: 'fix', title: 'Plan the fix', hp: D.fix, kind: 'written' },
  { id: 'regressionTest', title: 'Describe a regression test', hp: D.regressionTest, kind: 'written' },
];
export const WRITTEN: WrittenObjective[] = ['rootCause', 'fix', 'regressionTest'];
export const objectiveHp = (id: ObjectiveId) => OBJECTIVES.find((o) => o.id === id)!.hp;

/** The rubric each written objective is graded against. */
export const writtenRubric = (issue: Issue, o: WrittenObjective): Rubric =>
  o === 'rootCause' ? issue.rootCauseRubric : o === 'fix' ? issue.fixRubric : issue.regressionRubric;

export interface PinAnswer {
  file: string;
  range: LineRange;
}
/** A written answer and its rubric grade. `score` counts only when the grade is final (see countedScore). */
export interface WrittenSubmission {
  objective: WrittenObjective;
  answer: string;
  score: number;
  feedback: string;
  staminaCost: number;
  ts: number;
  grading: LlmGrading;
}
export type Submission =
  | { objective: 'files'; answer: PinAnswer[]; score: number; feedback: string; staminaCost: number; ts: number }
  | { objective: 'dataFlow'; answer: TraceStep[]; score: number; feedback: string; staminaCost: number; ts: number }
  | WrittenSubmission;

export const isWritten = (s: Submission): s is WrittenSubmission => WRITTEN.includes(s.objective as WrittenObjective);

export type Telemetry =
  | { kind: 'open'; file: string; ts: number }
  | { kind: 'search'; query: string; ts: number }
  | { kind: 'definition' | 'references'; name: string; ts: number };

/** cleared: 0 HP. done: every objective cleared or out of tries, HP left. ended: the player ended it. stamina: out of lives. */
export type EndReason = 'cleared' | 'done' | 'ended' | 'stamina';

export interface BossRun {
  id?: number;
  issueId: string;
  startedAt: number;
  endedAt: number | null;
  endReason: EndReason | null;
  hintsUsed: number;
  submissions: Submission[];
  telemetry: Telemetry[];
  /** AI clarifications delivered during the fight; their hint units lower the rank like hints (M7 follow-up). */
  clarifications?: Clarification[];
}

/** Hint units of paid clarifications in a run. */
export const clarifyUnits = (run: BossRun) => (run.clarifications ?? []).reduce((t, c) => t + c.units, 0);

export const newRun = (issueId: string, now: number): BossRun => ({
  issueId,
  startedAt: now,
  endedAt: null,
  endReason: null,
  hintsUsed: 0,
  submissions: [],
  telemetry: [],
});

const overlaps = (a: LineRange, b: LineRange) => a[0] <= b[1] && b[0] <= a[1];

/** Location: a pin overlapping a gold range 1; inside a gold function or gold file 0.5; elsewhere 0. Best pin counts. */
export function scoreLocation(pins: PinAnswer[], issue: Issue, repo: Repo): Grade {
  const one = (p: PinAnswer) => {
    if (issue.goldRanges.some((g) => g.file === p.file && overlaps(g.range, p.range))) return 1;
    const inFn = issue.goldFunctions.some((g) => {
      const s = repo.symbolIndex.files[g.file]?.symbols.find((x) => x.name === g.name);
      return g.file === p.file && s && overlaps(s.range, p.range);
    });
    return inFn || issue.goldFiles.includes(p.file) ? 0.5 : 0;
  };
  const score = Math.max(0, ...pins.map(one));
  // Never says where: only whether it is the place, near it, or not.
  const feedback = score === 1 ? "That's where it goes wrong." : score > 0 ? 'Right area, but not the lines that cause it.' : 'The bug is not there.';
  return { score, correct: score === 1, feedback };
}

export const scoreTrace = (steps: TraceStep[], issue: Issue): Grade => gradeOrderedTrace({ steps: issue.goldTrace }, steps);

/** Stamina a graded submission costs: a wrong location, or a trace below the threshold. Written answers never do. */
export const staminaCost = (objective: ObjectiveId, score: number) =>
  objective === 'files' ? (score === 0 ? 1 : 0) : objective === 'dataFlow' ? (score < RULES.boss.traceStaminaBelow ? 1 : 0) : 0;

export interface RunState {
  /** Best counted score so far per objective (0..1). Written: final grades only. */
  best: Record<ObjectiveId, number>;
  damage: Record<ObjectiveId, number>;
  dealt: number;
  hp: number;
  stamina: number;
  staminaLost: number;
  /** Written: graded submissions that used a try (unresolved ones are refunded). */
  tries: Record<WrittenObjective, number>;
  /** Written: a grade is pending or held (low confidence), so the objective isn't settled yet. */
  waiting: Record<WrittenObjective, boolean>;
  /** Written objectives left out of the rank: no final grade, but an unresolved, pending or held one. */
  excluded: WrittenObjective[];
  /** The objective is finished: fully cleared, or (written) out of tries with nothing waiting. */
  done: Record<ObjectiveId, boolean>;
  /** 0 HP: every objective fully cleared. */
  cleared: boolean;
  over: boolean;
}

export function runState(run: BossRun): RunState {
  const best: Record<ObjectiveId, number> = { files: 0, dataFlow: 0, rootCause: 0, fix: 0, regressionTest: 0 };
  const tries = { rootCause: 0, fix: 0, regressionTest: 0 };
  const waiting = { rootCause: false, fix: false, regressionTest: false };
  const finals = { rootCause: false, fix: false, regressionTest: false };
  const uncounted = { rootCause: false, fix: false, regressionTest: false };
  let lost = 0;
  for (const s of run.submissions) {
    lost += s.staminaCost;
    if (isWritten(s)) {
      const st = s.grading.status;
      if (st !== 'unresolved') tries[s.objective]++;
      if (st === 'pending' || st === 'held') waiting[s.objective] = true;
      if (st === 'final') {
        finals[s.objective] = true;
        best[s.objective] = Math.max(best[s.objective], s.grading.score);
      } else uncounted[s.objective] = true;
    } else best[s.objective] = Math.max(best[s.objective], s.score);
  }
  const damage = Object.fromEntries(OBJECTIVES.map((o) => [o.id, Math.round(best[o.id] * o.hp)])) as Record<ObjectiveId, number>;
  const dealt = OBJECTIVES.reduce((t, o) => t + damage[o.id], 0);
  const stamina = Math.max(0, RULES.boss.stamina - lost);
  const done = Object.fromEntries(
    OBJECTIVES.map((o) => {
      if (o.kind !== 'written') return [o.id, best[o.id] === 1];
      const w = o.id as WrittenObjective;
      return [o.id, best[w] === 1 || (tries[w] >= RULES.boss.writtenTries && !waiting[w])];
    }),
  ) as Record<ObjectiveId, boolean>;
  const cleared = OBJECTIVES.every((o) => best[o.id] === 1);
  const allDone = OBJECTIVES.every((o) => done[o.id]);
  const excluded = WRITTEN.filter((w) => !finals[w] && uncounted[w]);
  return {
    best,
    damage,
    dealt,
    hp: RULES.boss.hp - dealt,
    stamina,
    staminaLost: lost,
    tries,
    waiting,
    excluded,
    done,
    cleared,
    over: run.endedAt !== null || stamina === 0 || allDone,
  };
}

/** Ends the run if it should now be over: out of lives, 0 HP, or every objective finished. */
function settle(run: BossRun, now: number): BossRun {
  if (run.endedAt !== null) return run;
  const st = runState(run);
  if (st.stamina === 0) return { ...run, endedAt: now, endReason: 'stamina' };
  if (st.cleared) return { ...run, endedAt: now, endReason: 'cleared' };
  if (st.over) return { ...run, endedAt: now, endReason: 'done' };
  return run;
}

/** Records a graded submission; ends the run at 0 lives, 0 HP, or once every objective is finished. */
/** A submission before its stamina cost is worked out (distributes over the union). */
export type NewSubmission = Submission extends infer S ? (S extends Submission ? Omit<S, 'staminaCost'> : never) : never;

export function submit(run: BossRun, s: NewSubmission, now: number): BossRun {
  const sub = { ...s, staminaCost: staminaCost(s.objective, s.score) } as Submission;
  return settle({ ...run, submissions: [...run.submissions, sub] }, now);
}

/** A written answer's grade changed (pending graded, held accepted or re-graded). Works on finished runs too. */
export function resolveWritten(run: BossRun, objective: WrittenObjective, ts: number, grading: LlmGrading, feedback: string, now: number): BossRun {
  let found = false;
  const submissions = run.submissions.map((s) => {
    if (!isWritten(s) || s.objective !== objective || s.ts !== ts) return s;
    found = true;
    return { ...s, grading, feedback, score: grading.status === 'final' ? grading.score : 0 };
  });
  return found ? settle({ ...run, submissions }, now) : run;
}

/** Written submissions whose grade isn't settled (pending), newest last. */
export const pendingWritten = (run: BossRun) => run.submissions.filter((s): s is WrittenSubmission => isWritten(s) && s.grading.status === 'pending');

export const endRun = (run: BossRun, now: number): BossRun => (run.endedAt ? run : { ...run, endedAt: now, endReason: 'ended' });

/** Files the intended investigation needs: the gold location plus every file on the gold trace. */
export const neededFiles = (issue: Issue) => [...new Set([...issue.goldTrace.map((s) => s.file), ...issue.goldFiles])];
export const openedFiles = (run: BossRun) => [...new Set(run.telemetry.flatMap((t) => (t.kind === 'open' ? [t.file] : [])))];

export interface RankBreakdown {
  /** Damage dealt, scaled to 100 over the HP of the objectives that count (all 100 unless some are excluded). */
  damage: number;
  /** HP the rank is computed over: 100 minus written objectives left out (unresolved or still being graded). */
  countedHp: number;
  excluded: WrittenObjective[];
  /** A written grade is still pending or held, so the rank can still change. */
  waiting: boolean;
  hintPenalty: number;
  /** Paid clarifications: their hint units × the per-hint penalty, rounded. */
  clarifyPenalty: number;
  staminaPenalty: number;
  efficiency: number;
  needed: number;
  opened: number;
  score: number;
  rank: string;
}

/** Rank over 100 HP (less any excluded written objective). Null when stamina ran out. */
export function rankRun(run: BossRun, issue: Issue): RankBreakdown | null {
  const st = runState(run);
  if (st.stamina === 0) return null;
  const B = RULES.boss;
  const needed = neededFiles(issue).length;
  const opened = openedFiles(run).length;
  const countedHp = B.hp - st.excluded.reduce((t, w) => t + objectiveHp(w), 0);
  const damage = countedHp > 0 ? Math.round((st.dealt / countedHp) * 100) : 0;
  const hintPenalty = run.hintsUsed * B.rankHintPenalty;
  const clarifyPenalty = Math.round(clarifyUnits(run) * B.rankHintPenalty);
  const staminaPenalty = st.staminaLost * B.rankStaminaPenalty;
  const efficiency = opened ? Math.round(B.efficiencyMax * Math.min(1, needed / opened)) : 0;
  const score = Math.max(0, Math.min(100, damage - hintPenalty - clarifyPenalty - staminaPenalty + efficiency));
  const rank = B.ranks.find(([, min]) => score >= min)?.[0] ?? 'C';
  const waiting = WRITTEN.some((w) => st.waiting[w]);
  return { damage, countedHp, excluded: st.excluded, waiting, hintPenalty, clarifyPenalty, staminaPenalty, efficiency, needed, opened, score, rank };
}

const RANK_ORDER = ['S', 'A', 'B', 'C'];
/** Best rank over finished runs, or null. */
export function bestRank(runs: BossRun[], issue: Issue): string | null {
  const ranks = runs.filter((r) => r.endedAt !== null).map((r) => rankRun(r, issue)?.rank).filter((x): x is string => !!x);
  return ranks.sort((a, b) => RANK_ORDER.indexOf(a) - RANK_ORDER.indexOf(b))[0] ?? null;
}

// ---- debrief ----

export interface Visit {
  file: string;
  ms: number;
}
export interface Debrief {
  /** Files in the order you opened them, with time on each visit. */
  path: Visit[];
  /** Total time per file. */
  timeByFile: Record<string, number>;
  searches: string[];
  /** The intended route: gold trace files in order, with the faulty file marked. */
  goldPath: { file: string; functions: string[]; faulty: boolean }[];
  missed: string[];
  extra: string[];
  /** Your best trace, each step marked on the gold path or not; and the gold trace marked found or not. */
  trace: { yours: (TraceStep & { onPath: boolean })[]; gold: (TraceStep & { found: boolean })[] } | null;
  pins: PinAnswer[] | null;
  /** Per written objective: the submission that counts (best final grade, else the latest) and how many there were. */
  written: Record<WrittenObjective, { shown: WrittenSubmission | null; count: number }>;
}

const stepKey = (s: TraceStep) => `${s.file}:${s.name ?? ''}`;

/** Longest common subsequence of step keys: which of yours sit on the gold path in order. */
function alignTrace(gold: TraceStep[], yours: TraceStep[]) {
  const n = gold.length;
  const m = yours.length;
  const L = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) L[i][j] = stepKey(gold[i]) === stepKey(yours[j]) ? 1 + L[i + 1][j + 1] : Math.max(L[i + 1][j], L[i][j + 1]);
  const g = new Array<boolean>(n).fill(false);
  const y = new Array<boolean>(m).fill(false);
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (stepKey(gold[i]) === stepKey(yours[j])) {
      g[i] = y[j] = true;
      i++;
      j++;
    } else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  return { g, y };
}

export function debrief(run: BossRun, issue: Issue): Debrief {
  const end = run.endedAt ?? Math.max(run.startedAt, ...run.telemetry.map((t) => t.ts));
  const opens = run.telemetry.filter((t): t is Extract<Telemetry, { kind: 'open' }> => t.kind === 'open');
  const path: Visit[] = opens.map((o, i) => ({ file: o.file, ms: Math.min(RULES.boss.maxVisitMs, Math.max(0, (opens[i + 1]?.ts ?? end) - o.ts)) }));
  const timeByFile: Record<string, number> = {};
  for (const v of path) timeByFile[v.file] = (timeByFile[v.file] ?? 0) + v.ms;
  const searches = run.telemetry.flatMap((t) => (t.kind === 'search' ? [t.query] : []));

  const goldPath: Debrief['goldPath'] = [];
  for (const s of issue.goldTrace) {
    const last = goldPath[goldPath.length - 1];
    if (last && last.file === s.file) last.functions.push(s.name ?? '');
    else goldPath.push({ file: s.file, functions: s.name ? [s.name] : [], faulty: issue.goldFiles.includes(s.file) });
  }
  const opened = new Set(openedFiles(run));
  const needed = neededFiles(issue);

  const traces = run.submissions.filter((s): s is Extract<Submission, { objective: 'dataFlow' }> => s.objective === 'dataFlow');
  const bestTrace = traces.reduce<(typeof traces)[number] | null>((b, s) => (!b || s.score >= b.score ? s : b), null);
  let trace: Debrief['trace'] = null;
  if (bestTrace) {
    const { g, y } = alignTrace(issue.goldTrace, bestTrace.answer);
    trace = {
      yours: bestTrace.answer.map((s, i) => ({ ...s, onPath: y[i] })),
      gold: issue.goldTrace.map((s, i) => ({ ...s, found: g[i] })),
    };
  }
  const locs = run.submissions.filter((s): s is Extract<Submission, { objective: 'files' }> => s.objective === 'files');
  const bestLoc = locs.reduce<(typeof locs)[number] | null>((b, s) => (!b || s.score >= b.score ? s : b), null);

  return {
    path,
    timeByFile,
    searches,
    goldPath,
    missed: needed.filter((f) => !opened.has(f)),
    extra: [...opened].filter((f) => !needed.includes(f)),
    trace,
    pins: bestLoc?.answer ?? null,
    written: Object.fromEntries(
      WRITTEN.map((w) => {
        const subs = run.submissions.filter((s): s is WrittenSubmission => isWritten(s) && s.objective === w);
        const finals = subs.filter((s) => s.grading.status === 'final');
        const shown = finals.length ? finals.reduce((b, s) => (s.grading.score > b.grading.score ? s : b)) : (subs[subs.length - 1] ?? null);
        return [w, { shown, count: subs.length }];
      }),
    ) as Debrief['written'],
  };
}
