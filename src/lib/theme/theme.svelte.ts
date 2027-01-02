// Active look: color theme (palette) plus light/dark mode, applied as CSS custom properties on <html> and remembered
// in localStorage. Storage may be missing or throw; the app then falls back to the defaults and still works.
import { DEFAULT_PALETTE_ID, paletteById, type Palette } from './palettes';
import { applyCodeColors, CODE_COLORS, CODE_COLORS_DARK } from '../ide/codeColors';

const KEY = 'inkling.palette.v1';
const MODE_KEY = 'inkling.mode.v1';

export type ModePref = 'light' | 'dark' | 'system';
export type Mode = 'light' | 'dark';
export const MODE_PREFS: readonly ModePref[] = ['light', 'dark', 'system'];
export const DEFAULT_MODE: ModePref = 'system';

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

function defaultStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export function loadPaletteId(storage: Storage | undefined = defaultStorage()): string {
  try {
    return paletteById(storage?.getItem(KEY)).id;
  } catch {
    return DEFAULT_PALETTE_ID;
  }
}

export function savePaletteId(id: string, storage: Storage | undefined = defaultStorage()): void {
  try {
    storage?.setItem(KEY, id);
  } catch {
    // Not persisting is acceptable; the choice still applies for this session.
  }
}

export function loadModePref(storage: Storage | undefined = defaultStorage()): ModePref {
  try {
    const v = storage?.getItem(MODE_KEY);
    return MODE_PREFS.includes(v as ModePref) ? (v as ModePref) : DEFAULT_MODE;
  } catch {
    return DEFAULT_MODE;
  }
}

export function saveModePref(pref: ModePref, storage: Storage | undefined = defaultStorage()): void {
  try {
    storage?.setItem(MODE_KEY, pref);
  } catch {
    // As above.
  }
}

export const resolveMode = (pref: ModePref, systemDark: boolean): Mode => (pref === 'system' ? (systemDark ? 'dark' : 'light') : pref);

export function applyPalette(p: Palette, mode: Mode = 'light', root: HTMLElement = document.documentElement): void {
  const f = mode === 'dark' ? p.dark : p;
  root.style.setProperty('--bg', f.bg);
  root.style.setProperty('--halftone', f.halftone);
  root.style.setProperty('--reward', f.reward);
  root.style.setProperty('--info', f.info);
  applyCodeColors(mode === 'dark' ? CODE_COLORS_DARK : CODE_COLORS, root);
  root.dataset.palette = p.id;
  root.dataset.mode = mode;
  // WebKit can skip invalidating inherited `body { color: var(--ink) }` when only `:root[data-mode]` or `--ink` changes.
  const ink = mode === 'dark' ? '#f3ecd9' : '#111111';
  root.style.setProperty('--ink', ink);
  if (root.ownerDocument?.body) root.ownerDocument.body.style.color = ink;
}

let current = $state(DEFAULT_PALETTE_ID);
let pref = $state<ModePref>(DEFAULT_MODE);
let systemDark = $state(false);

const apply = () => applyPalette(paletteById(current), resolveMode(pref, systemDark));

export const theme = {
  get paletteId() {
    return current;
  },
  get modePref() {
    return pref;
  },
  get mode(): Mode {
    return resolveMode(pref, systemDark);
  },
  /** Call once before mounting so the first paint already uses the saved theme and mode. */
  init() {
    current = loadPaletteId();
    pref = loadModePref();
    const mq = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
    systemDark = !!mq?.matches;
    mq?.addEventListener?.('change', (e) => {
      systemDark = e.matches;
      apply();
    });
    apply();
  },
  set(id: string) {
    current = paletteById(id).id;
    apply();
    savePaletteId(current);
  },
  setMode(next: ModePref) {
    pref = next;
    apply();
    saveModePref(next);
  },
};
