// The browser's side of the progress backup: building a snapshot of everything in IndexedDB plus the whitelisted
// localStorage keys, replacing local data with a snapshot, and restoring on a browser that has nothing. Sending
// snapshots to the backup server and the status shown in Settings are in backup.svelte.ts.
import { emptyWardrobe } from '../avatar/wardrobe';
import { PROXY } from '../hosting';
import { ID_STORES, LOCAL_KEYS, SNAPSHOT_SCHEMA, canonicalJson, snapshotCounts, validateSnapshot, type Snapshot } from './snapshot';
import { notifyProgressChange, openProgressDB, type ProgressDB } from './db';

export type { Snapshot, SnapshotCounts } from './snapshot';

const E2E_OPT_IN = 'inkling.backup.e2e';
const RESTORED_FLAG = 'inkling.restored';
/** The longest start-up waits for the backup server before the app opens as it is. */
export const RESTORE_TIMEOUT_MS = 1500;

const storage = (): Storage | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

/**
 * Automated browsers (Playwright) neither back up nor restore, so tests that expect an empty start keep it; the backup
 * test opts in by setting this key. A build without the proxy (src/lib/hosting.ts) has no backup server at all.
 */
export function backupEnabled(): boolean {
  if (!PROXY) return false;
  return !(globalThis.navigator?.webdriver && storage()?.getItem(E2E_OPT_IN) !== '1');
}

export async function exportSnapshot(dbPromise?: Promise<ProgressDB>, now = Date.now()): Promise<Snapshot> {
  const db = await (dbPromise ?? openProgressDB());
  try {
    const tx = db.transaction([...ID_STORES, 'wardrobe']);
    const [attempts, events, pins, bossRuns, purchases, keys, values] = await Promise.all([
      tx.objectStore('attempts').getAll(),
      tx.objectStore('events').getAll(),
      tx.objectStore('pins').getAll(),
      tx.objectStore('bossRuns').getAll(),
      tx.objectStore('purchases').getAll(),
      tx.objectStore('wardrobe').getAllKeys(),
      tx.objectStore('wardrobe').getAll(),
    ]);
    const ls = storage();
    const local: Record<string, string> = {};
    for (const k of LOCAL_KEYS) {
      const v = ls?.getItem(k);
      if (v != null) local[k] = v;
    }
    return {
      schema: SNAPSHOT_SCHEMA,
      createdAt: now,
      origin: globalThis.location?.origin ?? '',
      stores: { attempts, events, pins, bossRuns, purchases, wardrobe: keys.map((key, i) => ({ key, value: values[i] })) },
      local,
    };
  } finally {
    if (!dbPromise) db.close();
  }
}

/** Nothing worth keeping: no answers, events, boss runs, purchases or pins, and a default wardrobe. */
export function isEmptySnapshot(s: Pick<Snapshot, 'stores'>): boolean {
  const { wardrobe, ...rest } = s.stores;
  const defaults = canonicalJson(emptyWardrobe());
  return Object.values(rest).every((rows) => !rows.length) && wardrobe.every((r) => canonicalJson({ ...emptyWardrobe(), ...(r.value as object) }) === defaults);
}

/** Cheaper than exporting everything: used on every start. */
export async function localIsEmpty(dbPromise?: Promise<ProgressDB>): Promise<boolean> {
  const db = await (dbPromise ?? openProgressDB());
  try {
    const counts = await Promise.all(ID_STORES.map((name) => db.count(name)));
    if (counts.some((n) => n > 0)) return false;
    const state = await db.get('wardrobe', 'state');
    return !state || canonicalJson({ ...emptyWardrobe(), ...state }) === canonicalJson(emptyWardrobe());
  } finally {
    if (!dbPromise) db.close();
  }
}

/**
 * Replaces every store with the snapshot's rows (ids kept) in one transaction, so a failure leaves the old data, then
 * the whitelisted localStorage keys. Theme and track are read at start-up, so callers reload afterwards.
 */
