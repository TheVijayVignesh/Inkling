// A boss fight in progress: wraps the stored run, records the investigation, grades submissions, saves as it goes.
import type { Issue, Language, Repo, TraceStep } from '../types';
import { trackOf } from '../track.svelte';
import type { ProgressStore } from '../store/db';
import type { StudyEvent } from '../ide/study.svelte';
import { sound } from '../sound/sound.svelte';
import {
  endRun,
  isWritten,
  pendingWritten,
  resolveWritten,
  runState,
  scoreLocation,
  scoreTrace,
  submit,
  type BossRun,
  type ObjectiveId,
  type PinAnswer,
  type WrittenObjective,
  type WrittenSubmission,
} from './engine';
import { RULES } from '../progress/rules';
import { BOSS_TASK, countedScore, MAX_ANSWER_CHARS, MIN_WORDS, requestGrade, wordCount } from '../grading/llm/client';
import { gradeOf } from '../grading/attempt.svelte';
import type { Clarification, LlmGrading } from '../grading/llm/types';

/**
 * One blow, in order. The arena plays it (pose, projectile, impact) and only then shows `hp` / `lives`, so the bars
 * change when the hit lands. `ending` marks the blow that decides the fight.
 */
export interface Exchange {
  id: number;
  by: 'player' | 'boss';
  amount: number;
  hp: number;
  lives: number;
  ending: 'defeated' | 'victory' | null;
}

export class BossFight {
  run = $state.raw<BossRun>(null as unknown as BossRun);
  state = $derived(runState(this.run));
  /** Blows to animate, in order (append-only). */
  exchanges = $state<Exchange[]>([]);
  /** True while the arena is still playing blows (the debrief waits for it). */
  animating = $state(false);
  error = $state<string | null>(null);
  /** Written objectives: a grading call in flight, and a note when a call couldn't run. */
  busy = $state<Partial<Record<WrittenObjective, 'grading' | 'regrading'>>>({});
  notice = $state<Partial<Record<WrittenObjective, string>>>({});
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  private saving: Promise<unknown> = Promise.resolve();

  constructor(
    run: BossRun,
    readonly issue: Issue,
    readonly repo: Repo,
    private store: ProgressStore,
    private issueLang: Language = trackOf(issue.id),
  ) {
    this.run = run;
  }

  /** Telemetry from The Study (files opened, searches, definition/reference lookups). */
  record = (e: StudyEvent) => {
    if (this.state.over) return;
    this.run = { ...this.run, telemetry: [...this.run.telemetry, { ...e, ts: Date.now() }] };
    this.scheduleSave();
  };

