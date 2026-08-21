import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { instrument, isSubsequence } from '../../../../tools/jsindex.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../repos/js-boss-multer/files');
const issue = JSON.parse(readFileSync(resolve(here, '../../../src/bosses/js-boss-multer-01.json'), 'utf8'));
const walk = (p) => readdirSync(p).flatMap((n) => { const f = join(p, n); return statSync(f).isDirectory() ? walk(f) : [f]; });
const source = Object.fromEntries(walk(repo).map((f) => [f.slice(repo.length + 1), readFileSync(f)]));
function patched() {
  const dir = join(tmpdir(), `inkling-multer-patch-${process.pid}`); mkdirSync(dir, { recursive: true });
  for (const [f, bytes] of Object.entries(source)) { const out = join(dir, f); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, bytes); }
  const result = spawnSync('git', ['apply'], { cwd: dir, input: issue.referenceDiff, encoding: 'utf8' });
  if (result.status !== 0) throw Error(`referenceDiff does not apply: ${result.stderr}`);
  const out = Object.fromEntries(walk(dir).map((f) => [f.slice(dir.length + 1), readFileSync(f)]));
  rmSync(dir, { recursive: true, force: true }); return out;
}
const boundary = '----inkling-async-scope';
const firstPart = '--' + boundary + '\r\nContent-Disposition: form-data; name="small0"; filename="small0.dat"\r\nContent-Type: application/octet-stream\r\n\r\n';
const lastPart = '\r\n--' + boundary + '--\r\n';
const probe = `
const fs = require('node:fs');
const { PassThrough } = require('node:stream');
const { AsyncLocalStorage } = require('node:async_hooks');
const multer = require('./');
const boundary = ${JSON.stringify(boundary)};
const first = ${JSON.stringify(firstPart)};
const last = ${JSON.stringify(lastPart)};
const file = fs.createReadStream('./test/files/small0.dat');
const req = new PassThrough(); req.method = 'POST';
req.headers = { 'content-type': 'multipart/form-data; boundary=' + boundary, 'content-length': String(Buffer.byteLength(first) + fs.statSync('./test/files/small0.dat').size + Buffer.byteLength(last)) };
file.on('end', () => req.end(last));
const store = new AsyncLocalStorage();
store.run('trace-7', () => {
  multer({ storage: multer.memoryStorage() }).single('small0')(req, null, (err) => {
    console.log('RESULT ' + JSON.stringify({ error: err?.message ?? null, context: store.getStore() ?? null, file: req.file ? req.file.originalname : null, size: req.file?.size ?? null }));
  });
  req.write(first);
  file.pipe(req, { end: false });
});
`;
function run(files, traced) {
  const dir = join(tmpdir(), `inkling-multer-run-${process.pid}-${Date.now()}-${traced}`); mkdirSync(dir, { recursive: true });
  for (const [f, bytes] of Object.entries(files)) { const out = join(dir, f); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, bytes); }
  const names = new Map([
    ['index.js', ['multer', 'Multer']],
    ['lib/make-middleware.js', ['makeMiddleware', 'drainStream']],
    ['lib/counter.js', ['Counter']],
    ['lib/file-appender.js', ['FileAppender']],
    ['storage/memory.js', ['MemoryStorage']],
  ]);
  if (traced) for (const [file, funcs] of names) writeFileSync(join(dir, file), instrument(file, readFileSync(join(dir, file), 'utf8'), funcs));
  writeFileSync(join(dir, 'probe.cjs'), probe);
  const env = { ...process.env, NODE_PATH: join(tmpdir(), 'runtime-multer/node_modules') };
  const result = spawnSync(process.execPath, [join(dir, 'probe.cjs')], { cwd: dir, env, encoding: 'utf8', timeout: 15000 });
  rmSync(dir, { recursive: true, force: true });
  if (result.status !== 0) throw Error(result.stderr || `probe exited ${result.status}`);
  const lines = result.stdout.trim().split('\n');
  const data = JSON.parse(lines.find((l) => l.startsWith('RESULT ')).slice(7));
  return { data, trace: lines.filter((l) => l.startsWith('\u0001TRACE ')).map((l) => l.slice(7)) };
}
const original = run(source, false);
if (original.data.error || original.data.file !== 'small0.dat' || original.data.size !== 1778) throw Error(`Multipart upload did not complete faithfully: ${JSON.stringify(original.data)}`);
if (original.data.context !== null) throw Error(`Expected original middleware to lose the request context; observed ${JSON.stringify(original.data)}`);
const fixed = run(patched(), false);
if (fixed.data.error || fixed.data.file !== 'small0.dat' || fixed.data.size !== 1778 || fixed.data.context !== 'trace-7') throw Error(`Reference fix did not preserve context and upload: ${JSON.stringify(fixed.data)}`);
const traced = run(source, true);
if (JSON.stringify(traced.data) !== JSON.stringify(original.data)) throw Error('Instrumentation changed the original result');
if (!isSubsequence(issue.goldTrace, traced.trace)) throw Error(`Observed calls do not follow issue.goldTrace: ${traced.trace.join(' -> ')}`);
console.log('PASS: captured file upload succeeds before and after; original callback loses trace-7, exact AsyncResource fix restores it.');
console.log(`BEFORE ${JSON.stringify(original.data)}`);
console.log(`AFTER ${JSON.stringify(fixed.data)}`);
console.log(`TRACE ${traced.trace.join(' -> ')}`);
