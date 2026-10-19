// The progress backup server: the SQLite store (put, latest, list, get, dedupe, pruning, validation) and its HTTP routes.
import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { loadConfig } from '../../proxy/config.ts';
import { KEEP_NEWEST, ProgressStore } from '../../proxy/progress.ts';
import { createProxy } from '../../proxy/server.ts';
import type { Snapshot } from '../../src/lib/store/snapshot.ts';

const DAY = 86_400_000;
const dirs: string[] = [];
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), 'inkling-progress-'));
  dirs.push(d);
  return d;
};
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

/** A snapshot with `n` answers (different `n`, different content). */
function snap(n: number, over: Partial<Snapshot> = {}): Snapshot {
  return {
    schema: 1,
    createdAt: 1,
    origin: 'http://localhost:5180',
    stores: {
      attempts: Array.from({ length: n }, (_, i) => ({ id: i + 1, questionId: 'js-s1-a', score: 1 })),
      events: [],
      pins: [],
      bossRuns: [],
      purchases: [],
      wardrobe: [],
    },
    local: { 'inkling-track': 'js' },
    ...over,
  };
}

describe('ProgressStore', () => {
  it('stores snapshots and returns the latest, the list (newest first) and one by id', () => {
    let t = 1000;
    const store = new ProgressStore(join(tmp(), 'p.sqlite'), () => t);
    expect(store.latest()).toBeNull();
    const a = store.put(snap(1));
    t = 2000;
    const b = store.put(snap(2, { origin: 'http://localhost:5181' }));
    expect(a).toEqual({ id: 1, createdAt: 1000, deduped: false });
    expect(b.id).toBe(2);
    expect(store.latest()!.stores.attempts).toHaveLength(2);
    expect(store.get(1)!.stores.attempts).toHaveLength(1);
    expect(store.get(99)).toBeNull();
    expect(store.list()).toEqual([
      { id: 2, createdAt: 2000, origin: 'http://localhost:5181', counts: { answers: 2, events: 0, bossRuns: 0, purchases: 0 } },
      { id: 1, createdAt: 1000, origin: 'http://localhost:5180', counts: { answers: 1, events: 0, bossRuns: 0, purchases: 0 } },
    ]);
    store.close();
  });

  it('keeps data between opens of the same file (and creates its folder)', () => {
    const path = join(tmp(), 'nested', 'dir', 'p.sqlite');
    const first = new ProgressStore(path);
    first.put(snap(3));
    first.close();
    const second = new ProgressStore(path);
    expect(second.latest()!.stores.attempts).toHaveLength(3);
    second.close();
  });

  it('does not add a row for the same content as the latest snapshot (time and origin do not matter)', () => {
    const store = new ProgressStore(':memory:', () => 5);
    const a = store.put(snap(2));
    const b = store.put(snap(2, { createdAt: 99, origin: 'http://elsewhere' }));
    expect(b).toEqual({ id: a.id, createdAt: 5, deduped: true });
    expect(store.list()).toHaveLength(1);
    store.put(snap(3));
    const c = store.put(snap(2)); // same as an older one, but not the latest: a new row
    expect(c.deduped).toBe(false);
    expect(store.list()).toHaveLength(3);
  });

  it('prunes to the newest 50 plus the newest of each of the last 60 local days', () => {
    // Noon, so a day's snapshots stay on one local day.
    const day0 = new Date(2026, 5, 1, 12).getTime();
    let t = day0;
    const store = new ProgressStore(':memory:', () => t);
    // 3 snapshots a day for 70 days.
    let n = 0;
    for (let d = 0; d < 70; d++)
      for (let k = 0; k < 3; k++) {
        t = day0 + d * DAY + k * 3_600_000;
        store.put(snap(++n));
      }
    const list = store.list();
    const ids = new Set(list.map((l) => l.id));
    // The newest 50 are 16 full days and 2 snapshots of the day before.
    for (let id = n - KEEP_NEWEST + 1; id <= n; id++) expect(ids.has(id)).toBe(true);
    // The newest snapshot of each of the last 60 days survives (the 3rd of each day); older days are gone.
    const last = (d: number) => d * 3 + 3;
    for (let d = 10; d < 70; d++) expect(ids.has(last(d))).toBe(true);
    expect(ids.has(last(5))).toBe(false);
    expect(ids.has(1)).toBe(false);
    // Nothing else: 60 days' newest + the rest of the newest 50.
    expect(list.length).toBeLessThan(KEEP_NEWEST + 60);
    expect(list.length).toBeGreaterThanOrEqual(60);
  });

  it('rejects snapshots of the wrong shape and stores nothing for them', () => {
    const store = new ProgressStore(':memory:');
    const bad: [unknown, RegExp][] = [
      [null, /not a progress snapshot/],
      [{ ...snap(1), schema: 2 }, /version/],
      [{ ...snap(1), stores: { ...snap(1).stores, hacks: [] } }, /unknown store "hacks"/],
      [{ ...snap(1), stores: { ...snap(1).stores, attempts: 'x' } }, /must be a list/],
      [{ ...snap(1), stores: { ...snap(1).stores, attempts: [{ questionId: 'q' }] } }, /without its id/],
      [{ ...snap(1), stores: { ...snap(1).stores, wardrobe: [{ id: 1 }] } }, /without its key/],
      [{ ...snap(1), local: { a: 1 } }, /local/],
    ];
    for (const [body, message] of bad) expect(() => store.put(body)).toThrow(message);
    expect(store.list()).toEqual([]);
  });
});

