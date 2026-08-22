// Answers saved as "pending grading" (no provider could grade them) are graded in the background: when the app
// starts, when the window regains focus, every two minutes, and on "Grade pending now". Lesson and Study answers are
// updated in place; written boss answers of finished runs too. A fight in progress retries its own (fight.svelte.ts),
// so its run is never written from two places.
import { createProgressStore, onProgressChange, type ProgressStore } from '../../store/db';
import { trackOf } from '../../track.svelte';
import { isWritten, resolveWritten, type BossRun, type WrittenSubmission } from '../../boss/engine';
import { gradeOf } from '../attempt.svelte';
import { BOSS_TASK, requestGrade } from './client';

const EVERY_MS = 120_000;

class PendingGrades {
  /** Answers waiting for a grade (lessons, The Study, finished boss runs). */
  count = $state(0);
  running = $state(false);
  /** The last background pass graded at least one answer, or why it couldn't. */
  last = $state<string | null>(null);
  private store: ProgressStore | null = null;
  private started = false;

  start() {
    if (this.started || typeof window === 'undefined') return;
    this.started = true;
    onProgressChange(() => void this.recount());
    window.addEventListener('focus', () => void this.run());
    setInterval(() => void this.run(), EVERY_MS);
    void this.run();
  }

  private db() {
    return (this.store ??= createProgressStore());
  }

  async recount() {
    const db = this.db();
    const [attempts, runs] = await Promise.all([db.allAttempts(), db.allBossRuns()]);
    this.count =
      attempts.filter((a) => a.llm?.status === 'pending').length +
      runs.filter((r) => r.endedAt !== null).reduce((t, r) => t + r.submissions.filter((s) => isWritten(s) && s.grading.status === 'pending').length, 0);
  }

  /** One pass over everything pending. Stops at the first answer that is still pending (no provider available). */
  async run() {
    if (this.running) return;
    this.running = true;
    try {
      const db = this.db();
      let graded = 0;
      for (const a of await db.allAttempts()) {
        if (a.llm?.status !== 'pending' || typeof a.answer !== 'string') continue;
        const g = await requestGrade({ lang: trackOf(a.questionId), target: { kind: 'question', id: a.questionId }, answer: a.answer }, a.llm.task);
        if (g.status === 'pending') {
          this.last = g.reason ?? null;
          return;
        }
        const grade = gradeOf(g);
        await db.updateAttempt(a.id, { score: grade.score, feedback: grade.feedback, llm: g });
        graded++;
      }
      for (const run of await db.allBossRuns()) {
        if (run.endedAt === null) continue;
        let next: BossRun = run;
        for (const s of run.submissions.filter((x): x is WrittenSubmission => isWritten(x) && x.grading.status === 'pending')) {
          const g = await requestGrade({ lang: trackOf(run.issueId), target: { kind: 'boss', issueId: run.issueId, objective: s.objective }, answer: s.answer }, BOSS_TASK[s.objective]);
          if (g.status === 'pending') {
            this.last = g.reason ?? null;
            if (next !== run) await db.saveBossRun(next);
            return;
          }
          next = resolveWritten(next, s.objective, s.ts, g, gradeOf(g).feedback, Date.now());
          graded++;
        }
        if (next !== run) await db.saveBossRun(next);
      }
      this.last = graded ? `Graded ${graded} pending answer${graded === 1 ? '' : 's'}.` : null;
    } catch (e) {
      this.last = e instanceof Error ? e.message : String(e);
    } finally {
      this.running = false;
      await this.recount().catch(() => {});
    }
  }
}

export const pendingGrades = new PendingGrades();
