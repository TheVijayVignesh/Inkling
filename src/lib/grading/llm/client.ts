// Talks to either the browser-direct BYOK engine (when configured in Settings) or the local grading proxy through
// Vite's /api path. If neither is available or reachable, written answers are kept as "pending grading" rather than
// lost, and tutor questions return "unavailable" without charging anything.
import { NO_PROXY_REASON } from '../../hosting';
import { BadRequest } from '../../../../shared/llm/content';
import type { BossTask, ClarifyRequest, ClarifyResponse, GradeRequest, GradingTask, LlmGrading, QuotaReport, WrittenObjective } from './types';
import { byok } from './byok.svelte';
import { browserEngine } from './browserEngine';

export const BOSS_TASK: Record<WrittenObjective, BossTask> = { rootCause: 'boss-root-cause', fix: 'boss-fix-plan', regressionTest: 'boss-regression-test' };

/** Fewer words than this is graded 0 without a call; the boss form asks for more instead. */
export const MIN_WORDS = 5;
export const MAX_ANSWER_CHARS = 4000;
export const wordCount = (s: string) => (s.trim().match(/\S+/g) ?? []).length;

export const PROXY_HINT = 'Start it with pnpm dev (or add a browser API key in Settings → AI Tutor & Grading).';

/** How long the app waits for a grade. The proxy keeps working after the app gives up and caches the result, so the
 *  background retry (pending.svelte.ts) usually picks it up without another provider call. */
export const GRADE_TIMEOUT_MS = 30_000;
export const GRADE_TIMEOUT_REASON = "Saved. The grader is taking too long, so it will be graded in the background when it's back.";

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
export async function requestGrade(
  req: GradeRequest,
  task: GradingTask,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = GRADE_TIMEOUT_MS,
): Promise<LlmGrading> {
  const mode = byok.activeMode;
  if (mode === 'none') return pendingGrade(task, NO_PROXY_REASON);
  if (mode === 'byok') {
    try {
      return await browserEngine().grade(req, fetchImpl);
    } catch (e) {
      if (e instanceof BadRequest) throw e;
      return pendingGrade(task, `Could not reach your AI provider: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const timedOut = () => ctrl.signal.aborted;
  let res: Response;
  try {
    res = await fetchImpl('/api/grade', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req), signal: ctrl.signal });
  } catch {
    clearTimeout(timer);
    return pendingGrade(task, timedOut() ? GRADE_TIMEOUT_REASON : `The grading proxy isn't reachable. ${PROXY_HINT}`);
  }
  if (res.ok) {
    // A dev server without the proxy answers with its HTML fallback page (200): that is "unreachable", not a grade.
    // The body read stays under the same time limit.
    const grade = (res.headers.get('content-type') ?? '').includes('json') ? ((await res.json().catch(() => null)) as LlmGrading | null) : null;
    clearTimeout(timer);
    return grade ?? pendingGrade(task, timedOut() ? GRADE_TIMEOUT_REASON : `The grading proxy isn't reachable. ${PROXY_HINT}`);
  }
  clearTimeout(timer);
  if (res.status === 400 || res.status === 413 || res.status === 415) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `grading request refused (${res.status})`);
  }
  return pendingGrade(task, res.status === 500 ? 'The grading proxy hit an error; it will be retried.' : `The grading proxy isn't reachable. ${PROXY_HINT}`);
}

/** Usage per provider, or null when neither BYOK nor the local proxy is active. */
export async function fetchQuota(fetchImpl: typeof fetch = fetch): Promise<QuotaReport | null> {
  const mode = byok.activeMode;
  if (mode === 'none') return null;
  if (mode === 'byok') return browserEngine().quota();
  try {
    const res = await fetchImpl('/api/quota', { signal: AbortSignal.timeout(10_000) });
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null;
    return (await res.json()) as QuotaReport;
  } catch {
    return null;
  }
}

/** What a stored attempt's score should be: a grade only counts once it is final. */
export const countedScore = (g: LlmGrading) => (g.status === 'final' ? g.score : 0);

// ---- Clarifications ----

const post = (path: string, body: unknown, fetchImpl: typeof fetch, timeoutMs = 45_000) =>
  fetchImpl(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });

/** Asks the tutor. Never throws for outages: an unreachable provider is "unavailable" (and costs nothing). */
export async function requestClarify(req: ClarifyRequest, fetchImpl: typeof fetch = fetch): Promise<ClarifyResponse> {
  const mode = byok.activeMode;
  if (mode === 'none') return { status: 'unavailable', reason: 'Add an AI provider key in Settings → AI Tutor & Grading to use the AI tutor. Nothing was charged.' };
  if (mode === 'byok') {
    try {
      return await browserEngine().clarify(req, fetchImpl);
    } catch (e) {
      if (e instanceof BadRequest) return { status: 'refused', reason: e.message };
      return { status: 'unavailable', reason: "The AI tutor couldn't reach your provider right now, so nothing was charged." };
    }
  }
  try {
    const res = await post('/api/clarify', req, fetchImpl);
    if (res.ok) return (await res.json()) as ClarifyResponse;
    if (res.status === 400) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      return { status: 'refused', reason: body.error ?? 'That question could not be sent.' };
    }
  } catch {
    /* falls through */
  }
  return { status: 'unavailable', reason: `The AI tutor isn't reachable, so nothing was charged. ${PROXY_HINT}` };
}

export async function confirmClarify(id: string, fetchImpl: typeof fetch = fetch): Promise<ClarifyResponse> {
  const mode = byok.activeMode;
  if (mode === 'none') return { status: 'unavailable', reason: 'Add an AI provider key in Settings → AI Tutor & Grading to use the AI tutor. Nothing was charged.' };
  if (mode === 'byok') return browserEngine().confirmClarify(id);
  try {
    const res = await post('/api/clarify/confirm', { id }, fetchImpl);
    if (res.ok) return (await res.json()) as ClarifyResponse;
  } catch {
    /* falls through */
  }
  return { status: 'unavailable', reason: "Couldn't fetch the clarification, so nothing was charged. Ask again." };
}

export function declineClarify(id: string, fetchImpl: typeof fetch = fetch) {
  const mode = byok.activeMode;
  if (mode === 'none') return;
  if (mode === 'byok') {
    browserEngine().declineClarify(id);
    return;
  }
  void post('/api/clarify/decline', { id }, fetchImpl).catch(() => {});
}

const FRACTIONS: Record<number, string> = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
/** 0.25 → "¼ hint", 1.5 → "1½ hints". */
export function unitsText(u: number): string {
  const whole = Math.floor(u + 1e-9);
  const frac = Math.round((u - whole) * 4) / 4;
  const text = `${whole || !FRACTIONS[frac] ? whole : ''}${FRACTIONS[frac] ?? ''}`;
  return `${text} hint${u > 1 ? 's' : ''}`;
}
