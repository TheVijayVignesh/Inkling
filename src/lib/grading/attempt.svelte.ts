// One learner's go at one question: tracks time and hints, grades (deterministically, or by rubric through the grading
// proxy for free text), records the Attempt. A rubric grade that isn't final yet can be accepted, re-graded or retried.
import type { AnswerFor, Language, Question } from '../types';
import type { ProgressStore, QuestionStatus } from '../store/db';
import { gradeAnswer, type Grade, type GradeContext } from './graders';
import { sound } from '../sound/sound.svelte';
import { trackOf } from '../track.svelte';
import { countedScore, requestGrade } from './llm/client';
import type { Clarification, LlmGrading } from './llm/types';

/** The verdict a rubric grade shows (only final grades are right or wrong). */
export function gradeOf(g: LlmGrading): Grade {
  const fb =
    g.status === 'final'
      ? g.trivial
        ? g.notes
        : g.score === 1
          ? 'Every point covered.'
          : g.items.some((i) => i.covered)
            ? 'Some points covered.'
            : 'None of the points covered yet.'
      : g.status === 'held'
        ? 'Low confidence: this grade is held until you accept it or re-grade it.'
        : g.status === 'unresolved'
          ? 'Unresolved: the graders could not agree, so it has no score and does not count against you.'
          : 'Pending grading: your answer is saved and will be graded when a provider is available.';
  return { score: countedScore(g), correct: g.status === 'final' && g.score === 1, feedback: fb };
}

/** What the learner sees when saving or grading fails: a plain sentence. The details go to the console. */
function failure(what: string, e: unknown): string {
  console.error(`${what}:`, e);
  return `Couldn't ${what}. Try again; if it keeps happening, reload the page.`;
}

export class QuestionAttempt<T extends Question['type'] = Question['type']> {
  hintsShown = $state(0);
  result = $state<Grade | null>(null);
  revealed = $state(false);
  submitting = $state(false);
  /** Set when grading or saving failed, so the UI can say so instead of silently doing nothing. */
  error = $state<string | null>(null);
  /** Solved (score 1) on any attempt, now or in an earlier session. */
  solved = $state(false);
  /** Total attempts, including earlier sessions. */
  count = $state(0);
  /** The shown result came from an earlier session (restored on load), with when it was answered. */
  restoredAt = $state<number | null>(null);
  /** The answer of the latest attempt (restored or just submitted), to put back into the form or show. */
  lastAnswer = $state<AnswerFor[T] | undefined>(undefined);
  /** Stored id of the latest attempt (its XP is looked up in the progress snapshot). */
  lastId = $state<number | null>(null);
  /** Free text: the latest attempt's rubric grade. */
  grading = $state.raw<LlmGrading | null>(null);
  /** Free text: a call to the grader is in flight. */
  busy = $state<'grading' | 'regrading' | null>(null);
  /** Free text: why a re-grade or "Grade now" couldn't run (the earlier grade is kept). */
  notice = $state<string | null>(null);
  /** Paid AI clarifications that count toward the next attempt, in hint units (like hints, they cap the score). */
  assist = $state(0);
  /** Clarifications delivered for this question (shown under "Ask a question"). */
  clarifications = $state.raw<Clarification[]>([]);
  private loadedClarifications = false;
  private startedAt = Date.now();

  /**
   * `review`: this attempt answers a due review for that concept (only the first submission is tagged).
   * Without `prior` the form starts blank, as in reviews.
   */
  constructor(
    readonly question: Question & { type: T },
    private store: ProgressStore,
    prior?: QuestionStatus,
    private review?: { conceptId: string },
    /** Answering that day's daily challenge (M9): every try that day is tagged; the engine pays the bonus once. */
    private daily?: { day: number },
  ) {
    if (prior) {
      this.lastId = prior.last.id;
      this.solved = prior.solved;
      this.count = prior.count;
      this.lastAnswer = prior.last.answer as AnswerFor[T];
      this.grading = prior.last.llm ?? null;
      this.result = prior.last.llm
        ? gradeOf(prior.last.llm)
        : { score: prior.last.score, correct: prior.last.score === 1, feedback: prior.last.feedback ?? '' };
      this.restoredAt = prior.last.ts;
      this.hintsShown = Math.min(prior.last.hintsUsed, question.hints.length);
      this.assist = prior.last.assist ?? 0;
    }
    this.sinceTs = review ? Date.now() : (prior?.last.ts ?? -Infinity);
  }

