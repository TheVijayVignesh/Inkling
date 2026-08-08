// A boss fight in progress: wraps the stored run, records the investigation, grades submissions, saves as it goes.
import type { Issue, Repo, TraceStep } from '../types';
import type { ProgressStore } from '../store/db';
import type { StudyEvent } from '../ide/study.svelte';
import { sound } from '../sound/sound.svelte';
import { endRun, runState, scoreLocation, scoreTrace, submit, type BossRun, type PinAnswer } from './engine';
import { RULES } from '../progress/rules';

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
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  private saving: Promise<unknown> = Promise.resolve();

  constructor(
    run: BossRun,
    readonly issue: Issue,
    readonly repo: Repo,
    private store: ProgressStore,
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

  async showHint() {
    if (this.state.over || this.run.hintsUsed >= this.issue.hints.length) return;
    this.run = { ...this.run, hintsUsed: this.run.hintsUsed + 1 };
    await this.saveNow();
  }

  async end() {
    await this.apply(endRun(this.run, Date.now()));
  }

  /** The latest submission for an objective (its feedback is shown). */
  last(objective: 'files' | 'dataFlow') {
    return [...this.run.submissions].reverse().find((s) => s.objective === objective) ?? null;
  }
}