  scheduleSave() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => void this.saveNow(), 400);
  }

  /** Writes the run; the first save assigns its id. Saves are serialized so ids never fork. */
  saveNow(): Promise<unknown> {
    clearTimeout(this.saveTimer);
    this.saving = this.saving.then(async () => {
      try {
        const saved = await this.store.saveBossRun($state.snapshot(this.run) as BossRun);
        if (this.run.id === undefined) this.run = { ...this.run, id: saved.id };
        this.error = null;
      } catch (e) {
        this.error = `Could not save the fight: ${e instanceof Error ? e.message : String(e)}`;
      }
    });
    return this.saving;
  }

  private async apply(next: BossRun) {
    const before = this.state;
    this.run = next;
    const after = this.state;
    // Your blow lands first; a costly submission then draws the boss's counterattack.
    const blows: Exchange[] = [];
    let id = this.exchanges.length;
    if (after.dealt > before.dealt)
      blows.push({ id: ++id, by: 'player', amount: after.dealt - before.dealt, hp: after.hp, lives: before.stamina, ending: null });
    if (after.stamina < before.stamina)
      blows.push({ id: ++id, by: 'boss', amount: before.stamina - after.stamina, hp: after.hp, lives: after.stamina, ending: null });
    if (blows.length) {
      const last = blows[blows.length - 1];
      last.ending = after.hp <= 0 ? 'defeated' : after.stamina === 0 ? 'victory' : null;
      this.exchanges = [...this.exchanges, ...blows];
    } else if (after.over && !before.over) sound.play('fight-end');
    await this.saveNow();
  }

  async submitLocation(pins: PinAnswer[]) {
    if (this.state.over || this.state.best.files === 1 || !pins.length || pins.length > RULES.boss.maxPins) return;
    const answer = pins.map((p) => ({ file: p.file, range: [p.range[0], p.range[1]] as [number, number] }));
    const g = scoreLocation(answer, this.issue, this.repo);
    const now = Date.now();
    await this.apply(submit(this.run, { objective: 'files', answer, score: g.score, feedback: g.feedback, ts: now }, now));
  }

  async submitTrace(steps: TraceStep[]) {
    if (this.state.over || this.state.best.dataFlow === 1 || !steps.length) return;
    const answer = steps.map((s) => ({ file: s.file, ...(s.name ? { name: s.name } : {}) }));
    const g = scoreTrace(answer, this.issue);
    const now = Date.now();
    await this.apply(submit(this.run, { objective: 'dataFlow', answer, score: g.score, feedback: g.feedback, ts: now }, now));
  }

  /** A written answer: graded by rubric through the proxy; only a final grade deals damage. Never costs a life. */
  async submitWritten(objective: WrittenObjective, text: string) {
    const st = this.state;
    const answer = text.trim();
    if (st.over || st.best[objective] === 1 || st.waiting[objective] || this.busy[objective]) return;
    if (st.tries[objective] >= RULES.boss.writtenTries) return;
    if (wordCount(answer) < MIN_WORDS) {
      this.notice = { ...this.notice, [objective]: `Write at least ${MIN_WORDS} words: explain your reasoning.` };
      return;
    }
    if (answer.length > MAX_ANSWER_CHARS) return;
    this.busy = { ...this.busy, [objective]: 'grading' };
    this.notice = { ...this.notice, [objective]: undefined };
    try {
      const g = await requestGrade({ lang: this.issueLang, target: { kind: 'boss', issueId: this.issue.id, objective }, answer }, BOSS_TASK[objective]);
      const now = Date.now();
      await this.apply(submit(this.run, { objective, answer, score: countedScore(g), feedback: gradeOf(g).feedback, ts: now, grading: g }, now));
    } catch (e) {
      this.error = `Could not grade that answer: ${e instanceof Error ? e.message : String(e)}`;
    } finally {
      this.busy = { ...this.busy, [objective]: undefined };
    }
  }

  /** Accept a held grade as it is. */
  async accept(objective: WrittenObjective, ts: number) {
    if (this.busy[objective]) return;
    const s = this.find(objective, ts);
    if (s?.grading.status !== 'held') return;
    this.busy = { ...this.busy, [objective]: 'grading' };
    try {
      await this.resolve(objective, ts, { ...s.grading, status: 'final', accepted: true });
    } finally {
      this.busy = { ...this.busy, [objective]: undefined };
    }
  }

  /** One re-grade of a held grade on another provider (final if it agrees, otherwise unresolved and refunded). */
  async regrade(objective: WrittenObjective, ts: number) {
    if (this.busy[objective]) return;
    const s = this.find(objective, ts);
    if (s?.grading.status !== 'held' || s.grading.previous) return;
    await this.call(s, 'regrading', { provider: s.grading.provider, score: s.grading.score, flags: s.grading.flags });
  }

  /** Try a pending grade again now. */
  async gradeNow(objective: WrittenObjective, ts: number) {
    if (this.busy[objective]) return;
    const s = this.find(objective, ts);
    if (s?.grading.status === 'pending') await this.call(s, 'grading');
  }

  /** Retries every pending written grade of this run (on an interval while the page is open). */
  async retryPending() {
    for (const s of pendingWritten(this.run)) if (!this.busy[s.objective]) await this.call(s, 'grading', undefined, true);
  }

  private find(objective: WrittenObjective, ts: number) {
    return this.run.submissions.find((s): s is WrittenSubmission => isWritten(s) && s.objective === objective && s.ts === ts) ?? null;
  }

  private async call(s: WrittenSubmission, kind: 'grading' | 'regrading', regrade?: { provider?: string; score: number; flags: LlmGrading['flags'] }, quiet = false) {
    this.busy = { ...this.busy, [s.objective]: kind };
    if (!quiet) this.notice = { ...this.notice, [s.objective]: undefined };
    try {
      const g = await requestGrade(
        { lang: this.issueLang, target: { kind: 'boss', issueId: this.issue.id, objective: s.objective }, answer: s.answer, regrade },
        BOSS_TASK[s.objective],
      );
      if (g.status === 'pending') {
        if (!quiet) this.notice = { ...this.notice, [s.objective]: g.reason ?? 'No grading provider is available right now.' };
        if (regrade) return; // the held grade stays
      }
      await this.resolve(s.objective, s.ts, g);
    } catch (e) {
      this.error = `Could not grade that answer: ${e instanceof Error ? e.message : String(e)}`;
    } finally {
      this.busy = { ...this.busy, [s.objective]: undefined };
    }
  }

  private async resolve(objective: WrittenObjective, ts: number, g: LlmGrading) {
    await this.apply(resolveWritten(this.run, objective, ts, g, gradeOf(g).feedback, Date.now()));
  }

  /** The latest written submission for an objective. */
  lastWritten(objective: WrittenObjective): WrittenSubmission | null {
    return [...this.run.submissions].reverse().find((s): s is WrittenSubmission => isWritten(s) && s.objective === objective) ?? null;
  }

  /** An AI clarification was delivered during the fight: kept on the run; its cost lowers the rank. */
  async addClarification(c: Clarification) {
    this.run = { ...this.run, clarifications: [...(this.run.clarifications ?? []), c] };
    await this.saveNow();
  }

  async showHint() {
    if (this.state.over || this.run.hintsUsed >= this.issue.hints.length) return;
    this.run = { ...this.run, hintsUsed: this.run.hintsUsed + 1 };
    await this.saveNow();
  }

  async end() {
    await this.apply(endRun(this.run, Date.now()));
  }

  /** The latest submission for an objective (its feedback is shown). */
  last(objective: ObjectiveId) {
    return [...this.run.submissions].reverse().find((s) => s.objective === objective) ?? null;
  }
}
