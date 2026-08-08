// State for The Study (IDE screen): open tabs, cursor, history, pins, search and reference results.
import type { Repo } from '../types';
import { DuplicatePinError, type ProgressStore, type StoredPin } from '../store/db';
import { NavHistory, type Location } from './nav';
import { findDefinition, findReferences, type RefHit, type SymbolHit } from './symbols';
import { saveSession, type Cursor, type StudySession } from './session';

/** What the learner does while investigating (boss fights record it for the rank and debrief). */
export type StudyEvent = { kind: 'open'; file: string } | { kind: 'search'; query: string } | { kind: 'definition' | 'references'; name: string };

export type BottomTab = 'search' | 'refs' | 'pins' | 'console';

export interface Reveal {
  file: string;
  line: number;
  col?: number; // 1-based; selects `length` chars from here
  length?: number;
  /** Line range to select instead of a position. */
  toLine?: number;
  /** Move keyboard focus into the editor (default true). */
  focus?: boolean;
  nonce: number;
}

export class Study {
  repo: Repo;
  tabs = $state<string[]>([]);
  active = $state<string | null>(null);
  /** Cursor (1-based line) and the selected line range in the active file. */
  cursorLine = $state(1);
  selectedLines = $state<[number, number]>([1, 1]);
  /** Identifier under the cursor, for definition/references from the toolbar or F12. */
  word = $state<string | null>(null);
  reveal = $state<Reveal | null>(null);
  bottomTab = $state<BottomTab>('search');
  refs = $state<{ name: string; hits: RefHit[] } | null>(null);
  defChoices = $state<{ name: string; hits: SymbolHit[] } | null>(null);
  pins = $state<StoredPin[]>([]);
  status = $state('');
  /** Pin whose note field should take focus (just created, or an existing duplicate). */
  focusPinId = $state<number | null>(null);
  /** Bumped to ask the editor to open its find-in-file panel. */
  findRequest = $state(0);
  /** Saved cursor/selection per file, restored when a file's editor state is first created. */
  cursors: Record<string, Cursor> = {};
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  private nav = new NavHistory();
  private navVersion = $state(0);
  private nonce = 0;
  /** Set by a boss fight to record the investigation; nothing is recorded otherwise. */
  ontrack: ((e: StudyEvent) => void) | null = null;
  /** Pins shown and counted: a boss fight only shows the ones made during the fight. */
  pinFilter: (p: StoredPin) => boolean = () => true;
  private lastOpened: string | null = null;

  /** The file already counted as the latest visit (so restoring it isn't a new visit). */
  markOpened(file: string) {
    this.lastOpened = file;
  }

  /** Reports an investigation step; consecutive opens of the same file count once. */
  track(e: StudyEvent) {
    if (e.kind === 'open') {
      if (e.file === this.lastOpened) return;
      this.lastOpened = e.file;
    }
    this.ontrack?.(e);
  }

  constructor(
    repo: Repo,
    private store: ProgressStore,
  ) {
    this.repo = repo;
  }

  /** Reopen tabs and cursors from a saved session. */
  restore(session: StudySession) {
    this.cursors = { ...session.cursors };
    this.tabs = [...session.tabs];
    this.active = session.active;
  }

  rememberCursor(file: string, cursor: Cursor) {
    this.cursors[file] = cursor;
    this.scheduleSave();
  }

