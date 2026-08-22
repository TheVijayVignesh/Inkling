// App-wide progress: one snapshot computed from every stored attempt and event, recomputed whenever any store writes.
// New milestones (level-ups, mastery, achievements) after the first load become toasts.
import type { ContentPack } from '../types';
import { createContentLoader } from '../content/loader';
import { createProgressStore, onProgressChange, type ProgressStore } from '../store/db';
import { computeProgress, unlockAll, type ProgressSnapshot } from './engine';
import { devTools } from '../dev.svelte';
import { sound } from '../sound/sound.svelte';

const TOAST_MS = 6000;
const MAX_TOASTS = 3;
export const LEGACY_RESET_TOAST =
  'Your earlier progress was on the test lessons that the new JavaScript curriculum replaces, so it has been reset once. Welcome to the real course!';

class ProgressState {
  snapshot = $state.raw<ProgressSnapshot | null>(null);
  pack = $state.raw<ContentPack | null>(null);
  toasts = $state<{ id: number; text: string }[]>([]);
  error = $state<string | null>(null);
  private store: ProgressStore | null = null;
  private loading: Promise<void> | null = null;
  private seen: Set<string> | null = null;
  private seq = 0;
  private toastSeq = 0;

  /** Loads once and keeps the snapshot current from then on. */
  ensure(): Promise<void> {
    if (!this.loading) {
      onProgressChange(() => void this.refresh());
      this.loading = this.refresh();
    }
    return this.loading;
  }

  async refresh(): Promise<void> {
    const mine = ++this.seq;
    try {
      this.store ??= createProgressStore();
      if (!this.pack) {
        this.pack = await createContentLoader().loadPack('js');
        // M8 replaced the test-fixture curriculum: progress on ids that are neither in the pack nor named like the
        // curriculum's (`js-…`) is from the old content, so it is reset once.
        const known = new Set([...this.pack.questions.map((q) => q.id), ...this.pack.issues.map((i) => i.id)]);
        const reset = await this.store.resetLegacy((_kind, id) => !known.has(id) && !id.startsWith('js-'), this.pack.repoIds);
        if (reset) this.toast(LEGACY_RESET_TOAST);
      }
      const [attempts, events] = await Promise.all([this.store.allAttempts(), this.store.allEvents()]);
      if (mine !== this.seq) return; // a newer refresh is on its way
      const raw = computeProgress(this.pack, attempts, events, Date.now());
      const snap = devTools.unlockAll ? unlockAll(raw) : raw;
      const fresh = this.seen ? snap.milestones.filter((m) => !this.seen!.has(m.key)) : [];
      for (const m of fresh) this.toast(m.text);
      if (fresh.length) sound.play('levelup');
      this.seen = new Set(snap.milestones.map((m) => m.key));
      this.snapshot = snap;
      this.error = null;
    } catch (e) {
      this.error = e instanceof Error ? e.message : String(e);
    }
  }

  toast(text: string) {
    const id = ++this.toastSeq;
    this.toasts = [...this.toasts, { id, text }].slice(-MAX_TOASTS);
    setTimeout(() => this.dismiss(id), TOAST_MS);
  }

  dismiss(id: number) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
  }
}

export const progress = new ProgressState();
