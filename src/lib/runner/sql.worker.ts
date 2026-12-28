// The SQL console's engine (M9): PGlite (PostgreSQL 18 in WASM) in a module Worker. Queries are data, not code, and
// PGlite has no network or host file access, so it runs on the app origin (it fetches its WASM from there); the page
// stops a runaway query by terminating this Worker (src/lib/runner/sql.ts). Values come back as the server's text
// output, as psql prints them. Messages: { id, op: 'reset', setup } | { id, op: 'exec', sql } → { id, ... }.
import { PGlite } from '@electric-sql/pglite';
import { copyFromStdin, isRestoreScript, sqlStatements } from '../../../shared/runner/sqlSplit.js';
import type { SqlResult, SqlRun, SqlSetupResult } from './sql';

const MAX_ROWS = 500;
let db: PGlite | null = null;
let parsers: Record<number, (v: string) => string> = {};

let withCrypto = false;

async function fresh(): Promise<PGlite> {
  await db?.close().catch(() => {});
  // pgcrypto ships with PGlite; it is loaded (about 1 MB) only for repos whose SQL uses it (pg-boss).
  db = withCrypto
    ? await PGlite.create({ extensions: { pgcrypto: (await import('@electric-sql/pglite/contrib/pgcrypto')).pgcrypto } })
    : await PGlite.create();
  parsers = Object.fromEntries((await db.query<{ oid: number }>('SELECT oid FROM pg_type')).rows.map((r) => [r.oid, (v: string) => v]));
  await db.exec(`SET TimeZone TO 'UTC'; SET DateStyle TO 'ISO, YMD';`);
  return db;
}

const lineOf = (text: string, offset: number) => text.slice(0, offset).split('\n').length;

/**
 * Runs a script statement by statement; stops at the first error (like psql with ON_ERROR_STOP). A pg_dump-style restore
 * runs with check_function_bodies off, as pg_dump's own header sets it: its functions name tables created later in the file.
 */
async function run(sql: string): Promise<SqlRun> {
  const d = db ?? (await fresh());
  const restore = isRestoreScript(sql);
  if (restore) await d.exec('SET check_function_bodies = false');
  try {
    return await runStatements(d, sql);
  } finally {
    if (restore) await d.exec('RESET check_function_bodies').catch(() => {});
  }
}

async function runStatements(d: PGlite, sql: string): Promise<SqlRun> {
  const results: SqlResult[] = [];
  for (const [a, b] of sqlStatements(sql)) {
    const text = sql.slice(a, b + 1);
    const notices: string[] = [];
    const started = performance.now();
    try {
      const copy = copyFromStdin(text); // COPY … FROM stdin: its rows come from the script, through PGlite's blob device
      const rs = await d.exec(copy?.sql ?? text, { parsers, rowMode: 'array', onNotice: (n: { severity: string; message: string }) => notices.push(`${n.severity}: ${n.message}`), ...(copy && { blob: new Blob([copy.data]) }) } as never);
      const last = rs[rs.length - 1];
      // Rows as arrays: two columns with the same name (a self-join) stay two values.
      const rows = (last?.rows ?? []) as unknown as (string | null)[][];
      results.push({
        statement: text,
        line: lineOf(sql, a),
        command: (last as { command?: string } | undefined)?.command ?? '',
        columns: last?.fields.map((f) => f.name) ?? [],
        rows: rows.slice(0, MAX_ROWS),
        rowCount: rows.length,
        affected: (last as { affectedRows?: number } | undefined)?.affectedRows ?? 0,
        notices,
        ms: Math.round(performance.now() - started),
      });
    } catch (e) {
      const err = e as { message?: string; position?: string; hint?: string; detail?: string };
      const pos = Number(err.position);
      results.push({
        statement: text,
        line: lineOf(sql, a),
        command: '',
        columns: [],
        rows: [],
        rowCount: 0,
        affected: 0,
        notices,
        ms: Math.round(performance.now() - started),
        error: {
          message: err.message ?? String(e),
          ...(pos > 0 && { line: lineOf(sql, a + pos - 1) }),
          ...(err.detail && { detail: err.detail }),
          ...(err.hint && { hint: err.hint }),
        },
      });
      break;
    }
  }
  return { results };
}

self.onmessage = async (ev: MessageEvent) => {
  const { id, op } = ev.data as { id: number; op: 'reset' | 'exec' };
  try {
    if (op === 'reset') {
      withCrypto = !!ev.data.pgcrypto;
      await fresh();
      const setup: SqlSetupResult[] = [];
      for (const f of ev.data.setup as { file: string; sql: string }[]) {
        const r = await run(f.sql);
        const failed = r.results.find((x) => x.error);
        setup.push({ file: f.file, ...(failed && { error: failed.error!.message }) });
        await db!.exec('RESET search_path'); // a dump empties it; the learner's session starts with the server default
        if (failed) break;
      }
      self.postMessage({ id, setup });
    } else {
      self.postMessage({ id, run: await run(ev.data.sql) });
    }
  } catch (e) {
    self.postMessage({ id, fatal: e instanceof Error ? e.message : String(e) });
  }
};
