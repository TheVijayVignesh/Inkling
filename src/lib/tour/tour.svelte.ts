// The tour's place: which chapter and stop it is on, where the learner was when it started (to go back there), and
// which chapters have been watched (remembered in localStorage; storage may be missing or throw, and the tour then
// simply forgets). It moves no pages itself: TourLayer.svelte reads this and does the walking and the navigating.
// The tour never writes learner data; pages that would write on their own (a lesson marking parts read, a boss
// resuming a fight) check `tour.active` first.
import { CHAPTERS, stepsFor, type TourChapter, type TourContext, type TourStep } from './chapters';

const KEY = 'inkling.tour.v1';
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

function defaultStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/** The watched chapter ids, as saved (unknown ids dropped). */
export function loadWatched(storage: Storage | undefined = defaultStorage()): string[] {
  try {
    const v: unknown = JSON.parse(storage?.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((id): id is string => CHAPTERS.some((c) => c.id === id)) : [];
  } catch {
    return [];
  }
}

export function saveWatched(ids: readonly string[], storage: Storage | undefined = defaultStorage()): void {
  try {
    storage?.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Not remembering is acceptable: the chapter list just shows no tick next time.
  }
}

/** From the home card: where its Inky stands, the card's own box and the button that was pressed (window pixels). */
export interface TourIntro {
  from: { x: number; y: number; w: number; h: number };
  card: { x: number; y: number; w: number; h: number };
  button: HTMLElement;
}

export class Tour {
  /** Set by the home card when it starts the tour; the layer plays Inky's step out of the card once and clears it. */
  intro: TourIntro | null = null;
  /** Index into CHAPTERS, or null when no tour is running. */
  chapterIndex = $state<number | null>(null);
  stepIndex = $state(0);
  watched = $state<string[]>([]);
  /** The tour proper has ended and Inky is offering the optional chapters (Finish, or on to the extras). */
  offering = $state(false);
  /** This run's stops for the current chapter (routes filled in for the learner). */
  steps = $state.raw<TourStep[]>([]);
  /** The hash the learner was on when the tour started. */
  origin = '#/';
  ctx: TourContext = { track: 'js', lesson: null, boss: null };
  private storage: Storage | undefined;

  constructor(storage: Storage | undefined = defaultStorage()) {
    this.storage = storage;
    this.watched = loadWatched(storage);
  }

  get active(): boolean {
    return this.chapterIndex !== null;
  }
  get chapter(): TourChapter | null {
    return this.chapterIndex === null ? null : CHAPTERS[this.chapterIndex];
  }
  get step(): TourStep | null {
    return this.active ? (this.steps[this.stepIndex] ?? null) : null;
  }
  get atChapterEnd(): boolean {
    return this.stepIndex >= this.steps.length - 1;
  }
  get hasNextChapter(): boolean {
    return this.chapterIndex !== null && this.chapterIndex < CHAPTERS.length - 1;
  }
  isWatched(id: string): boolean {
    return this.watched.includes(id);
  }

  /** Start at chapter `id` (the first by default) for a learner whose content is `ctx`, coming from `origin`. */
  start(id: string | undefined, ctx: TourContext, origin: string): void {
    if (!this.active) this.origin = origin;
    this.ctx = ctx;
    this.open(Math.max(0, CHAPTERS.findIndex((c) => c.id === id)));
  }

  /** Open chapter `i` at its first stop (a chapter with no stops for this learner counts as watched and is passed). */
  open(i: number): void {
    const steps = stepsFor(CHAPTERS[i], this.ctx);
    this.offering = false;
    this.chapterIndex = i;
    this.steps = steps;
    this.stepIndex = 0;
    if (steps.length <= 1) this.mark();
  }

  /**
   * On: the next stop, then the next chapter; after the last stop of the last chapter the tour ends (returns false).
   * Where the tour proper ends and only optional chapters follow, it stops to offer them first (`offering`); a
   * second call takes the offer up.
   */
  next(): boolean {
    if (this.chapterIndex === null) return false;
    if (!this.atChapterEnd) {
      this.stepIndex++;
      if (this.atChapterEnd) this.mark();
      return true;
    }
    this.mark();
    if (!this.hasNextChapter) {
      this.stop();
      return false;
    }
    if (!this.offering && !this.chapter?.optional && CHAPTERS[this.chapterIndex + 1].optional) {
      this.offering = true;
      return true;
    }
    this.open(this.chapterIndex + 1);
    return true;
  }

  back(): void {
    if (this.chapterIndex === null) return;
    if (this.offering) this.offering = false;
    else if (this.stepIndex > 0) this.stepIndex--;
    else if (this.chapterIndex > 0) {
      this.open(this.chapterIndex - 1);
      this.stepIndex = Math.max(0, this.steps.length - 1);
    }
  }

  stop(): void {
    this.offering = false;
    this.chapterIndex = null;
    this.steps = [];
    this.stepIndex = 0;
  }

  private mark(): void {
    const id = this.chapter?.id;
    if (!id || this.watched.includes(id)) return;
    this.watched = [...this.watched, id];
    saveWatched(this.watched, this.storage);
  }
}

export const tour = new Tour();
