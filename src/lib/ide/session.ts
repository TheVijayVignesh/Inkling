// The Study's per-repo session: open tabs, active tab and each file's cursor/selection, restored after reload.
// Per-browser convenience, so localStorage (try/catch; missing or broken data falls back to a fresh session).

export interface Cursor {
  anchor: number; // document offsets
  head: number;
}

export interface StudySession {
  tabs: string[];
  active: string | null;
  cursors: Record<string, Cursor>;
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

const key = (repoId: string) => `inkling.study.v1.${repoId}`;

function defaultStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/** Load a session, dropping files that no longer exist and clamping cursors to file length. */
export function loadSession(
  repoId: string,
  files: Record<string, string>,
  storage: Storage | undefined = defaultStorage(),
): StudySession | null {
  try {
    const raw = storage?.getItem(key(repoId));
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<StudySession>;
    const tabs = Array.isArray(data.tabs) ? [...new Set(data.tabs.filter((f): f is string => typeof f === 'string' && f in files))] : [];
    const active = typeof data.active === 'string' && tabs.includes(data.active) ? data.active : (tabs[0] ?? null);
    const cursors: Record<string, Cursor> = {};
    for (const [file, c] of Object.entries(data.cursors ?? {})) {
      if (!(file in files) || !c || typeof c.anchor !== 'number' || typeof c.head !== 'number') continue;
      const len = files[file].length;
      const clamp = (n: number) => Math.max(0, Math.min(len, Math.floor(n)));
      cursors[file] = { anchor: clamp(c.anchor), head: clamp(c.head) };
    }
    return tabs.length ? { tabs, active, cursors } : null;
  } catch {
    return null;
  }
}

export function saveSession(repoId: string, session: StudySession, storage: Storage | undefined = defaultStorage()): void {
  try {
    storage?.setItem(key(repoId), JSON.stringify(session));
  } catch {
    // Not persisting is acceptable.
  }
}
