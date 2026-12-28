// The page side of the SQL console (M9): one PGlite Worker per console session (src/lib/runner/sql.worker.ts), loaded
// on first use. State persists between runs, like psql; `reset` rebuilds the database from the repo's setup files. A
// statement running longer than the limit terminates the Worker; the next run starts a fresh database.

export interface SqlError {
  message: string;
  /** Line in the submitted script where the server says the error is. */
  line?: number;
  detail?: string;
  hint?: string;
}
export interface SqlResult {
  statement: string;
  /** Line in the script where the statement starts. */
  line: number;
  command: string;
  columns: string[];
  /** Server text per value (psql's form), null for NULL; at most 500 rows. */
  rows: (string | null)[][];
  rowCount: number;
  affected: number;
  notices: string[];
  ms: number;
  error?: SqlError;
}
export interface SqlRun {
  results: SqlResult[];
  /** The run hit the time limit: the database was discarded. */
  timeout?: boolean;
}
export interface SqlSetupResult {
  file: string;
  error?: string;
}

export const SQL_TIMEOUT_MS = 5000;

export class SqlSession {
  private worker: Worker | null = null;
  private seq = 0;
  private pending = new Map<number, (v: Record<string, unknown>) => void>();
  private queue: Promise<unknown> = Promise.resolve();
  private setupFiles: { file: string; sql: string }[];
  /** Setup outcome of the current database (null until the first run). */
  setup: SqlSetupResult[] | null = null;

  /** Load PostgreSQL's pgcrypto extension (bundled with PGlite, about 1 MB) for code that needs it. */
  private pgcrypto: boolean;

  constructor(setupFiles: { file: string; sql: string }[] = [], { pgcrypto = false } = {}) {
    this.setupFiles = setupFiles;
    this.pgcrypto = pgcrypto;
  }

  private start(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('./sql.worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (ev) => {
        const done = this.pending.get(ev.data.id);
        this.pending.delete(ev.data.id);
        done?.(ev.data);
      };
      this.worker.onerror = (ev) => {
        const message = ev.message || 'the SQL worker crashed';
        this.worker?.terminate();
        this.worker = null;
        this.setup = null;
        for (const done of this.pending.values()) done({ fatal: message });
        this.pending.clear();
      };
    }
    return this.worker;
  }

  private call(msg: Record<string, unknown>, timeoutMs: number): Promise<Record<string, unknown> & { timeout?: boolean }> {
    const w = this.start();
    const id = ++this.seq;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        this.dispose();
        resolve({ timeout: true });
      }, timeoutMs);
      this.pending.set(id, (v) => {
        clearTimeout(timer);
        resolve(v);
      });
      w.postMessage({ id, ...msg });
    });
  }

  private serialize<T>(fn: () => Promise<T>): Promise<T> {
    const job = this.queue.then(fn, fn);
    this.queue = job.catch(() => {});
    return job;
  }

  private async doReset(): Promise<SqlSetupResult[]> {
    const r = await this.call({ op: 'reset', setup: this.setupFiles, pgcrypto: this.pgcrypto }, 60_000);
    if (r.fatal) throw new Error(String(r.fatal));
    if (r.timeout) {
      this.setup = null;
      return [{ file: '(setup)', error: 'Building the database took too long.' }];
    }
    this.setup = r.setup as SqlSetupResult[];
    return this.setup;
  }

  /** A fresh database with the repo's setup files run in order. */
  reset(): Promise<SqlSetupResult[]> {
    return this.serialize(() => this.doReset());
  }

  run(sql: string): Promise<SqlRun> {
    return this.serialize(async () => {
      if (!this.setup) {
        const setup = await this.doReset();
        if (!this.setup) return { results: [], timeout: true };
        void setup;
      }
      const r = await this.call({ op: 'exec', sql }, SQL_TIMEOUT_MS);
      if (r.timeout) {
        this.setup = null; // the Worker is gone; the next run rebuilds the database
        return { results: [], timeout: true };
      }
      if (r.fatal) throw new Error(String(r.fatal));
      return r.run as SqlRun;
    });
  }

  dispose() {
    this.worker?.terminate();
    this.worker = null;
    for (const done of this.pending.values()) done({ fatal: 'stopped' });
    this.pending.clear();
  }
}