export async function importSnapshot(snapshot: Snapshot, dbPromise?: Promise<ProgressDB>): Promise<void> {
  const snap = validateSnapshot(snapshot);
  const db = await (dbPromise ?? openProgressDB());
  try {
    const tx = db.transaction([...ID_STORES, 'wardrobe'], 'readwrite');
    const done: Promise<unknown>[] = [tx.done];
    try {
      for (const name of ID_STORES) {
        const store = tx.objectStore(name);
        done.push(store.clear());
        for (const row of snap.stores[name]) done.push(store.put(row as never));
      }
      const wardrobe = tx.objectStore('wardrobe');
      done.push(wardrobe.clear());
      for (const row of snap.stores.wardrobe) done.push(wardrobe.put(row.value as never, row.key as string));
      await Promise.all(done);
    } catch (error) {
      // A synchronous put error can leave earlier clears queued in a live transaction.
      try {
        tx.abort();
      } catch {
        // IndexedDB may have already aborted the transaction.
      }
      await Promise.allSettled(done);
      throw error;
    }
  } finally {
    if (!dbPromise) db.close();
  }
  const ls = storage();
  for (const k of LOCAL_KEYS) {
    try {
      if (k in snap.local) ls?.setItem(k, snap.local[k]);
      else ls?.removeItem(k);
    } catch {
      /* a preference that cannot be saved: fine */
    }
  }
  notifyProgressChange();
}

/** "3 minutes ago", "2 hours ago", "yesterday"... */
export function ago(then: number, now = Date.now()): string {
  const m = Math.max(0, Math.round((now - then) / 60_000));
  if (m < 1) return 'just now';
  if (m < 60) return `${m} minute${m === 1 ? '' : 's'} ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

/**
 * Start-up: when this browser has nothing and the backup server has a snapshot with something, imports it and returns
 * it. A missing or slow server (answer within RESTORE_TIMEOUT_MS) just means the app starts as it is.
 */
export async function restoreOnStart(o: { fetch?: typeof fetch; db?: Promise<ProgressDB>; timeoutMs?: number } = {}): Promise<Snapshot | null> {
  if (!backupEnabled()) return null;
  let connection: ProgressDB | undefined;
  try {
    const db = o.db ?? openProgressDB();
    connection = await db;
    if (!(await localIsEmpty(db))) return null;
    const res = await (o.fetch ?? fetch)('/api/progress/latest', { signal: AbortSignal.timeout(o.timeoutMs ?? RESTORE_TIMEOUT_MS) });
    if (res.status !== 200) return null;
    const snap = validateSnapshot(await res.json());
    if (isEmptySnapshot(snap)) return null;
    await importSnapshot(snap, db);
    return snap;
  } catch {
    return null; // unreachable, too slow, or not a snapshot
  } finally {
    if (!o.db) connection?.close();
  }
}

/** Remembers a restore across the reload that follows it, for the toast. */
export function rememberRestore(snap: Snapshot) {
  try {
    sessionStorage.setItem(RESTORED_FLAG, JSON.stringify({ at: snap.createdAt, answers: snapshotCounts(snap).answers }));
  } catch {
    /* no toast: fine */
  }
}

/** The toast text for a restore that just happened (once), or null (also when the backup held no answers). */
export function takeRestoreMessage(now = Date.now()): string | null {
  try {
    const raw = sessionStorage.getItem(RESTORED_FLAG);
    if (!raw) return null;
    sessionStorage.removeItem(RESTORED_FLAG);
    const { at, answers } = JSON.parse(raw) as { at: number; answers: number };
    // A backup with no answers restored nothing worth telling (the design record, section 4).
    if (!(answers > 0)) return null;
    return `Restored ${answers} answer${answers === 1 ? '' : 's'} from your backup of ${ago(at, now)}.`;
  } catch {
    return null;
  }
}
