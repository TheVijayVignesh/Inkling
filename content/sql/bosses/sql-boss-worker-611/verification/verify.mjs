import { readFileSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import ts from 'typescript';
import { runSql } from '../../../../tools/sqlrun.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const files = resolve(here, '../../../repos/sql-boss-worker-611/files');
const issue = JSON.parse(readFileSync(resolve(here, '../../../src/bosses/sql-boss-worker-611.json'), 'utf8'));
const generatedSql = readFileSync(resolve(files, 'src/generated/sql.ts'), 'utf8');
const module = ts.transpile(generatedSql, { module: ts.ModuleKind.ESNext });
const migrationModule = await import(`data:text/javascript;base64,${Buffer.from(module).toString('base64')}`);
const schema = [
  'CREATE SCHEMA bossgraph;',
  ...Object.keys(migrationModule.migrations).sort().map((key) => `BEGIN;\n${migrationModule.migrations[key].replaceAll(':GRAPHILE_WORKER_SCHEMA', 'bossgraph')}\nCOMMIT;`),
].join('\n');
const querySource = readFileSync(resolve(files, 'src/sql/failJobs.ts'), 'utf8');
const failJobsSource = querySource.slice(querySource.indexOf('export async function failJobs('));
const match = failJobsSource.match(/text: `\\\n([\s\S]*?)`,\n\s*values: \[jobs\.map/);
if (!match) throw new Error('Could not extract the source failJobs query');
const create = (source) => source
  .replaceAll('${escapedWorkerSchema}', 'bossgraph')
  .replace(/\$1/g, 'ARRAY[3000000000]')
  .replaceAll('$2::text', "'shutdown'")
  .replaceAll('$3::text', "'worker-1'");
const insertion = `
ALTER SEQUENCE bossgraph.jobs_id_seq1 RESTART WITH 3000000000;
INSERT INTO bossgraph._private_tasks (identifier) VALUES ('verify-task');
INSERT INTO bossgraph._private_jobs (task_id, locked_by)
SELECT id, 'worker-1' FROM bossgraph._private_tasks WHERE identifier = 'verify-task';
`;
const run = (query) => runSql(`${create(query)}\nSELECT id || '|' || COALESCE(locked_by, '∅') FROM bossgraph._private_jobs;`, { setup: `DROP SCHEMA IF EXISTS bossgraph CASCADE;\n${schema}\n${insertion}` });
const before = run(match[1]);
if (!before.error || !/out of range|integer/i.test(before.error)) throw new Error(`Expected the 32-bit cast to fail; got ${before.error ?? before.output}`);
const fixed = issue.referenceDiff;
const patchRoot = join(tmpdir(), `inkling-worker-patch-${process.pid}`);
mkdirSync(join(patchRoot, 'src/sql'), { recursive: true });
writeFileSync(join(patchRoot, 'src/sql/failJobs.ts'), querySource);
const patched = spawnSync('git', ['apply'], { cwd: patchRoot, input: fixed, encoding: 'utf8' });
if (patched.status !== 0) throw new Error(`referenceDiff did not apply: ${patched.stderr}`);
const fixedText = readFileSync(join(patchRoot, 'src/sql/failJobs.ts'), 'utf8');
rmSync(patchRoot, { recursive: true, force: true });
if (!fixed.trim() || fixedText === querySource) throw new Error('Reference diff did not change the source query');
const fixedMatch = fixedText.slice(fixedText.indexOf('export async function failJobs(')).match(/text: `\\\n([\s\S]*?)`,\n\s*values: \[jobs\.map/);
if (!fixedMatch) throw new Error('Could not extract the patched source failJobs query');
const after = run(fixedMatch[1]);
if (after.error) throw new Error(`Fixed query failed: ${after.error}`);
if (!after.output.split('\n').includes('3000000000|∅')) throw new Error(`Fixed query did not release the large-id job: ${after.output}`);
console.log(`PASS: exact source query errors before the fix (${before.error}); patched bigint-array query clears the lock.`);
console.log(`RESULT ${after.output}`);
console.log(`TRACE ${issue.goldTrace.map((s) => `${s.file}:${s.name}`).join(' -> ')}`);