  /** Clarifications after this time add to `assist` (a review starts fresh, like its blank form). */
  private sinceTs: number;

  /** Loads this question's clarifications; paid ones since the last attempt count toward the next. */
  async loadClarifications() {
    if (this.loadedClarifications) return;
    this.loadedClarifications = true;
    const all = await this.store.clarificationsFor(this.question.id);
    this.clarifications = all.map(({ ts, question, text, level, units }) => ({ ts, question, text, level, units }));
    this.assist += all.filter((c) => c.ts > this.sinceTs).reduce((t, c) => t + c.units, 0);
  }

  /** A clarification was delivered: record it (its cost applies to the next attempt). */
  async addClarification(c: Clarification) {
    await this.store.recordEvent({ kind: 'clarify', questionId: this.question.id, ...c });
    this.clarifications = [...this.clarifications, c];
    this.assist += c.units;
  }

  get hintsLeft() {
    return this.question.hints.length - this.hintsShown;
  }

  showHint() {
    if (this.hintsLeft > 0) this.hintsShown++;
  }

  async submit(raw: AnswerFor[T], ctx: GradeContext = {}): Promise<Grade | null> {
    if (this.submitting || this.busy) return null;
    this.submitting = true;
    this.error = null;
    try {
      // Plain data only: reactive proxies cannot be stored in IndexedDB.
      const answer = $state.snapshot(raw) as AnswerFor[T];
      const g = gradeAnswer(this.question, answer, ctx);
      const saved = await this.store.recordAttempt({
        questionId: this.question.id,
        answer,
        score: g.score,
        hintsUsed: this.hintsShown,
        timeMs: Date.now() - this.startedAt,
        gradedBy: 'deterministic',
        feedback: g.feedback,
        ts: Date.now(),
        ...(this.assist > 0 ? { assist: this.assist } : {}),
        ...(this.review ? { review: this.review } : {}),
        ...(this.daily ? { daily: this.daily } : {}),
      });
      this.review = undefined;
      this.lastId = saved.id;
      sound.play(g.correct ? 'correct' : 'wrong');
      this.result = g;
      this.lastAnswer = answer;
      this.restoredAt = null;
      this.count++;
      if (g.correct) this.solved = true;
      return g;
    } catch (e) {
      this.error = failure('save your answer', e);
      return null;
    } finally {
      this.submitting = false;
    }
  }

  /** Free text: send the answer to the rubric grader and record the attempt (pending if no provider can grade it). */
  async submitFreeText(raw: string, lang: Language = trackOf(this.question.id)): Promise<Grade | null> {
    if (this.submitting || this.busy) return null;
    const q = this.question;
    if (!q.task) throw new Error(`${q.id} has no grading task`);
    this.submitting = true;
    this.busy = 'grading';
    this.error = null;
    this.notice = null;
    try {
      const answer = raw.trim();
      const g = await requestGrade({ lang, target: { kind: 'question', id: q.id }, answer }, q.task);
      const grade = gradeOf(g);
      const saved = await this.store.recordAttempt({
        questionId: q.id,
        answer,
        score: grade.score,
        hintsUsed: this.hintsShown,
        timeMs: Date.now() - this.startedAt,
        gradedBy: 'llm',
        feedback: grade.feedback,
        ts: Date.now(),
        llm: g,
        ...(this.assist > 0 ? { assist: this.assist } : {}),
        ...(this.review ? { review: this.review } : {}),
        ...(this.daily ? { daily: this.daily } : {}),
      });
      this.review = undefined;
      this.lastId = saved.id;
      this.showGrade(g, answer as AnswerFor[T]);
      this.count++;
      return grade;
    } catch (e) {
      this.error = failure('save your answer', e);
      return null;
    } finally {
      this.submitting = false;
      this.busy = null;
    }
  }

