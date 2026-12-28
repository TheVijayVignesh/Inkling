// The progress snapshot: everything worth keeping from this browser as one JSON document. The client builds it
// (backup.ts), the backup server stores it (proxy/progress.ts) and both validate it with this module, which has no
// imports so Node can load it as it is.
export const SNAPSHOT_SCHEMA = 1;

/** Stores whose rows carry a numeric `id` (kept on restore, so references between rows survive). */
export const ID_STORES = ['attempts', 'events', 'pins', 'bossRuns', 'purchases'] as const;
export const STORE_NAMES = [...ID_STORES, 'wardrobe'] as const;
export type SnapshotStore = (typeof STORE_NAMES)[number];

/** The learning state and preferences. Pane sizes, IDE sessions, arena collapse and the dev unlock stay out. */
export const LOCAL_KEYS = [
  'inkling-track',
  'inkling.palette.v1',
  'inkling.mode.v1',
  'inkling.sound.v1',
  'inkling.lessonSteps.v1',
  'inkling.briefings.seen.v1',
] as const;

export interface Snapshot {
  schema: typeof SNAPSHOT_SCHEMA;
  createdAt: number;
  origin: string;
  /** Rows of each store. The wardrobe store has a string key, so its rows are `{ key, value }`. */
  stores: Record<(typeof ID_STORES)[number], object[]> & { wardrobe: { key: string; value: unknown }[] };
  local: Record<string, string>;
}

export interface SnapshotCounts {
  answers: number;
  events: number;
  bossRuns: number;
  purchases: number;
}

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Returns the snapshot when it has the right shape; throws a sentence saying what is wrong otherwise. */
export function validateSnapshot(x: unknown): Snapshot {
  if (!isObject(x)) throw new Error('not a progress snapshot');
  if (x.schema !== SNAPSHOT_SCHEMA) throw new Error(`unsupported snapshot version ${String(x.schema)}`);
  if (typeof x.createdAt !== 'number' || !Number.isFinite(x.createdAt)) throw new Error('snapshot has no creation time');
  if (typeof x.origin !== 'string') throw new Error('snapshot has no origin');
  if (!isObject(x.stores)) throw new Error('snapshot has no stores');
  for (const name of Object.keys(x.stores)) if (!(STORE_NAMES as readonly string[]).includes(name)) throw new Error(`unknown store "${name}"`);
  for (const name of STORE_NAMES) {
    const rows = x.stores[name];
    if (!Array.isArray(rows)) throw new Error(`store "${name}" must be a list`);
    const seen = new Set<unknown>();
    for (const row of rows) {
      if (!isObject(row)) throw new Error(`store "${name}" has a row that is not an object`);
      if (name === 'wardrobe' ? typeof row.key !== 'string' : !Number.isInteger(row.id)) throw new Error(`store "${name}" has a row without its ${name === 'wardrobe' ? 'key' : 'id'}`);
      const key = name === 'wardrobe' ? row.key : row.id;
      if (seen.has(key)) throw new Error(`store "${name}" has a duplicate key`);
      seen.add(key);
    }
  }
  if (!isObject(x.local) || Object.values(x.local).some((v) => typeof v !== 'string')) throw new Error('snapshot.local must map keys to text');
  return x as unknown as Snapshot;
}

export function snapshotCounts(s: Pick<Snapshot, 'stores'>): SnapshotCounts {
  return { answers: s.stores.attempts.length, events: s.stores.events.length, bossRuns: s.stores.bossRuns.length, purchases: s.stores.purchases.length };
}

/** JSON with sorted keys, so equal content always gives equal text (hashing, comparing). */
export function canonicalJson(x: unknown): string {
  return JSON.stringify(x, (_k, v) => (isObject(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : v));
}
