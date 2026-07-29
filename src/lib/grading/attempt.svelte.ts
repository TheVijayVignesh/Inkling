// One learner's go at one question: tracks time and hints, grades deterministically, records the Attempt.
import type { AnswerFor, Question } from '../types';
import type { ProgressStore } from '../store/db';
import { gradeAnswer, type Grade, type GradeContext } from './graders';

export class QuestionAttempt<T extends Question['type'] = Question['type']> {
  hintsShown = $state(0);
  result = $state<Grade | null>(null);
  revealed = $state(false);
  submitting = $state(false);
  /** Set when grading or saving failed, so the UI can say so instead of silently doing nothing. */
  error = $state<string | null>(null);
  private startedAt = Date.now();

  constructor(
    readonly question: Question & { type: T },
    private store: ProgressStore,
  ) {}

  get hintsLeft() {
    return this.question.hints.length - this.hintsShown;
  }

  showHint() {
    if (this.hintsLeft > 0) this.hintsShown++;
  }

  async submit(raw: AnswerFor[T], ctx: GradeContext = {}): Promise<Grade | null> {
    this.submitting = true;
    this.error = null;
    try {
      // Plain data only: reactive proxies cannot be stored in IndexedDB.
      const answer = $state.snapshot(raw) as AnswerFor[T];
      const g = gradeAnswer(this.question, answer, ctx);
      await this.store.recordAttempt({
        questionId: this.question.id,
        answer,
        score: g.score,
        hintsUsed: this.hintsShown,
        timeMs: Date.now() - this.startedAt,
        gradedBy: 'deterministic',
        feedback: g.feedback,
        ts: Date.now(),
      });
      this.result = g;
      return g;
    } catch (e) {
      this.error = `Could not grade or save this answer: ${e instanceof Error ? e.message : String(e)}`;
      return null;
    } finally {
      this.submitting = false;
    }
  }

  /** Start another try. Hints already seen stay shown (and keep counting). */
  retry() {
    this.result = null;
    this.revealed = false;
    this.startedAt = Date.now();
  }

  reveal() {
    this.revealed = true;
  }
}
