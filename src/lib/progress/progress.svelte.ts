// App-wide progress: one snapshot per track (JavaScript, Svelte, SQL), computed from every stored attempt and event and
// recomputed whenever any store writes. `snapshot` and `pack` are the active track's (src/lib/track.svelte.ts); the
// streak counts answers in any track. New milestones (level-ups, mastery, achievements) after the first load become toasts.
import { isCurriculumId, LISTED_LANGUAGES, type ContentPack, type Language } from '../types';
import { createContentLoader } from '../content/loader';
import { createProgressStore, onProgressChange, type ProgressStore } from '../store/db';
import { computeProgress, dayNumber, streakAt, unlockAll, type ProgressSnapshot } from './engine';
import { devTools } from '../dev.svelte';
import { sound } from '../sound/sound.svelte';
import { track, TRACK_LABELS } from '../track.svelte';
import { attemptCounts } from '../types';
import { wardrobe } from '../avatar/wardrobe.svelte';

const TOAST_MS = 6000;
const MAX_TOASTS = 3;
export const LEGACY_RESET_TOAST =
  'Your earlier progress was on the test lessons that the new JavaScript curriculum replaces, so it has been reset once. Welcome to the real course!';

class ProgressState {
  snapshots = $state.raw<Partial<Record<Language, ProgressSnapshot>>>({});
  packs = $state.raw<Partial<Record<Language, ContentPack>>>({});
  toasts = $state<{ id: number; text: string }[]>([]);
  error = $state<string | null>(null);
  private store: ProgressStore | null = null;
  private loading: Promise<void> | null = null;
  private seen: Set<string> | null = null;
  private seq = 0;
  private toastSeq = 0;

  /** The active track's snapshot and pack. */
  get snapshot(): ProgressSnapshot | null {
    return this.snapshots[track.current] ?? null;
  }
  get pack(): ContentPack | null {
    return this.packs[track.current] ?? null;
  }

  /** Tracks whose content loaded, in display order. */
  get tracks(): Language[] {
    return LISTED_LANGUAGES.filter((l) => this.packs[l]);
  }

  /** Loads once and keeps the snapshots current from then on. */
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
      if (!Object.keys(this.packs).length) {
        const loader = createContentLoader();
        // A track whose pack is missing is simply unavailable (the engine tests serve only a JavaScript pack).
        // Only listed tracks load (home, skill map, daily and XP); a track that is not `listed` stays out of all of them.
        const settled = await Promise.allSettled(LISTED_LANGUAGES.map((l) => loader.loadPack(l)));
        if (settled[0].status === 'rejected') throw settled[0].reason;
        const packs: Partial<Record<Language, ContentPack>> = {};
        settled.forEach((r, i) => r.status === 'fulfilled' && (packs[LISTED_LANGUAGES[i]] = r.value));
        const loaded = Object.values(packs) as ContentPack[];
        // M8 replaced the test-fixture curriculum: progress on ids that are neither in a pack nor named like the
        // curriculum's (`js-…`, `svelte-…`, `sql-…`, `c-…`, `cpp-…`) is from the old content, so it is reset once.
        const known = new Set(loaded.flatMap((p) => [...p.questions.map((q) => q.id), ...p.issues.map((i) => i.id)]));
        const curriculum = isCurriculumId;
        const reset = await this.store.resetLegacy((_kind, id) => !known.has(id) && !curriculum(id), loaded.flatMap((p) => p.repoIds));
        if (reset) this.toast(LEGACY_RESET_TOAST);
        this.packs = packs;
      }
      const [attempts, events] = await Promise.all([this.store.allAttempts(), this.store.allEvents()]);
      if (mine !== this.seq) return; // a newer refresh is on its way
      const now = Date.now();
      // One streak across tracks: a local day with a counted answer in any of them.
      const allIds = new Set(Object.values(this.packs).flatMap((p) => p!.questions.map((q) => q.id)));
      const streak = streakAt(new Set(attempts.filter((a) => allIds.has(a.questionId) && attemptCounts(a)).map((a) => dayNumber(a.ts))), dayNumber(now));
      const snaps: Partial<Record<Language, ProgressSnapshot>> = {};
      for (const l of this.tracks) {
        const raw = { ...computeProgress(this.packs[l]!, attempts, events, now), streak };
        snaps[l] = devTools.unlockAll ? unlockAll(raw) : raw;
      }
      // Milestones from every track; another track's are named ("SQL: Level 2!").
      const all = this.tracks.flatMap((l) =>
        snaps[l]!.milestones.map((m) => ({ key: `${l}:${m.key}`, text: l === track.current ? m.text : `${TRACK_LABELS[l]}: ${m.text}` })),
      );
      const fresh = this.seen ? all.filter((m) => !this.seen!.has(m.key)) : [];
      for (const m of fresh) this.toast(m.text);
      if (fresh.length) sound.play('levelup');
      this.seen = new Set(all.map((m) => m.key));
      this.snapshots = snaps;
      // The Ink Drop shop: lifetime XP of all tracks, and the achievements unlocked in any of them.
      const list = this.tracks.map((l) => snaps[l]!);
      wardrobe.feed(
        list.reduce((a, s) => a + s.xp.total, 0),
        new Set(list.flatMap((s) => s.achievements.filter((x) => x.at !== null).map((x) => x.id))),
      );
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