  /** Debounced write of tabs, active tab and cursors. */
  scheduleSave() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.saveNow(), 250);
  }

  saveNow() {
    clearTimeout(this.saveTimer);
    const cursors = Object.fromEntries(Object.entries(this.cursors).filter(([f]) => this.tabs.includes(f)));
    saveSession(this.repo.id, { tabs: [...this.tabs], active: this.active, cursors });
  }

  get canBack() {
    void this.navVersion;
    return this.nav.canBack;
  }
  get canForward() {
    void this.navVersion;
    return this.nav.canForward;
  }

  private here(): Location | null {
    return this.active ? { file: this.active, line: this.cursorLine } : null;
  }

  private show(r: Omit<Reveal, 'nonce'>) {
    if (!this.tabs.includes(r.file)) this.tabs.push(r.file);
    this.active = r.file;
    this.track({ kind: 'open', file: r.file });
    this.reveal = { ...r, nonce: ++this.nonce };
    this.scheduleSave();
  }

  /** Jump to a location, recording where we came from. */
  goTo(r: Omit<Reveal, 'nonce'>, record = true) {
    if (!(r.file in this.repo.files)) return;
    const from = this.here();
    if (record && from && !(from.file === r.file && from.line === r.line)) {
      this.nav.push(from);
      this.navVersion++;
    }
    this.show(r);
  }

  open(file: string, focus = true) {
    if (file === this.active) return;
    this.goTo({ file, line: 1, focus });
  }

  /** Switch tabs without treating it as a jump. */
  activate(file: string) {
    this.active = file;
    this.track({ kind: 'open', file });
    this.scheduleSave();
  }

  closeTab(file: string) {
    const i = this.tabs.indexOf(file);
    if (i === -1) return;
    this.tabs.splice(i, 1);
    if (this.active === file) {
      this.active = this.tabs[Math.min(i, this.tabs.length - 1)] ?? null;
      if (this.active) this.track({ kind: 'open', file: this.active });
    }
    delete this.cursors[file];
    this.scheduleSave();
  }

  back() {
    const cur = this.here();
    const to = cur && this.nav.goBack(cur);
    this.navVersion++;
    if (to) this.show(to);
  }

  forward() {
    const cur = this.here();
    const to = cur && this.nav.goForward(cur);
    this.navVersion++;
    if (to) this.show(to);
  }

  goToDefinition(name = this.word) {
    if (!name || !this.active) return;
    this.track({ kind: 'definition', name });
    const hits = findDefinition(this.repo, this.active, name);
    if (hits.length === 0) {
      this.status = `No definition found for ${name}`;
      return;
    }
    if (hits.length === 1) {
      this.status = `Definition of ${name}: ${hits[0].file}:${hits[0].range[0]}`;
      this.goTo({ file: hits[0].file, line: hits[0].range[0] });
      return;
    }
    this.defChoices = { name, hits };
    this.refs = null;
    this.bottomTab = 'refs';
    this.status = `${hits.length} possible definitions of ${name}`;
  }

  findReferences(name = this.word) {
    if (!name) return;
    this.track({ kind: 'references', name });
    const hits = findReferences(this.repo, name);
    this.refs = { name, hits };
    this.defChoices = null;
    this.bottomTab = 'refs';
    this.status = `${hits.length} reference${hits.length === 1 ? '' : 's'} to ${name}`;
  }

  async loadPins() {
    this.pins = (await this.store.pinsFor(this.repo.id)).filter(this.pinFilter);
  }

  async pinSelection(note = '') {
    if (!this.active) return;
    const [a, b] = this.selectedLines;
    const where = `${this.active}:${a === b ? a : `${a}-${b}`}`;
    // Exact same file and range: edit the existing pin instead of adding a duplicate. Overlaps are fine.
    const existing = this.pins.find((p) => p.file === this.active && p.range[0] === a && p.range[1] === b);
    if (existing) return this.editExisting(existing.id, where);
    try {
      const pin = await this.store.addPin({ repoId: this.repo.id, file: this.active, range: [a, b], note, ts: Date.now() });
      this.pins.push(pin);
      this.bottomTab = 'pins';
      this.focusPinId = pin.id;
      this.status = `Pinned ${where}`;
    } catch (e) {
      // Pinned meanwhile (e.g. in another tab): pick up the stored pin and edit it.
      if (!(e instanceof DuplicatePinError)) throw e;
      await this.loadPins();
      this.editExisting(e.existing.id, where);
    }
  }

  private editExisting(id: number, where: string) {
    this.bottomTab = 'pins';
    this.focusPinId = id;
    this.status = `Already pinned ${where}; editing that pin`;
  }

  async setPinNote(id: number, note: string) {
    const clean = note.replace(/\s*\n\s*/g, ' ');
    const updated = await this.store.updatePinNote(id, clean);
    const i = this.pins.findIndex((p) => p.id === id);
    if (i !== -1) this.pins[i] = updated;
  }

  async removePin(id: number) {
    await this.store.removePin(id);
    this.pins = this.pins.filter((p) => p.id !== id);
    this.status = 'Pin removed';
  }

  pinsIn(file: string): [number, number][] {
    return this.pins.filter((p) => p.file === file).map((p) => p.range);
  }
}
