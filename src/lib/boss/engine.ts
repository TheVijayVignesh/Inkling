// Boss fights: objectives, damage, stamina, provisional rank and the debrief, derived from a stored run.
// Pure and deterministic. Written objectives (root cause, fix plan, regression test) are graded in M7.
import type { Issue, LineRange, Repo, TraceStep } from '../types';
import { gradeOrderedTrace, type Grade } from '../grading/graders';
import { RULES } from '../progress/rules';

export type ObjectiveId = 'files' | 'dataFlow' | 'rootCause' | 'fix' | 'regressionTest';
export interface Objective {
  id: ObjectiveId;
  title: string;
  hp: number;
  /** Deterministic now, or written (graded in M7). */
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
/** HP that can be dealt before M7 (deterministic objectives only). */
export const AVAILABLE_HP = OBJECTIVES.filter((o) => o.kind !== 'written').reduce((t, o) => t + o.hp, 0);

export interface PinAnswer {
  file: string;
  range: LineRange;
}
export type Submission =
  | { objective: 'files'; answer: PinAnswer[]; score: number; feedback: string; staminaCost: number; ts: number }
  | { objective: 'dataFlow'; answer: TraceStep[]; score: number; feedback: string; staminaCost: number; ts: number };

export type Telemetry =
  | { kind: 'open'; file: string; ts: number }
  | { kind: 'search'; query: string; ts: number }
  | { kind: 'definition' | 'references'; name: string; ts: number };

export type EndReason = 'cleared' | 'ended' | 'stamina';

export interface BossRun {
  id?: number;
  issueId: string;
  startedAt: number;
  endedAt: number | null;
  endReason: EndReason | null;
  hintsUsed: number;
  submissions: Submission[];
  telemetry: Telemetry[];
}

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

/** Stamina a graded submission costs: a wrong location, or a trace below the threshold. */
export const staminaCost = (objective: 'files' | 'dataFlow', score: number) =>
  objective === 'files' ? (score === 0 ? 1 : 0) : score < RULES.boss.traceStaminaBelow ? 1 : 0;

export interface RunState {
  /** Best score so far per deterministic objective (0..1). */
  best: Record<'files' | 'dataFlow', number>;
  damage: Record<ObjectiveId, number>;
  dealt: number;
  hp: number;
  stamina: number;
  staminaLost: number;
  cleared: boolean;
  over: boolean;
}

export function runState(run: BossRun): RunState {
  const best = { files: 0, dataFlow: 0 };
  let lost = 0;
  for (const s of run.submissions) {
    best[s.objective] = Math.max(best[s.objective], s.score);
    lost += s.staminaCost;
  }
  const damage = {
    files: Math.round(best.files * D.files),
    dataFlow: Math.round(best.dataFlow * D.dataFlow),
    rootCause: 0,
    fix: 0,
    regressionTest: 0,
  };
  const dealt = damage.files + damage.dataFlow;
  const stamina = Math.max(0, RULES.boss.stamina - lost);
  const cleared = best.files === 1 && best.dataFlow === 1;
  return { best, damage, dealt, hp: RULES.boss.hp - dealt, stamina, staminaLost: lost, cleared, over: run.endedAt !== null || stamina === 0 || cleared };
}

/** Records a graded submission; ends the run when both objectives are cleared or stamina runs out. */
export function submit(run: BossRun, s: Omit<Submission, 'staminaCost'>, now: number): BossRun {
  const sub = { ...s, staminaCost: staminaCost(s.objective, s.score) } as Submission;
  const next = { ...run, submissions: [...run.submissions, sub] };
  const st = runState(next);
  if (st.stamina === 0) return { ...next, endedAt: now, endReason: 'stamina' };
  if (st.cleared) return { ...next, endedAt: now, endReason: 'cleared' };
  return next;
}

export const endRun = (run: BossRun, now: number): BossRun => (run.endedAt ? run : { ...run, endedAt: now, endReason: 'ended' });

/** Files the intended investigation needs: the gold location plus every file on the gold trace. */
export const neededFiles = (issue: Issue) => [...new Set([...issue.goldTrace.map((s) => s.file), ...issue.goldFiles])];
export const openedFiles = (run: BossRun) => [...new Set(run.telemetry.flatMap((t) => (t.kind === 'open' ? [t.file] : [])))];

export interface RankBreakdown {
  /** Damage dealt, scaled to 100 over the HP available before M7. */
  damage: number;
  hintPenalty: number;
  staminaPenalty: number;
  efficiency: number;
  needed: number;
  opened: number;
  score: number;
  rank: string;
  provisional: true;
}

/** Provisional rank (M6): only the deterministic objectives count, scaled to 100. Null when stamina ran out. */
export function rankRun(run: BossRun, issue: Issue): RankBreakdown | null {
  const st = runState(run);
  if (st.stamina === 0) return null;
  const B = RULES.boss;
  const needed = neededFiles(issue).length;
  const opened = openedFiles(run).length;
  const damage = Math.round((st.dealt / AVAILABLE_HP) * 100);
  const hintPenalty = run.hintsUsed * B.rankHintPenalty;
  const staminaPenalty = st.staminaLost * B.rankStaminaPenalty;
  const efficiency = opened ? Math.round(B.efficiencyMax * Math.min(1, needed / opened)) : 0;
  const score = Math.max(0, Math.min(100, damage - hintPenalty - staminaPenalty + efficiency));
  const rank = B.ranks.find(([, min]) => score >= min)?.[0] ?? 'C';
  return { damage, hintPenalty, staminaPenalty, efficiency, needed, opened, score, rank, provisional: true };
}

const RANK_ORDER = ['S', 'A', 'B', 'C'];
/** Best provisional rank over finished runs, or null. */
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
  };
}
