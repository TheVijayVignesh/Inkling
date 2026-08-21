import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { instrument, isSubsequence } from '../../../../tools/jsindex.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../repos/js-boss-qs/files');
const walk = (p) => readdirSync(p).flatMap((n) => {
  const f = join(p, n);
  return statSync(f).isDirectory() ? walk(f) : [f];
});
const readTree = (dir) => Object.fromEntries(walk(dir).map((f) => [f.slice(dir.length + 1), readFileSync(f, 'utf8')]));
const issue = JSON.parse(readFileSync(resolve(here, '../../../src/bosses/js-boss-qs-01.json'), 'utf8'));
const source = readTree(repo);

function withPatch(files) {
  const dir = join(tmpdir(), `inkling-qs-fix-${process.pid}-${Date.now()}`);
  mkdirSync(dir, { recursive: true });
  for (const [f, s] of Object.entries(files)) {
    const out = join(dir, f);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, s);
  }
  const result = spawnSync('git', ['apply'], { cwd: dir, input: issue.referenceDiff, encoding: 'utf8' });
  if (result.status !== 0) throw Error(result.stderr);
  const patched = readTree(dir);
  rmSync(dir, { recursive: true, force: true });
  return patched;
}

function run(files) {
  const dir = join(tmpdir(), `inkling-qs-run-${process.pid}-${Date.now()}`);
  mkdirSync(dir, { recursive: true });
  for (const [f, s] of Object.entries(files)) {
    const out = join(dir, f);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, s);
  }
  for (const [file, names] of [['lib/index.js', ['parse']], ['lib/parse.js', ['parseValues', 'parseKeys']], ['lib/utils.js', ['merge', 'combine']]]) {
    const p = join(dir, file);
    writeFileSync(p, instrument(file, readFileSync(p, 'utf8'), names));
  }
  writeFileSync(join(dir, 'run.cjs'), "const qs=require('./lib'); console.log(JSON.stringify(qs.parse('foo[]=1,2,3&foo[]=4,5,6',{comma:true}).foo));");
  const result = spawnSync(process.execPath, [join(dir, 'run.cjs')], { cwd: dir, encoding: 'utf8' });
  rmSync(dir, { recursive: true, force: true });
  if (result.status !== 0) throw Error(result.stderr);
  const lines = result.stdout.trim().split('\n');
  const output = lines.filter((line) => !line.startsWith('\u0001TRACE ')).at(-1);
  const trace = lines.filter((line) => line.startsWith('\u0001TRACE ')).map((line) => line.slice(7));
  return { output, trace };
}

const before = run(source);
if (before.output !== '["1","2","3","4","5","6"]') throw Error(`pre-fix output did not flatten: ${before.output}`);
const after = run(withPatch(source));
if (after.output !== '[["1","2","3"],["4","5","6"]]') throw Error(`fix did not preserve comma groups: ${after.output}`);
const steps = ['lib/parse.js:parseValues', 'lib/utils.js:combine', 'lib/parse.js:parseKeys', 'lib/utils.js:merge']
  .map((s) => { const [file, name] = s.split(':'); return { file, name }; });
if (!isSubsequence(steps, before.trace)) throw Error(`instrumented calls do not follow the gold path: ${before.trace.join(' -> ')}`);
console.log('PASS: baseline returns a flat list; referenceDiff preserves each bracketed comma group.');
console.log(`TRACE ${before.trace.join(' -> ')}`);