  private showGrade(g: LlmGrading, answer?: AnswerFor[T]) {
    const grade = gradeOf(g);
    this.grading = g;
    this.result = grade;
    if (answer !== undefined) this.lastAnswer = answer;
    this.restoredAt = null;
    if (grade.correct) this.solved = true;
    if (g.status === 'final' && !g.trivial) sound.play(grade.correct ? 'correct' : 'wrong');
  }

  private async saveGrade(g: LlmGrading) {
    if (this.lastId === null) return;
    const grade = gradeOf(g);
    await this.store.updateAttempt(this.lastId, { score: grade.score, feedback: grade.feedback, llm: g });
    this.showGrade(g);
  }

  /** Accept a held (low-confidence) grade as it is: it becomes final and counts. */
  async accept() {
    if (this.submitting || this.busy || this.grading?.status !== 'held') return;
    this.busy = 'grading';
    try {
      await this.saveGrade({ ...this.grading, status: 'final', accepted: true });
    } catch (e) {
      this.error = failure('save that grade', e);
    } finally {
      this.busy = null;
    }
  }

  /** One re-grade of a held grade on a different provider: final if it confidently agrees, otherwise unresolved. */
  async regrade(lang: Language = trackOf(this.question.id)) {
    const g = this.grading;
    if (this.submitting || this.busy || g?.status !== 'held' || g.previous || typeof this.lastAnswer !== 'string') return;
    await this.call('regrading', lang, { provider: g.provider, score: g.score, flags: g.flags });
  }

  /** Try a pending grade again now. */
  async gradeNow(lang: Language = trackOf(this.question.id)) {
    if (this.submitting || this.busy || this.grading?.status !== 'pending' || typeof this.lastAnswer !== 'string') return;
    await this.call('grading', lang);
  }

  private async call(kind: 'grading' | 'regrading', lang: Language, regrade?: { provider?: string; score: number; flags: LlmGrading['flags'] }) {
    this.busy = kind;
    this.error = null;
    this.notice = null;
    try {
      const g = await requestGrade({ lang, target: { kind: 'question', id: this.question.id }, answer: this.lastAnswer as string, regrade }, this.question.task!);
      if (g.status === 'pending') this.notice = g.reason ?? 'No grading provider is available right now.';
      if (g.status === 'pending' && regrade) return; // keep the held grade
      await this.saveGrade(g);
    } catch (e) {
      this.error = failure('grade your answer', e);
    } finally {
      this.busy = null;
    }
  }

  /** Re-read the latest attempt (the background grader may have resolved a pending grade). */
  async reload() {
    if (this.lastId === null) return;
    const st = (await this.store.questionStatus([this.question.id]))[this.question.id];
    if (!st || st.last.id !== this.lastId || !st.last.llm) return;
    if (st.last.llm.status !== this.grading?.status || st.last.llm.score !== this.grading?.score) {
      this.grading = st.last.llm;
      this.result = gradeOf(st.last.llm);
      this.solved = st.solved;
    }
  }

  /** Start another try. Hints already seen stay shown (and keep counting). */
  retry() {
    this.result = null;
    this.grading = null;
    this.notice = null;
    this.revealed = false;
    this.restoredAt = null;
    this.startedAt = Date.now();
  }

  /** "Show answer": recorded, because it stops XP and evidence for this question until a review. */
  async reveal() {
    this.revealed = true;
    try {
      await this.store.recordEvent({ kind: 'reveal', questionId: this.question.id, ts: Date.now() });
    } catch (e) {
      this.error = failure('save that the answer was shown', e);
    }
  }
}
