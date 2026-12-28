// The progress backup store: snapshots of the learner's browser data (src/lib/store/snapshot.ts) in a SQLite file
// outside the repo, so they survive rebuilds, `git clean` and worktrees. The file is INKLING_PROGRESS_DB, by default
// ~/.inkling/progress.sqlite. Identical consecutive snapshots are stored once; old ones are pruned.
import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { canonicalJson, snapshotCounts, validateSnapshot, type Snapshot, type SnapshotCounts } from '../src/lib/store/snapshot.ts';

export const KEEP_NEWEST = 50;
export const KEEP_DAYS = 60;
const DAY = 86_400_000;

export interface SnapshotInfo {
  id: number;
  createdAt: number;
  origin: string;
  counts: SnapshotCounts;
}

export class InvalidSnapshot extends Error {}

export class ProgressStore {
  private db: DatabaseSync;
  private now: () => number;

  constructor(path: string, now: () => number = Date.now) {
    this.now = now;
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec('PRAGMA busy_timeout = 5000');
    this.db.exec('PRAGMA journal_mode = WAL');
    this.db.exec(
      'CREATE TABLE IF NOT EXISTS snapshots (id INTEGER PRIMARY KEY, created_at INTEGER, origin TEXT, hash TEXT, counts TEXT, data TEXT)',
    );
  }

  /** Stores a snapshot (throws InvalidSnapshot). The same content as the latest one adds no row. */
  put(body: unknown): { id: number; createdAt: number; deduped: boolean } {
    let snap: Snapshot;
    try {
      snap = validateSnapshot(body);
    } catch (e) {
      throw new InvalidSnapshot((e as Error).message);
    }
    // The content only: when and where it was taken do not make it a different state.
    const hash = createHash('sha256').update(canonicalJson({ stores: snap.stores, local: snap.local })).digest('hex');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const last = this.db.prepare('SELECT id, created_at, hash FROM snapshots ORDER BY id DESC LIMIT 1').get() as
        | { id: number; created_at: number; hash: string }
        | undefined;
      if (last?.hash === hash) {
        this.db.exec('COMMIT');
        return { id: last.id, createdAt: last.created_at, deduped: true };
      }
      const createdAt = this.now();
      const r = this.db
        .prepare('INSERT INTO snapshots (created_at, origin, hash, counts, data) VALUES (?, ?, ?, ?, ?)')
        .run(createdAt, snap.origin, hash, JSON.stringify(snapshotCounts(snap)), JSON.stringify(snap));
      this.prune();
      this.db.exec('COMMIT');
      return { id: Number(r.lastInsertRowid), createdAt, deduped: false };
    } catch (e) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        /* transaction may already be rolled back */
      }
      throw e;
    }
  }

  latest(): Snapshot | null {
    const row = this.db.prepare('SELECT data FROM snapshots ORDER BY id DESC LIMIT 1').get() as { data: string } | undefined;
    return row ? (JSON.parse(row.data) as Snapshot) : null;
  }

  get(id: number): Snapshot | null {
    const row = this.db.prepare('SELECT data FROM snapshots WHERE id = ?').get(id) as { data: string } | undefined;
    return row ? (JSON.parse(row.data) as Snapshot) : null;
  }

  /** Newest first. */
  list(): SnapshotInfo[] {
    const rows = this.db.prepare('SELECT id, created_at, origin, counts FROM snapshots ORDER BY id DESC').all() as {
      id: number;
      created_at: number;
      origin: string;
      counts: string;
    }[];
    return rows.map((r) => ({ id: r.id, createdAt: r.created_at, origin: r.origin, counts: JSON.parse(r.counts) as SnapshotCounts }));
  }

  /** Test helper (gated by the server): forget everything. */
  clear() {
    this.db.exec('DELETE FROM snapshots');
  }

  close() {
    this.db.close();
  }

  /** Keeps the newest KEEP_NEWEST, plus the newest of each local day for KEEP_DAYS days. */
  private prune() {
    const rows = this.db.prepare('SELECT id, created_at FROM snapshots ORDER BY id DESC').all() as { id: number; created_at: number }[];
    const keep = new Set(rows.slice(0, KEEP_NEWEST).map((r) => r.id));
    const since = this.now() - KEEP_DAYS * DAY;
    const days = new Set<string>();
    for (const r of rows) {
      if (r.created_at < since) continue;
      const d = new Date(r.created_at);
      const day = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (!days.has(day)) {
        days.add(day);
        keep.add(r.id);
      }
    }
    const del = this.db.prepare('DELETE FROM snapshots WHERE id = ?');
    for (const r of rows) if (!keep.has(r.id)) del.run(r.id);
  }
}
