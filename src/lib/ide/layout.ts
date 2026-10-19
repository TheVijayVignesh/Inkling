// IDE pane sizes (px), remembered per browser. Storage may be missing or throw
// (private mode, blocked site data), so every access falls back to defaults.

export interface PaneSizes {
  left: number;
  right: number;
  bottom: number;
}

export const DEFAULT_SIZES: PaneSizes = { left: 240, right: 320, bottom: 180 };

/**
 * Until the user drags the splitter, the bottom pane sizes itself to the window and to what it shows: a console needs
 * room for its output as well as its input, so it opens taller than search results or pins. 'tall' is the console.
 */
export type BottomWant = 'normal' | 'tall';
const AUTO_BOTTOM: Record<BottomWant, { frac: number; min: number; max: number }> = {
  normal: { frac: 0.28, min: DEFAULT_SIZES.bottom, max: 280 },
  tall: { frac: 0.46, min: 310, max: 400 },
};

export const LIMITS: Record<keyof PaneSizes, { min: number; max: number }> = {
  left: { min: 160, max: 480 },
  right: { min: 220, max: 560 },
  bottom: { min: 96, max: 480 },
};

// What the editor column keeps when the bottom pane sizes itself: its toolbar, tabs and a few lines of code.
const AUTO_EDITOR_H = 260;

// Grid geometry shared with IdeShell: gutter between panes, the smallest the editor may get, the shell's padding.
export const SPLIT = 14;
export const MIN_CENTER_W = 280;
export const MIN_CENTER_H = 160;
export const PAD_X = 30;
export const PAD_Y = 30;

const KEY = 'learning.ide.panes.v1';

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

function defaultStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export function clampSize(pane: keyof PaneSizes, v: number): number {
  const { min, max } = LIMITS[pane];
  return Math.round(Math.max(min, Math.min(max, v)));
}

/**
 * The height the bottom pane opens at while the user hasn't chosen one: a share of the shell, within a range per want,
 * but never so tall that the editor above loses its toolbar, tabs and a few lines of code (a boss fight's arena leaves the
 * workspace only about 520 px in a 800 px window; there the console is short and scrolls rather than hiding the code).
 */
export function autoBottom(shellHeight: number, want: BottomWant = 'normal'): number {
  const { frac, min, max } = AUTO_BOTTOM[want];
  if (!shellHeight) return min; // not measured yet
  const wanted = Math.max(min, Math.min(max, shellHeight * frac));
  const room = shellHeight - PAD_Y - SPLIT - AUTO_EDITOR_H;
  return Math.round(Math.max(LIMITS.bottom.min, Math.min(wanted, room)));
}

export interface Layout {
  sizes: PaneSizes;
  /** True while the bottom height is the automatic one (the user never dragged it), so it follows the window. */
  bottomAuto: boolean;
}

export function loadLayout(storage: Storage | undefined = defaultStorage()): Layout {
  const fresh = (): Layout => ({ sizes: { ...DEFAULT_SIZES }, bottomAuto: true });
  try {
    const raw = storage?.getItem(KEY);
    if (!raw) return fresh();
    const parsed = JSON.parse(raw) as Partial<Record<keyof PaneSizes | 'bottomAuto', unknown>>;
    const out = { ...DEFAULT_SIZES };
    for (const pane of Object.keys(DEFAULT_SIZES) as (keyof PaneSizes)[]) {
      const v = parsed[pane];
      if (typeof v === 'number' && Number.isFinite(v)) out[pane] = clampSize(pane, v);
    }
    // Sizes saved before the flag existed: the old default (180) was written on every first visit, so it was never a
    // choice; any other bottom height was dragged.
    const bottomAuto = typeof parsed.bottomAuto === 'boolean' ? parsed.bottomAuto : out.bottom === DEFAULT_SIZES.bottom;
    return { sizes: out, bottomAuto };
  } catch {
    return fresh();
  }
}

export function loadSizes(storage: Storage | undefined = defaultStorage()): PaneSizes {
  return loadLayout(storage).sizes;
}

/** `bottomAuto`: the bottom height was never chosen, so it is left out of the saved sizes and stays automatic. */
export function saveSizes(sizes: PaneSizes, storage: Storage | undefined = defaultStorage(), bottomAuto = false): void {
  try {
    const { left, right, bottom } = sizes;
    storage?.setItem(KEY, JSON.stringify(bottomAuto ? { left, right, bottomAuto } : { left, right, bottom, bottomAuto }));
  } catch {
    // Not persisting is acceptable; the layout still works for this session.
  }
}

export interface Fit {
  /** What the grid uses: the wanted sizes, shrunk to what the window can hold. */
  sizes: PaneSizes;
  /** The most each pane may grow to right now (for the splitters). */
  max: PaneSizes;
}

/**
 * Fits the sizes the user wants into a shell of this size. Only the result is shrunk, never the wanted sizes, so
 * a visit in a small window doesn't change the saved layout. A 0 width or height means "not measured yet".
 * The left pane yields first, then the right; the editor keeps MIN_CENTER_W × MIN_CENTER_H.
 */
export function fitSizes(wanted: PaneSizes, shell: { width: number; height: number }): Fit {
  const roomW = shell.width ? shell.width - PAD_X - 2 * SPLIT - MIN_CENTER_W : Infinity;
  const roomH = shell.height ? shell.height - PAD_Y - SPLIT - MIN_CENTER_H : Infinity;
  const cap = (pane: keyof PaneSizes, room: number) => Math.max(LIMITS[pane].min, Math.min(LIMITS[pane].max, room));
  const fit = (pane: keyof PaneSizes, v: number, room: number) => Math.round(Math.max(LIMITS[pane].min, Math.min(v, cap(pane, room))));

  const right = fit('right', wanted.right, roomW - LIMITS.left.min);
  const left = fit('left', wanted.left, roomW - right);
  const bottom = fit('bottom', wanted.bottom, roomH);
  return {
    sizes: { left, right, bottom },
    max: { left: cap('left', roomW - right), right: cap('right', roomW - left), bottom: cap('bottom', roomH) },
  };
}
