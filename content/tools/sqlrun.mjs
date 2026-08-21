// Runs PostgreSQL 16 for content answer keys: a private throwaway cluster (initdb in the OS temp dir, Unix socket only,
// port 55433), each run in a fresh schema with TimeZone UTC and ISO dates. Output is psql's unaligned, tuples-only form:
// one row per line, columns separated by "|", NULL as "∅".
//   runSql(sql, { setup })  → { output, error }   (error: the server's ERROR line, or null)
//   stopCluster()           stops the cluster (the data dir is reused next time)
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { tmpdir, userInfo } from 'node:os';
import { join } from 'node:path';

const PORT = '55433';
const base = join(tmpdir(), `inkling-pg-${userInfo().username}`);
const data = join(base, 'data');
const sock = join(base, 'sock');
let started = false;
let seq = 0;
// macOS: the postmaster refuses to start without a valid locale in the environment.
const env = { ...process.env, LC_ALL: 'C', LANG: 'C' };

export function ensureCluster() {
  if (started) return;
  mkdirSync(sock, { recursive: true });
  if (!existsSync(join(data, 'PG_VERSION')))
    execFileSync('initdb', ['-D', data, '-U', 'postgres', '--auth=trust', '-E', 'UTF8', '--locale=C'], { stdio: 'ignore', env });
  const status = spawnSync('pg_ctl', ['-D', data, 'status'], { encoding: 'utf8', env });
  if (status.status !== 0)
    execFileSync('pg_ctl', ['-D', data, '-l', join(base, 'log'), '-w', '-o', `-p ${PORT} -k ${sock} -c listen_addresses=''`, 'start'], { stdio: 'ignore', env });
  started = true;
}

export function stopCluster() {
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
  const r = spawnSync('psql', ['-X', '-q', '-A', '-t', '-F', '|', '-v', 'ON_ERROR_STOP=1', '-h', sock, '-p', PORT, '-U', 'postgres', '-d', 'postgres'], {
    input: script,
    encoding: 'utf8',
    env,
  });
  spawnSync('psql', ['-X', '-q', '-h', sock, '-p', PORT, '-U', 'postgres', '-d', 'postgres', '-c', `DROP SCHEMA IF EXISTS ${schema} CASCADE`], { stdio: 'ignore' });
  const error = (r.stderr.match(/ERROR:\s+(.*)/) ?? [])[1] ?? null;
  return { output: r.stdout.replace(/\n+$/, ''), error };
}
