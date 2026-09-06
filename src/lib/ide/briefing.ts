// Which repo briefings this browser has already shown. Per-browser convenience, so localStorage (try/catch; missing
// or broken data means "not seen yet", which only shows the briefing once more).

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

const KEY = 'inkling.briefings.seen.v1';

function defaultStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

function read(storage: Storage | undefined): string[] {
  try {
    const v = JSON.parse(storage?.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function briefingSeen(repoId: string, storage: Storage | undefined = defaultStorage()): boolean {
  return read(storage).includes(repoId);
}

export function markBriefingSeen(repoId: string, storage: Storage | undefined = defaultStorage()) {
  const seen = read(storage);
  if (seen.includes(repoId)) return;
  try {
    storage?.setItem(KEY, JSON.stringify([...seen, repoId]));
  } catch {
    // storage full or blocked: the briefing shows again next time
  }
}
