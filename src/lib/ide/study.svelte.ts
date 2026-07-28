// State for The Study (IDE screen): open tabs, cursor, history, pins, search and reference results.
import type { Repo } from '../types';
import type { ProgressStore, StoredPin } from '../store/db';
import { NavHistory, type Location } from './nav';
import { findDefinition, findReferences, type RefHit, type SymbolHit } from './symbols';

export type BottomTab = 'search' | 'refs' | 'pins';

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
  /** Pin whose note field should take focus (just created). */
  focusPinId = $state<number | null>(null);
  private nav = new NavHistory();
  private navVersion = $state(0);
  private nonce = 0;

  constructor(
    repo: Repo,
    private store: ProgressStore,
  ) {
    this.repo = repo;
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
    this.reveal = { ...r, nonce: ++this.nonce };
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
  }

  closeTab(file: string) {
    const i = this.tabs.indexOf(file);
    if (i === -1) return;
    this.tabs.splice(i, 1);
    if (this.active === file) this.active = this.tabs[Math.min(i, this.tabs.length - 1)] ?? null;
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
    const hits = findReferences(this.repo, name);
    this.refs = { name, hits };
    this.defChoices = null;
    this.bottomTab = 'refs';
    this.status = `${hits.length} reference${hits.length === 1 ? '' : 's'} to ${name}`;
  }

  async loadPins() {
    this.pins = await this.store.pinsFor(this.repo.id);
  }

  async pinSelection(note = '') {
    if (!this.active) return;
    const [a, b] = this.selectedLines;
    const pin = await this.store.addPin({ repoId: this.repo.id, file: this.active, range: [a, b], note, ts: Date.now() });
    this.pins.push(pin);
    this.bottomTab = 'pins';
    this.focusPinId = pin.id;
    this.status = `Pinned ${this.active}:${a === b ? a : `${a}-${b}`}`;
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
