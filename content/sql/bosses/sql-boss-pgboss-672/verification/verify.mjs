import { readFileSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve, join } from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { runSql } from '../../../../tools/sqlrun.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const files = resolve(here, '../../../repos/sql-boss-pgboss-672/files');
const issue = JSON.parse(readFileSync(resolve(here, '../../../src/bosses/sql-boss-pgboss-672.json'), 'utf8'));
const source = readFileSync(join(files, 'src/plans.ts'), 'utf8');
const scratch = join(tmpdir(), `inkling-pgboss672-${process.pid}`);
function loadPlans(code) {
  mkdirSync(join(scratch, 'src'), { recursive: true });
  const js = ts.transpile(code, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 });
  writeFileSync(join(scratch, 'src/plans.cjs'), js);
  const require = createRequire(import.meta.url), file = join(scratch, 'src/plans.cjs');
  delete require.cache[require.resolve(file)];
  return require(file);
}
function run(plans) {
  const schema = 'bossgraph';
  const create = plans.create(schema, 1, { createSchema: true });
  const queue = plans.createQueue(schema, 'work', { policy: 'standard', retryDelay: 10, retryBackoff: true, retryDelayMax: 100, retryLimit: 3 });
  const insert = `INSERT INTO ${schema}.job_common (name, state, retry_limit, retry_count, retry_delay, retry_backoff, retry_delay_max, started_on, start_after)
VALUES ('work','active',3,0,10,true,100,now(),now()-interval '1 second') RETURNING id;`;
  const fail = plans.failJobsById(schema, 'job_common')
    .replaceAll('$1', "'work'")
    .replace('$2::uuid[]', "ARRAY[(SELECT id FROM bossgraph.job_common WHERE name='work')]::uuid[]")
    .replaceAll('$3::jsonb', "'{\"error\":\"verify\"}'::jsonb");
  const setup = `DROP SCHEMA IF EXISTS ${schema} CASCADE;\nCREATE EXTENSION IF NOT EXISTS pgcrypto;\n${create}\n${queue};\n${insert}`;
  const result = runSql(`${fail};\nSELECT state || '|' || round(extract(epoch FROM (start_after - started_on))::numeric,3) FROM ${schema}.job_common WHERE name='work';`, { setup });
  return result;
}
try {
  const before = run(loadPlans(source));
  if (before.error) throw new Error(`Original source-generated failure plan failed: ${before.error}`);
  const beforeRow = before.output.split('\n').at(-1).split('|');
  const beforeDelay = Number(beforeRow[1]);
  if (beforeRow[0] !== 'retry' || beforeDelay < 11 || beforeDelay > 13) throw new Error(`Expected original additive backoff near 11–12 seconds; got ${before.output}`);
  mkdirSync(join(scratch, 'src'), { recursive: true });
  writeFileSync(join(scratch, 'src/plans.ts'), source);
  const applied = spawnSync('git', ['apply'], { cwd: scratch, input: issue.referenceDiff, encoding: 'utf8' });
  if (applied.status !== 0) throw new Error(`referenceDiff does not apply: ${applied.stderr}`);
  const fixedSource = readFileSync(join(scratch, 'src/plans.ts'), 'utf8');
  const after = run(loadPlans(fixedSource));
  if (after.error) throw new Error(`Fixed source-generated failure plan failed: ${after.error}`);
  const afterRow = after.output.split('\n').at(-1).split('|');
  const afterDelay = Number(afterRow[1]);
  if (afterRow[0] !== 'retry' || afterDelay < 10 || afterDelay > 21) throw new Error(`Expected fixed multiplicative backoff in 10–20 seconds; got ${after.output}`);
  console.log('PASS: original generated failJobs SQL schedules retry_delay=10 at an additive 11–12 seconds; the exact source hunk scales the jittered delay into 10–20 seconds.');
  console.log(`BEFORE ${before.output}`);
  console.log(`AFTER ${after.output}`);
  console.log(`TRACE ${issue.goldTrace.map((s) => `${s.file}:${s.name}`).join(' -> ')}`);
} finally { rmSync(scratch, { recursive: true, force: true }); }
