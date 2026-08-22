// Runs PostgreSQL 16 for content answer keys: a private throwaway cluster (initdb in the OS temp dir, Unix socket only,
// port 55433), each run in a fresh schema with TimeZone UTC and ISO dates. Output is psql's unaligned, tuples-only form:
// one row per line, columns separated by "|", NULL as "∅".
//   runSql(sql, { setup })  → { output, error }   (error: the server's ERROR line, or null)
//   stopCluster()           stops the cluster (the data dir is reused next time)
// INKLING_SQL_ENGINE=pglite runs the same script on PGlite (PostgreSQL 18, the app's console engine) through
// pglite-psql.mjs instead, to check that every key holds on both engines (M9).
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { tmpdir, userInfo } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PGLITE = process.env.INKLING_SQL_ENGINE === 'pglite';
const PGLITE_PSQL = join(dirname(fileURLToPath(import.meta.url)), 'pglite-psql.mjs');

const PORT = '55433';
const base = join(tmpdir(), `inkling-pg-${userInfo().username}`);
const data = join(base, 'data');
const sock = join(base, 'sock');
let started = false;
let seq = 0;
// macOS: the postmaster refuses to start without a valid locale in the environment.
const env = { ...process.env, LC_ALL: 'C', LANG: 'C' };

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const ready = () => spawnSync('pg_isready', ['-q', '-h', sock, '-p', PORT], { env }).status === 0;

// Several processes may verify content at once (parallel authors): starting a cluster another process is already
// starting fails, so on any failure wait for the server to accept connections instead.
export function ensureCluster() {
  if (started || PGLITE) return;
  mkdirSync(sock, { recursive: true });
  try {
    if (!existsSync(join(data, 'PG_VERSION')))
      execFileSync('initdb', ['-D', data, '-U', 'postgres', '--auth=trust', '-E', 'UTF8', '--locale=C'], { stdio: 'ignore', env });
    if (!ready() && spawnSync('pg_ctl', ['-D', data, 'status'], { env }).status !== 0)
      execFileSync('pg_ctl', ['-D', data, '-l', join(base, 'log'), '-w', '-o', `-p ${PORT} -k ${sock} -c listen_addresses=''`, 'start'], { stdio: 'ignore', env });
  } catch (e) {
    if (!existsSync(join(data, 'PG_VERSION'))) throw e;
  }
  for (let i = 0; i < 100 && !ready(); i++) sleep(100);
  if (!ready()) throw new Error('PostgreSQL did not start (see ' + join(base, 'log') + ')');
  started = true;
}

export function stopCluster() {
  if (PGLITE) return;
  spawnSync('pg_ctl', ['-D', data, '-m', 'fast', 'stop'], { stdio: 'ignore', env });
  started = false;
}

export function runSql(sql, { setup = '' } = {}) {
  ensureCluster();
  const schema = `run_${process.pid}_${Date.now()}_${seq++}`;
  const script = [
    `CREATE SCHEMA ${schema};`,
    `SET search_path TO ${schema};`,
    `SET TimeZone TO 'UTC';`,
    `SET DateStyle TO 'ISO, YMD';`,
    `SET client_min_messages TO WARNING;`,
    `\\pset null '∅'`,
    setup,
    sql,
  ].join('\n');
  if (PGLITE) {
    const r = spawnSync(process.execPath, [PGLITE_PSQL], { input: script, encoding: 'utf8', env });
    return { output: r.stdout.replace(/\n+$/, ''), error: (r.stderr.match(/ERROR:\s+(.*)/) ?? [])[1] ?? null };
  }
  const r = spawnSync('psql', ['-X', '-q', '-A', '-t', '-F', '|', '-v', 'ON_ERROR_STOP=1', '-h', sock, '-p', PORT, '-U', 'postgres', '-d', 'postgres'], {
    input: script,
    encoding: 'utf8',
    env,
  });
  spawnSync('psql', ['-X', '-q', '-h', sock, '-p', PORT, '-U', 'postgres', '-d', 'postgres', '-c', `DROP SCHEMA IF EXISTS ${schema} CASCADE`], { stdio: 'ignore', env });
  const error = (r.stderr.match(/ERROR:\s+(.*)/) ?? [])[1] ?? null;
  return { output: r.stdout.replace(/\n+$/, ''), error };
}
