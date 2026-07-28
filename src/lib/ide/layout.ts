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
