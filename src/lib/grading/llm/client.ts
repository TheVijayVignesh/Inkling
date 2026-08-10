// Talks to the local grading proxy through Vite's /api path. The browser sends only ids and the answer; the proxy
// holds the keys, builds the prompts and returns a checked grade. If the proxy can't be reached the answer is kept as
// "pending grading" rather than lost.
import type { BossTask, GradeRequest, GradingTask, LlmGrading, QuotaReport, WrittenObjective } from './types';

export const BOSS_TASK: Record<WrittenObjective, BossTask> = { rootCause: 'boss-root-cause', fix: 'boss-fix-plan', regressionTest: 'boss-regression-test' };

/** Fewer words than this is graded 0 by the proxy without a call; the boss form asks for more instead. */
export const MIN_WORDS = 5;
export const MAX_ANSWER_CHARS = 4000;
export const wordCount = (s: string) => (s.trim().match(/\S+/g) ?? []).length;

export const PROXY_HINT = 'Start it with pnpm dev (or pnpm proxy in another terminal).';

export const pendingGrade = (task: GradingTask, reason: string): LlmGrading => ({
  status: 'pending',
  task,
  promptVersion: '',
  score: 0,
  items: [],
  errors: [],
  notes: '',
  flags: [],
  reason,
});

/** Bad requests (our bug, not an outage) throw; everything else that isn't a grade becomes pending. */
export async function requestGrade(req: GradeRequest, task: GradingTask, fetchImpl: typeof fetch = fetch): Promise<LlmGrading> {
  let res: Response;
  try {
    res = await fetchImpl('/api/grade', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req) });
  } catch {
    return pendingGrade(task, `The grading proxy isn't reachable. ${PROXY_HINT}`);
  }
  if (res.ok) return (await res.json()) as LlmGrading;
  if (res.status === 400 || res.status === 413 || res.status === 415) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `grading request refused (${res.status})`);
  }
  return pendingGrade(task, res.status === 500 ? 'The grading proxy hit an error; it will be retried.' : `The grading proxy isn't reachable. ${PROXY_HINT}`);
}

/** Usage per provider, or null when the proxy isn't running. */
export async function fetchQuota(fetchImpl: typeof fetch = fetch): Promise<QuotaReport | null> {
  try {
    const res = await fetchImpl('/api/quota');
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null;
    return (await res.json()) as QuotaReport;
  } catch {
    return null;
  }
}

/** What a stored attempt's score should be: a grade only counts once it is final. */
export const countedScore = (g: LlmGrading) => (g.status === 'final' ? g.score : 0);
