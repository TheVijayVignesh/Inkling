// Active color theme: applied as CSS custom properties on <html>, remembered in localStorage.
// Storage may be missing or throw; the app then falls back to the default and still works.
import { DEFAULT_PALETTE_ID, paletteById, type Palette } from './palettes';

const KEY = 'inkling.palette.v1';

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

export function applyPalette(p: Palette, root: HTMLElement = document.documentElement): void {
  root.style.setProperty('--bg', p.bg);
  root.style.setProperty('--halftone', p.halftone);
  root.style.setProperty('--reward', p.reward);
  root.style.setProperty('--info', p.info);
  root.dataset.palette = p.id;
}

let current = $state(DEFAULT_PALETTE_ID);

export const theme = {
  get paletteId() {
    return current;
  },
  /** Call once before mounting so the first paint already uses the saved theme. */
  init() {
    current = loadPaletteId();
    applyPalette(paletteById(current));
  },
  set(id: string) {
    const p = paletteById(id);
    current = p.id;
    applyPalette(p);
    savePaletteId(p.id);
  },
};
