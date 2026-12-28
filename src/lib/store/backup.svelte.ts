// Automatic backup to the local server (proxy/progress.ts) and the status Settings shows. Any change to the stored
// data (onDataChange) is sent about 3 s later; a failed send is retried with growing pauses and the next success
// carries everything. An empty snapshot is never sent by itself, so a fresh browser cannot overwrite a good backup.
import { exportSnapshot, importSnapshot, isEmptySnapshot, backupEnabled, ago, rememberRestore } from './backup';
import { onDataChange } from './db';
import { PROXY } from '../hosting';
import { validateSnapshot, type Snapshot, type SnapshotCounts } from './snapshot';

export const DEBOUNCE_MS = 3000;
export const STARTUP_MS = 2000;
const RETRY_MS = 5000;
const RETRY_MAX_MS = 60_000;
const REQUEST_MS = 10_000;

export type BackupStatus = 'ok' | 'offline' | 'error' | 'idle';
export interface RestorePoint {
  id: number;
  createdAt: number;
  origin: string;
  counts: SnapshotCounts;
}

class Unreachable extends Error {}

export interface BackupDeps {
  fetch: typeof fetch;
  snapshot: () => Promise<Snapshot>;
  now: () => number;
  /** Replaces the local data with a snapshot. */
  replace: (snap: Snapshot) => Promise<void>;
}

export class BackupState {
  state = $state<BackupStatus>('idle');
  lastBackupAt = $state<number | null>(null);
  lastError = $state<string | null>(null);
  points = $state.raw<RestorePoint[]>([]);
  private started = false;
  private dirty = false;
  private running = false;
  private inflight: Promise<boolean> | null = null;
  private failures = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private deps: BackupDeps = { fetch: (...a) => fetch(...a), snapshot: () => exportSnapshot(), now: Date.now, replace: (s) => importSnapshot(s) },
  ) {}

  /** Starts watching for changes and backs up once soon (the app calls this once). Returns a function that stops it. */
  start(): () => void {
    if (this.started || !backupEnabled()) return () => {};
    this.started = true;
    const off = onDataChange(() => this.schedule());
    this.schedule(STARTUP_MS);
    // Asks the browser not to evict this site's data under storage pressure; best effort.
    void globalThis.navigator?.storage?.persist?.().catch(() => {});
    return () => {
      off();
      clearTimeout(this.timer);
      this.started = false;
    };
  }

  private schedule(ms = DEBOUNCE_MS) {
    this.dirty = true;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.run(), ms);
  }

  /** Sends a snapshot now. `force` also sends an empty one (the button). Returns whether the server has it. */
  async run(force = false): Promise<boolean> {
    if (this.running) {
      this.dirty = true;
      return false;
    }
    this.running = true;
    this.dirty = false;
    const p: Promise<boolean> = (async () => {
      try {
        const snap = await this.deps.snapshot();
        if (!force && isEmptySnapshot(snap)) return false;
        await this.send(snap);
        this.failures = 0;
        this.state = 'ok';
        this.lastBackupAt = this.deps.now();
        this.lastError = null;
        return true;
      } catch (e) {
        this.dirty = true;
        this.failures++;
        this.state = e instanceof Unreachable ? 'offline' : 'error';
        this.lastError = e instanceof Error ? e.message : String(e);
        return false;
      } finally {
        this.running = false;
        this.inflight = null;
        if (this.dirty) this.schedule(this.failures ? Math.min(RETRY_MAX_MS, RETRY_MS * 2 ** (this.failures - 1)) : DEBOUNCE_MS);
      }
    })();
    this.inflight = p;
    return p;
  }

  private async request(path: string, init?: RequestInit): Promise<Response> {
    // A build without the proxy (src/lib/hosting.ts) never calls it.
    if (!PROXY) throw new Unreachable('No backup server in this hosted version');
    let res: Response;
    try {
      res = await this.deps.fetch(path, { ...init, signal: AbortSignal.timeout(REQUEST_MS) });
    } catch {
      throw new Unreachable('Backup server not reachable');
    }
    // No proxy behind the page (a static server answers with the page or a gateway error).
    if ([404, 502, 503, 504].includes(res.status) || (res.ok && res.status !== 204 && !(res.headers.get('content-type') ?? '').includes('json')))
      throw new Unreachable('Backup server not reachable');
    if (!res.ok) throw new Error(`Backup failed (${res.status})`);
    return res;
  }

  private async send(snap: Snapshot) {
    await this.request('/api/progress', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(snap) });
  }

  /** The restore points, newest first (also fills `state` when the server cannot be reached). */
  async refreshPoints() {
    try {
      this.points = (await (await this.request('/api/progress/list')).json()) as RestorePoint[];
    } catch (e) {
      this.points = [];
      if (e instanceof Unreachable) {
        this.state = 'offline';
        this.lastError = e.message;
      }
    }
  }

  async fetchPoint(id: number): Promise<Snapshot> {
    return validateSnapshot(await (await this.request(`/api/progress/${id}`)).json());
  }

  /**
   * Replaces this browser's progress with a snapshot, after backing up the current progress (nothing is replaced if
   * that fails). The caller reloads the page afterwards so the theme, track and every screen start from it.
   */
  async restore(snap: Snapshot) {
    clearTimeout(this.timer);
    if (this.inflight) await this.inflight;
    clearTimeout(this.timer);
    const current = await this.deps.snapshot();
    if (PROXY && !isEmptySnapshot(current) && !(await this.run())) throw new Error(`${this.lastError ?? 'Could not back up the current progress first'}. Nothing was changed`);
    await this.deps.replace(validateSnapshot(snap));
    rememberRestore(snap);
  }

  /** The snapshot as a file's text, for "Download a copy". */
  async copyText(): Promise<string> {
    return JSON.stringify(await this.deps.snapshot(), null, 2);
  }

  /** "Backed up 2 minutes ago", or why not. */
  get line(): string {
    if (this.state === 'offline') return 'Backup server not reachable: start it with pnpm dev';
    if (this.state === 'error') return `Backup failed: ${this.lastError ?? 'unknown error'}`;
    if (this.lastBackupAt !== null) return `Backed up ${ago(this.lastBackupAt, this.deps.now())}`;
    return 'Not backed up yet';
  }
}

export const backup = new BackupState();
