#!/usr/bin/env node
// A stand-in for `psql -X -q -A -t -F '|' -v ON_ERROR_STOP=1` backed by PGlite (PostgreSQL 18 in WASM, the engine the
// app's SQL console runs), so content checks can be re-run on the app's engine: sqlrun.mjs spawns this when
// INKLING_SQL_ENGINE=pglite. Reads the script on stdin; prints each statement's rows (one per line, columns joined by
// "|", values as the server's text output, NULL as the \pset null string); stops at the first error and prints
// "ERROR:  <message>" on stderr, as psql does. Only the `\pset null '…'` meta-command is supported (and the rows of COPY … FROM stdin).
import { PGlite } from '@electric-sql/pglite';
import { copyFromStdin, isRestoreScript, sqlStatements } from '../../src/lib/runner/sqlSplit.js';

let input = '';
for await (const chunk of process.stdin) input += chunk;
let nullText = '';
const script = input.replace(/^\\pset null '([^']*)'\s*$/m, (_, s) => ((nullText = s), ''));
if (/^\\(?!\.)/m.test(script)) {
  process.stderr.write('ERROR:  pglite-psql supports only \\pset null\n');
  process.exit(3);
}
// pgcrypto ships with PGlite (no download); loaded only when the script asks for it, as the app does per repo.
const extensions = /pgcrypto/i.test(script) ? { pgcrypto: (await import('@electric-sql/pglite/contrib/pgcrypto')).pgcrypto } : {};
const db = await PGlite.create({ extensions });
// A pg_dump-style restore runs with function bodies unchecked, as the console runs it (sql.worker.ts).
if (isRestoreScript(script)) await db.exec('SET check_function_bodies = false');
// Every type as the server's text: identity parsers for all type oids.
const parsers = Object.fromEntries((await db.query('SELECT oid FROM pg_type')).rows.map((r) => [r.oid, (v) => v]));
const out = [];
let failed = false;
for (const [a, b] of sqlStatements(script)) {
  const stmt = script.slice(a, b + 1);
  try {
    // Rows as arrays: two columns with the same name (a self-join) stay two values.
    const copy = copyFromStdin(stmt); // COPY … FROM stdin reads its rows from the script
    for (const r of await db.exec(copy?.sql ?? stmt, { parsers, rowMode: 'array', ...(copy && { blob: new Blob([copy.data]) }) }))
      for (const row of r.rows) out.push(row.map((v) => (v === null ? nullText : String(v))).join('|'));
  } catch (e) {
    process.stderr.write(`ERROR:  ${e.message}\n`);
    failed = true;
    break;
  }
}
process.stdout.write(out.length ? out.join('\n') + '\n' : '');
await db.close();
process.exit(failed ? 3 : 0);
