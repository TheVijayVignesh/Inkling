import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runDriver } from '../../../../tools/jsrun.mjs';
import { instrument, isSubsequence, splitTrace } from '../../../../tools/jsindex.mjs';
const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../repos/js-boss-marked/files');
const walk = (p) => readdirSync(p).flatMap((n) => { const f = join(p, n); return statSync(f).isDirectory() ? walk(f) : [f]; });
const files = Object.fromEntries(walk(repo).map((f) => [f.slice(repo.length + 1), readFileSync(f, 'utf8')]));
const patch = (map) => {
  const dir = join(tmpdir(), 'inkling-marked-fix-' + process.pid + '-' + Date.now()); mkdirSync(dir, { recursive: true });
  for (const [f, s] of Object.entries(map)) { const out = join(dir, f); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, s); }
  const issue = JSON.parse(readFileSync(resolve(here, '../../../src/bosses/js-boss-marked-01.json'), 'utf8'));
  const applied = spawnSync('git', ['apply'], { cwd: dir, input: issue.referenceDiff, encoding: 'utf8' });
  if (applied.status !== 0) throw Error(applied.stderr);
  const result = Object.fromEntries(walk(dir).map((f) => [f.slice(dir.length + 1), readFileSync(f, 'utf8')])); rmSync(dir, { recursive: true, force: true }); return result;
};
const driver = "import { marked } from './src/marked.js'; const md='| Name | Link |\\n| --- | --- |\\n| x | [guide][later] |\\n\\n[later]: https://example.test'; console.log(marked(md));";
const run = async (map) => {
  const f = { ...map };
  for (const [file, names] of [['src/marked.js', ['marked', 'lexer', 'parser']], ['src/Lexer.js', ['lex', 'inline', 'inlineTokens']], ['src/Tokenizer.js', ['table']], ['src/Parser.js', ['parse']]]) f[file] = instrument(file, f[file], names);
  return splitTrace(await runDriver(f, driver));
};
const before = await run(files);
if (!before.output || before.output.includes('href="https://example.test"')) throw Error('pre-fix table unexpectedly resolved a later reference');
const after = await run(patch(files));
if (!after.output.includes('href="https://example.test"')) throw Error('reference fix did not restore the table link');
const steps = ['src/marked.js:marked', 'src/Lexer.js:lex', 'src/Tokenizer.js:table', 'src/Lexer.js:inlineTokens', 'src/Parser.js:parse'].map((s) => { const [file, name] = s.split(':'); return { file, name }; });
if (!isSubsequence(steps, before.trace)) throw Error('instrumented calls do not follow the gold path: ' + before.trace.join(' -> '));
console.log('PASS: baseline renders the later table reference as plain text; exact source hunk resolves it.'); console.log('TRACE ' + before.trace.join(' -> '));
