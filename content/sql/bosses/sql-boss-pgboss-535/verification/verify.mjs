import { readFileSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve, join } from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runSql } from '../../../../tools/sqlrun.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const files = resolve(here, '../../../repos/sql-boss-pgboss-535/files');
const issue = JSON.parse(readFileSync(resolve(here, '../../../src/bosses/sql-boss-pgboss-535.json'), 'utf8'));
const plansPath = resolve(files, 'src/plans.js');
const plansSource = readFileSync(plansPath, 'utf8');
const scratch = join(tmpdir(), `inkling-pgboss535-${process.pid}`);
function loadPlans(source) {
  mkdirSync(join(scratch, 'src'), { recursive: true });
  writeFileSync(join(scratch, 'src/plans.js'), source);
  const require = createRequire(import.meta.url);
  const path = join(scratch, 'src/plans.js');
  delete require.cache[require.resolve(path)];
  return require(path);
}
function verify(plans) {
  const create = plans.create('bossgraph', 15);
  const queue = plans.createQueue('bossgraph').replaceAll('$1', "'work'").replace('$2', "'{\"policy\":\"standard\"}'");
  const query = plans.fetchNextJob('bossgraph')({ includeMetadata: true, priority: true })
    .replaceAll('$1', "'work'").replaceAll('$2', '3');
  const safeSetup = `DROP SCHEMA IF EXISTS bossgraph CASCADE;\nCREATE EXTENSION IF NOT EXISTS pgcrypto;\n${create}\n${queue};`;
  const seed = `INSERT INTO bossgraph.job (name, state, policy, singleton_key, retry_count, started_on, created_on, start_after)
VALUES
 ('work','retry','singleton','invoice:7',1,now()-interval '2 seconds',now()-interval '3 seconds',now()-interval '2 seconds'),
 ('work','created','singleton','invoice:7',0,NULL,now()-interval '2 seconds',now()-interval '2 seconds'),
 ('work','created','standard',NULL,0,NULL,now()-interval '1 second',now()-interval '1 second');`;
  const result = runSql(`${query};\nSELECT policy || '|' || COALESCE(singleton_key,'-') || '|' || state FROM bossgraph.job ORDER BY policy, singleton_key NULLS LAST, created_on;`, { setup: `${safeSetup}\n${seed}` });
  return result;
}
try {
  const beforePlans = loadPlans(plansSource);
  const before = verify(beforePlans);
  if (!before.error || !/duplicate key/i.test(before.error)) throw new Error(`Original query should hit the duplicate singleton constraint; got ${before.error ?? before.output}`);
  mkdirSync(scratch, { recursive: true });
  const patch = spawnSync('git', ['apply'], { cwd: scratch, input: issue.referenceDiff, encoding: 'utf8' });
  if (patch.status !== 0) throw new Error(`referenceDiff does not apply: ${patch.stderr}`);
  const fixedSource = readFileSync(join(scratch, 'src/plans.js'), 'utf8');
  const fixed = verify(loadPlans(fixedSource));
  if (fixed.error) throw new Error(`Fixed generated query failed: ${fixed.error}`);
  const after = fixed.output.split('\n');
  if (after.filter((s) => s.startsWith('singleton|invoice:7|active')).length !== 1 || !after.includes('standard|-|active'))
    throw new Error(`Fix did not activate one singleton row while retaining standard work: ${fixed.output}`);
  console.log('PASS: actual generated batch SQL hits the duplicate singleton constraint before the patch; the reference hunk promotes one same-key row and preserves standard-policy work.');
  console.log(`BEFORE ${before.output}`);
  console.log(`AFTER ${fixed.output}`);
  console.log(`TRACE ${issue.goldTrace.map((s) => `${s.file}:${s.name}`).join(' -> ')}`);
} finally { rmSync(scratch, { recursive: true, force: true }); }
