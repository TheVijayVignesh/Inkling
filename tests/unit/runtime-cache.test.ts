// The downloaded-runtime caches Settings lists and clears: sizes per runtime, clearing only the two runtime prefixes,
// and Cache Storage that is missing or throws. Cache Storage is a small in-memory fake (the node environment has none).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearRuntimeCaches, formatBytes, isRuntimeStored, listRuntimeCaches, type CacheStorageLike } from '../../src/lib/runner/runtimeCache';

type Entries = Record<string, Record<string, Response>>;

function fakeCaches(entries: Entries): CacheStorageLike & { names(): string[] } {
  const store = new Map(Object.entries(entries).map(([name, files]) => [name, new Map(Object.entries(files))]));
  const cacheFor = (files: Map<string, Response>) =>
    ({
      keys: async () => [...files.keys()].map((u) => new Request(u)),
      match: async (req: RequestInfo | URL) => files.get(typeof req === 'string' ? req : req instanceof URL ? req.href : req.url)?.clone(),
    }) as unknown as Cache;
  return {
    keys: async () => [...store.keys()],
    open: async (name: string) => {
      if (!store.has(name)) store.set(name, new Map());
      return cacheFor(store.get(name)!);
    },
    delete: async (name: string) => store.delete(name),
    names: () => [...store.keys()],
  };
}

const sized = (n: number, extra: Record<string, string> = {}) => new Response('x', { headers: { 'content-length': String(n), ...extra } });
const PY = 'inkling-pyodide:http://localhost/pyodide/';
const CC = 'inkling-clang:http://localhost/clang/';
const py = { [`${PY.slice(16)}pyodide.asm.wasm`]: sized(10_000_000), [`${PY.slice(16)}python_stdlib.zip`]: sized(2_000_000) };
const cc = { 'http://localhost/clang/bundle.wasm': sized(100 * 1024 * 1024) };

afterEach(() => vi.unstubAllGlobals());

describe('listRuntimeCaches', () => {
  it('reports both runtimes with their summed sizes', async () => {
    const r = await listRuntimeCaches(fakeCaches({ [PY]: py, [CC]: cc }));
    expect(r.available).toBe(true);
    expect(r.runtimes).toEqual([
      { id: 'python', label: 'Python', stored: true, bytes: 12_000_000 },
      { id: 'clang', label: 'C and C++ compiler', stored: true, bytes: 100 * 1024 * 1024 },
    ]);
  });

  it('reports one runtime stored and the other not', async () => {
    const r = await listRuntimeCaches(fakeCaches({ [CC]: cc, 'other-app': { 'http://x/a': sized(5) } }));
    expect(r.runtimes.map((x) => [x.id, x.stored, x.bytes])).toEqual([
      ['python', false, 0],
      ['clang', true, 100 * 1024 * 1024],
    ]);
  });

  it('reports nothing stored when neither is cached (an opened but empty cache counts as nothing)', async () => {
    const r = await listRuntimeCaches(fakeCaches({ [PY]: {} }));
    expect(r.available).toBe(true);
    expect(r.runtimes.every((x) => !x.stored && x.bytes === 0)).toBe(true);
  });

  it('sums across every base of one runtime and reports an unreadable size as unknown', async () => {
    const r = await listRuntimeCaches(
      fakeCaches({ [CC]: cc, 'inkling-clang:http://other/': { 'http://other/a': new Response('x', { headers: { 'content-encoding': 'gzip', 'content-length': '3' } }) } }),
    );
    expect(r.runtimes[1]).toMatchObject({ stored: true, bytes: null });
  });

  it('uses the global caches when none is passed, and reports unavailable when it is missing', async () => {
    vi.stubGlobal('caches', fakeCaches({ [PY]: py }));
    expect((await listRuntimeCaches()).runtimes[0].stored).toBe(true);
    vi.stubGlobal('caches', undefined);
    const r = await listRuntimeCaches();
    expect(r.available).toBe(false);
    expect(r.runtimes.every((x) => !x.stored)).toBe(true);
  });

  it('never throws when storage throws', async () => {
    const broken = { keys: () => Promise.reject(new Error('SecurityError')), open: () => Promise.reject(new Error('no')), delete: () => Promise.reject(new Error('no')) };
    const r = await listRuntimeCaches(broken);
    expect(r.available).toBe(false);
    expect(r.runtimes.every((x) => !x.stored)).toBe(true);
    const openFails = { ...fakeCaches({ [PY]: py }), open: () => Promise.reject(new Error('quota')) };
    expect((await listRuntimeCaches(openFails)).available).toBe(false);
  });
});

describe('clearRuntimeCaches', () => {
  it('removes only the two runtime prefixes and leaves other caches', async () => {
    const s = fakeCaches({ [PY]: py, [CC]: cc, 'inkling-clang:http://other/': {}, 'workbox-precache': {}, 'inkling-other': {} });
    expect(await clearRuntimeCaches(s)).toBe(3);
    expect(s.names()).toEqual(['workbox-precache', 'inkling-other']);
    expect((await listRuntimeCaches(s)).runtimes.every((x) => !x.stored)).toBe(true);
  });

  it('returns 0 when there is nothing to clear', async () => {
    expect(await clearRuntimeCaches(fakeCaches({ 'other-app': {} }))).toBe(0);
  });

  it('returns 0 and does not throw when storage is missing or throws', async () => {
    vi.stubGlobal('caches', undefined);
    expect(await clearRuntimeCaches()).toBe(0);
    expect(await clearRuntimeCaches(null)).toBe(0);
    const broken = { keys: () => Promise.reject(new Error('SecurityError')), open: () => Promise.reject(new Error('no')), delete: () => Promise.reject(new Error('no')) };
    expect(await clearRuntimeCaches(broken)).toBe(0);
    const deleteFails = { ...fakeCaches({ [PY]: py, [CC]: cc }), delete: (n: string) => (n === PY ? Promise.reject(new Error('busy')) : Promise.resolve(true)) };
    expect(await clearRuntimeCaches(deleteFails)).toBe(1);
  });
});

describe('formatBytes', () => {
  it('writes human sizes', () => {
    expect(formatBytes(null)).toBe('size unknown');
    expect(formatBytes(1)).toBe('1 byte');
    expect(formatBytes(512)).toBe('512 bytes');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(12_000_000)).toBe('11 MB');
    expect(formatBytes(98 * 1024 * 1024)).toBe('98 MB');
    expect(formatBytes(3 * 1024 ** 3)).toBe('3 GB');
  });
});

describe('isRuntimeStored', () => {
  it('is true only for a runtime with something in its cache', async () => {
    const storage = fakeCaches({ [PY]: py, [CC]: {} });
    expect(await isRuntimeStored('python', storage)).toBe(true);
    expect(await isRuntimeStored('clang', storage)).toBe(false);
  });

  it('is false with no Cache Storage or when it throws', async () => {
    expect(await isRuntimeStored('python', null)).toBe(false);
    const broken = { keys: async () => { throw new Error('blocked'); } } as unknown as CacheStorageLike;
    expect(await isRuntimeStored('python', broken)).toBe(false);
  });
});
