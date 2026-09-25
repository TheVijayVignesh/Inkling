// IDE pane sizes (px), remembered per browser. Storage may be missing or throw
// (private mode, blocked site data), so every access falls back to defaults.

export interface PaneSizes {
  left: number;
  right: number;
  bottom: number;
}

export const DEFAULT_SIZES: PaneSizes = { left: 240, right: 320, bottom: 180 };

export const LIMITS: Record<keyof PaneSizes, { min: number; max: number }> = {
  left: { min: 160, max: 480 },
  right: { min: 220, max: 560 },
  bottom: { min: 96, max: 480 },
};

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

export function loadSizes(storage: Storage | undefined = defaultStorage()): PaneSizes {
  try {
    const raw = storage?.getItem(KEY);
    if (!raw) return { ...DEFAULT_SIZES };
    const parsed = JSON.parse(raw) as Partial<Record<keyof PaneSizes, unknown>>;
    const out = { ...DEFAULT_SIZES };
    for (const pane of Object.keys(DEFAULT_SIZES) as (keyof PaneSizes)[]) {
      const v = parsed[pane];
      if (typeof v === 'number' && Number.isFinite(v)) out[pane] = clampSize(pane, v);
    }
    return out;
  } catch {
    return { ...DEFAULT_SIZES };
  }
}

export function saveSizes(sizes: PaneSizes, storage: Storage | undefined = defaultStorage()): void {
  try {
    storage?.setItem(KEY, JSON.stringify(sizes));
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
