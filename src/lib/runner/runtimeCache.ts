// The downloaded runtimes kept in this browser's Cache Storage: the Python runtime (Pyodide, opened by py.worker.ts
// as `inkling-pyodide:<base>`) and the C and C++ compiler (one toolchain for both, opened by c.compiler.worker.ts as
// `inkling-clang:<base>`). Settings lists what is stored and clears it. SQL's runtime and the lesson repos sit in the
// browser's ordinary HTTP cache, which a page cannot clear, so they are not here.
//
// Cache Storage may be missing or may throw (a private window, blocked storage): nothing here throws to the caller;
// it reports "nothing stored" instead. Sizes come from each cached response's Content-Length header, which is cheap
// to read; when a response has none (or its body was compressed, so the header is not the stored size) the size is
// reported as unknown rather than read by loading the whole body.

export type RuntimeId = 'python' | 'clang';

/** One runtime's caches: what the learner sees, and the Cache Storage name prefix its workers open. */
export const RUNTIMES: readonly { id: RuntimeId; label: string; prefix: string }[] = [
  { id: 'python', label: 'Python', prefix: 'inkling-pyodide:' },
  { id: 'clang', label: 'C and C++ compiler', prefix: 'inkling-clang:' },
];

/** What is stored for one runtime. `bytes` is null when stored but the size cannot be read cheaply. */
export interface RuntimeCacheEntry {
  id: RuntimeId;
  label: string;
  stored: boolean;
  bytes: number | null;
}

/** What is stored for every runtime. `available` is false when Cache Storage is missing or refused. */
export interface RuntimeCacheReport {
  available: boolean;
  runtimes: RuntimeCacheEntry[];
}

/** The subset of CacheStorage used here, so tests can pass a small fake. */
export type CacheStorageLike = Pick<CacheStorage, 'keys' | 'open' | 'delete'>;

function defaultStorage(): CacheStorageLike | null {
  try {
    return typeof caches === 'undefined' ? null : caches;
  } catch {
    return null; // some browsers throw on merely reading `caches` when storage is blocked
  }
}

const nothing = (available: boolean): RuntimeCacheReport => ({
  available,
  runtimes: RUNTIMES.map(({ id, label }) => ({ id, label, stored: false, bytes: 0 })),
});

/** The stored size of one cached response, from its headers, or null when they do not say. */
function responseBytes(r: Response | undefined): number | null {
  if (!r) return null;
  const encoded = r.headers.get('content-encoding');
  if (encoded && encoded !== 'identity') return null;
  const n = Number(r.headers.get('content-length') ?? NaN);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Lists what each runtime has stored, with its size in bytes. Never throws. */
export async function listRuntimeCaches(storage: CacheStorageLike | null = defaultStorage()): Promise<RuntimeCacheReport> {
  if (!storage) return nothing(false);
  try {
    const names = await storage.keys();
    const runtimes: RuntimeCacheEntry[] = [];
    for (const { id, label, prefix } of RUNTIMES) {
      let stored = false;
      let bytes: number | null = 0;
      for (const name of names.filter((n) => n.startsWith(prefix))) {
        const cache = await storage.open(name);
        for (const req of await cache.keys()) {
          stored = true;
          const size = responseBytes(await cache.match(req));
          bytes = bytes === null || size === null ? null : bytes + size;
        }
      }
      runtimes.push({ id, label, stored, bytes: stored ? bytes : 0 });
    }
    return { available: true, runtimes };
  } catch {
    return nothing(false);
  }
}

/** Deletes every runtime cache (both prefixes, every base) and returns how many were removed. Never throws. */
export async function clearRuntimeCaches(storage: CacheStorageLike | null = defaultStorage()): Promise<number> {
  if (!storage) return 0;
  let removed = 0;
  try {
    const names = await storage.keys();
    for (const name of names) {
      if (!RUNTIMES.some((r) => name.startsWith(r.prefix))) continue;
      try {
        if (await storage.delete(name)) removed++;
      } catch {
        // one cache refused: the others still go
      }
    }
  } catch {
    // storage refused the listing: nothing could be removed
  }
  return removed;
}

/** A human size: "98 MB", "640 KB", "12 bytes", or "size unknown" for null. */
export function formatBytes(bytes: number | null): string {
  if (bytes === null) return 'size unknown';
  if (bytes < 1024) return `${bytes} byte${bytes === 1 ? '' : 's'}`;
  const units = ['KB', 'MB', 'GB'];
  let n = bytes / 1024;
  let u = 0;
  while (n >= 1024 && u < units.length - 1) {
    n /= 1024;
    u++;
  }
  return `${n < 10 ? n.toFixed(1).replace(/\.0$/, '') : Math.round(n)} ${units[u]}`;
}

/** Whether a runtime has anything stored (a cheap check: no sizes). Never throws; false when storage is missing. */
export async function isRuntimeStored(id: RuntimeId, storage: CacheStorageLike | null = defaultStorage()): Promise<boolean> {
  const rt = RUNTIMES.find((r) => r.id === id);
  if (!storage || !rt) return false;
  try {
    for (const name of (await storage.keys()).filter((n) => n.startsWith(rt.prefix))) {
      if ((await (await storage.open(name)).keys()).length > 0) return true;
    }
  } catch {
    // storage refused: report nothing stored
  }
  return false;
}