describe('/api/progress', () => {
  let server: Server | null = null;
  afterEach(() => server?.close());

  async function start(env: Record<string, string> = {}, progressDb: string | null = join(tmp(), 'p.sqlite')) {
    const proxy = createProxy({ config: loadConfig(join(__dirname, '../../proxy/config.json')), env, dataDir: null, contentDir: join(__dirname, '../fixtures/content'), progressDb: progressDb ?? undefined });
    server = await proxy.listen(0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/progress`;
    const put = (body: string | object) =>
      fetch(base, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
    return { base, put };
  }

  it('PUT stores, GET latest / list / :id read back, and 204 when empty', async () => {
    const { base, put } = await start();
    expect((await fetch(`${base}/latest`)).status).toBe(204);
    expect(await (await fetch(`${base}/list`)).json()).toEqual([]);
    const first = (await (await put(snap(1))).json()) as { id: number; createdAt: number; deduped: boolean };
    expect(first).toMatchObject({ id: 1, deduped: false });
    expect(await (await put(snap(1))).json()).toMatchObject({ id: 1, deduped: true });
    await put(snap(2));
    expect(((await (await fetch(`${base}/latest`)).json()) as Snapshot).stores.attempts).toHaveLength(2);
    expect(((await (await fetch(`${base}/1`)).json()) as Snapshot).stores.attempts).toHaveLength(1);
    expect(((await (await fetch(`${base}/list`)).json()) as { id: number }[]).map((x) => x.id)).toEqual([2, 1]);
    expect((await fetch(`${base}/9`)).status).toBe(404);
    expect((await fetch(`${base}/nope`)).status).toBe(404);
  });

  it('answers 400 for bad JSON or shape, 415 without JSON, and 413 past ~25 MB', async () => {
    const { base, put } = await start();
    expect((await put('{nope')).status).toBe(400);
    const wrong = await put({ schema: 1 });
    expect(wrong.status).toBe(400);
    expect(await wrong.json()).toEqual({ error: expect.stringContaining('creation time') });
    expect((await fetch(base, { method: 'PUT', headers: { 'Content-Type': 'text/plain' }, body: '{}' })).status).toBe(415);
    // A big snapshot below the limit is fine; one above is refused.
    const big = snap(1);
    big.stores.events = [{ id: 1, pad: 'x'.repeat(10 * 1024 * 1024) }];
    expect((await put(big)).status).toBe(200);
    big.stores.events = [{ id: 1, pad: 'x'.repeat(26 * 1024 * 1024) }];
    const res = await put(big).catch(() => null); // null: the server closed the socket as it refused
    expect(res?.status ?? 413).toBe(413);
  });

  it('is off without a database, and DELETE (forget all) only exists when the test switch is set', async () => {
    expect((await (await start({}, null)).put(snap(1))).status).toBe(503);
    const plain = await start();
    await plain.put(snap(1));
    expect((await fetch(plain.base, { method: 'DELETE' })).status).toBe(404);
    const test = await start({ INKLING_PROGRESS_TEST_RESET: '1' });
    await test.put(snap(1));
    expect((await fetch(test.base, { method: 'DELETE' })).status).toBe(200);
    expect((await fetch(`${test.base}/latest`)).status).toBe(204);
  });
});
