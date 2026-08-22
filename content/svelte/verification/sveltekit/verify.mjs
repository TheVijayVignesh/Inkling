#!/usr/bin/env node
// SvelteKit 3 uses #lib where SvelteKit 2 used $lib; the app uses #lib and the behaviour checked is the same.
// Verifies the nine Svelte Stage 1 SvelteKit questions by running a real SvelteKit 3 app (./app): routing, load,
// form actions, +server handlers, server-only modules, error pages and invalidation. Each question's choices become
// observed facts (true/false), compared with the answer key in content/svelte/pack.json.
//
//   node content/svelte/verification/sveltekit/verify.mjs
//
// Needs $TMPDIR/inkling-kit/node_modules with @sveltejs/kit 3.0.1 installed and vite, svelte and
// @sveltejs/vite-plugin-svelte linked from the repo (approved 2026-10-13; see SOURCE notes in results.json), plus
// Google Chrome for the browser checks (PW_CHROMIUM_PATH overrides the path). Writes results.json and log.txt here.
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..', '..', '..');
const kit = join(tmpdir(), 'inkling-kit');
const vite = join(kit, 'node_modules', 'vite', 'bin', 'vite.js');
if (!existsSync(join(kit, 'node_modules', '@sveltejs', 'kit'))) {
  console.error(`SvelteKit is not installed in ${kit} (see the header).`);
  process.exit(2);
}
const { chromium } = (await import(join(repo, 'node_modules', '@playwright', 'test', 'index.js'))).default;
const PORT = 5199;
const base = `http://localhost:${PORT}`;
const log = [];
const say = (s) => (log.push(s), console.log(s));

/** A fresh copy of the app under the kit folder (so it resolves the kit's node_modules), with extra files. */
function appCopy(name, extra = {}) {
  const dir = join(kit, `app-${name}`);
  rmSync(dir, { recursive: true, force: true });
  cpSync(join(here, 'app'), dir, { recursive: true });
  // Kept as vite.config.kit.js in the repo so the repo's own svelte-check doesn't load it.
  renameSync(join(dir, 'vite.config.kit.js'), join(dir, 'vite.config.js'));
  for (const [f, text] of Object.entries(extra)) {
    mkdirSync(dirname(join(dir, f)), { recursive: true });
    writeFileSync(join(dir, f), text);
  }
  return dir;
}

function builds(dir) {
  const r = spawnSync(process.execPath, [vite, 'build'], { cwd: dir, encoding: 'utf8', timeout: 180_000 });
  return { ok: r.status === 0, out: r.stdout + r.stderr };
}

// ---- server-only modules (svelte-s1-server-b, and load-c choice 2) ----
const plain = '<p>orders</p>\n';
const imp = "import { db } from '#lib/server/db.js';";
const VARIANTS = [
  ['src/routes/orders/+page.server.js', { 'src/routes/orders/+page.server.js': `${imp}\nexport function load() { return { db }; }\n`, 'src/routes/orders/+page.svelte': plain }],
  ['src/routes/orders/+page.svelte', { 'src/routes/orders/+page.svelte': `<script>${imp}</script>\n<p>{db}</p>\n` }],
  ['src/routes/api/orders/+server.js', { 'src/routes/api/orders/+server.js': `${imp}\nexport function GET() { return new Response(db); }\n` }],
  ['src/routes/orders/+page.js', { 'src/routes/orders/+page.js': `${imp}\nexport function load() { return { db }; }\n`, 'src/routes/orders/+page.svelte': plain }],
  ['src/hooks.server.js', { 'src/hooks.server.js': `${imp}\nexport async function handle({ event, resolve }) { event.locals.db = db; return resolve(event); }\n` }],
  [
    'src/lib/format.js',
    {
      'src/lib/format.js': `${imp}\nexport const label = (s) => s + db.length;\n`,
      'src/routes/+page.svelte': "<script>import { label } from '#lib/format.js';</script>\n<p>{label('home')}</p>\n",
    },
  ],
];
const buildOk = [];
for (const [i, [file, extra]] of VARIANTS.entries()) {
  const r = builds(appCopy(`build-${i}`, extra));
  buildOk.push(r.ok);
  say(`build with #lib/server imported from ${file}: ${r.ok ? 'succeeds' : 'fails'}${r.ok ? '' : ` (${/server_only_import|Cannot import[^\n]*/.exec(r.out)?.[0] ?? r.out.split('\n').filter(Boolean).at(-1)})`}`);
}

// ---- dev server + browser ----
const dir = appCopy('dev');
const server = spawn(process.execPath, [vite, 'dev', '--port', String(PORT), '--strictPort'], { cwd: dir, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, INKLING_SECRET: 's3cret' } });
let serverOut = '';
server.stdout.on('data', (d) => (serverOut += d));
server.stderr.on('data', (d) => (serverOut += d));
const until = async (fn, ms = 20_000) => {
  const end = Date.now() + ms;
  for (;;) {
    try {
      if (await fn()) return;
    } catch {}
    if (Date.now() > end) throw new Error('timed out');
    await new Promise((r) => setTimeout(r, 150));
  }
};
const facts = {};
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
try {
  await until(async () => (await fetch(base + '/')).ok, 60_000);
  const get = async (path, init) => {
    const r = await fetch(base + path, init);
    return { status: r.status, text: await r.text() };
  };
  const rendered = (html) => /<p id="file">([^<]*)<\/p>/.exec(html)?.[1];

  // routing-a: which file renders /projects/42/settings
  const ra = rendered((await get('/projects/42/settings')).text);
  say(`/projects/42/settings renders ${ra}`);
  facts['svelte-s1-routing-a'] = ['projects/[id]', 'settings/[id]', 'projects', 'projects/[id]/settings'].map((f) => f === ra);

  // routing-b: which URLs [category]/[id] renders
  const rb = [];
  for (const url of ['/shop/shoes/17', '/shop/hats/blue-cap', '/shop/shoes', '/shop/shoes/17/reviews', '/shop/17']) {
    const r = await get(url);
    const f = r.status === 200 ? rendered(r.text) : `${r.status}`;
    say(`${url} -> ${f}`);
    rb.push(f === 'shop/[category]/[id]');
  }
  facts['svelte-s1-routing-b'] = rb;

  // server-a: DELETE on a +server.js without DELETE
  const del = await get('/api/notes', { method: 'DELETE' });
  say(`DELETE /api/notes -> ${del.status}`);
  facts['svelte-s1-server-a'] = [del.status === 404, false, del.status === 405, del.status === 500];

  // errors-b: error(404) in blog/[slug] load
  const eb = await get('/blog/missing');
  const which = /id="err">([^<]*)</.exec(eb.text)?.[1] ?? (/id="fallback"/.test(eb.text) ? 'error.html' : 'none');
  say(`/blog/missing -> ${eb.status}, rendered by: ${which}`);
  facts['svelte-s1-errors-b'] = [which.startsWith('root error'), which === 'blog error', which === 'error.html', which === 'none'];

  const page = await browser.newPage();
  // load-c
  const before = serverOut.length;
  await page.goto(base + '/reports');
  const ssrUniversal = serverOut.slice(before).includes('[universal-load] server');
  const dbShown = await page.textContent('#db');
  await page.goto(base + '/');
  await page.waitForLoadState('networkidle');
  const dataRequests = [];
  page.on('request', (r) => r.url().includes('__data.json') && dataRequests.push(r.url()));
  const beforeNav = serverOut.length;
  await page.click('#to-reports');
  await page.waitForSelector('#where');
  const whereClient = await page.textContent('#where');
  const serverRanOnNav = serverOut.slice(beforeNav).includes('[server-load] window=undefined');
  say(`/reports SSR: universal load ran on the server: ${ssrUniversal}; server load read ${dbShown}`);
  say(`client navigation: universal load ran in the ${whereClient}; server load ran on the server: ${serverRanOnNav}; __data.json requests: ${dataRequests.length}`);
  facts['svelte-s1-load-c'] = [
    dbShown?.trim() === 'secret-db s3cret' && buildOk[0],
    whereClient === 'browser',
    buildOk[3],
    !(serverRanOnNav && dataRequests.length > 0),
    !ssrUniversal,
  ];

  // actions-c: use:enhance with fail(400)
  await page.goto(base + '/subscribe');
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => (window.__sameDocument = true));
  await page.fill('input[name=email]', 'ana.example.com');
  await page.click('#go');
  await page.waitForSelector('#error');
  const formJson = await page.textContent('#form');
  const same = await page.evaluate(() => window.__sameDocument === true);
  const dataText = await page.textContent('#data');
  const errPage = (await page.$('#err')) !== null;
  say(`enhanced failed submit: form=${formJson}; same document=${same}; data=${dataText}; error page=${errPage}`);
  facts['svelte-s1-actions-c'] = [
    formJson === JSON.stringify({ email: 'ana.example.com', error: 'Invalid email' }) && (await page.textContent('#error')) === 'Invalid email',
    same,
    dataText !== 'page-data',
    errPage,
    !same,
  ];

  // invalidation-b: which invalidate() call reruns a load that fetched /api/tasks?status=open
  const reran = [];
  for (let i = 0; i < 4; i++) {
    await page.goto(base + '/tasks');
    await page.waitForLoadState('networkidle');
    const r0 = await page.textContent('#runs');
    await page.click(`#k${i}`);
    await page.waitForTimeout(400);
    const r1 = await page.textContent('#runs');
    reran.push(r1 !== r0);
  }
  say(`invalidate reruns the load for: ${['app:tasks', '/api/tasks', '/api/tasks?status=open', '/tasks'].filter((_, i) => reran[i]).join(', ') || 'none'}`);
  facts['svelte-s1-invalidation-b'] = reran;

  // invalidation-c: unawaited POST then invalidate
  await page.goto(base + '/board');
  await page.waitForLoadState('networkidle');
  const loads0 = await page.textContent('#loads');
  await page.click('#add');
  await page.waitForTimeout(250);
  const loads1 = await page.textContent('#loads');
  const countSoon = await page.textContent('#count');
  await page.waitForTimeout(700);
  const countLater = await page.textContent('#count');
  await page.reload();
  const countAfterRefresh = await page.textContent('#count');
  say(`board: load reran without navigation: ${loads1 !== loads0}; cards right after: ${countSoon}; 0.95 s later: ${countLater}; after refresh: ${countAfterRefresh}`);
  facts['svelte-s1-invalidation-c'] = [
    loads1 !== loads0 && countSoon === '0' && countAfterRefresh === '1',
    loads1 === loads0,
    loads1 === loads0,
    loads1 === loads0,
  ];

  // server-b: which files may import $lib/server
  facts['svelte-s1-server-b'] = buildOk;
} finally {
  await browser.close();
  server.kill();
}

// ---- compare with the answer keys ----
const pack = JSON.parse(readFileSync(join(repo, 'content', 'svelte', 'pack.json'), 'utf8'));
const results = {};
let failed = 0;
for (const [id, observed] of Object.entries(facts)) {
  const q = pack.questions.find((x) => x.id === id);
  const key = q.type === 'mcq' ? q.choices.map((_, i) => i === q.answerKey.correct) : q.choices.map((_, i) => q.answerKey.correct.includes(i));
  const pass = JSON.stringify(key) === JSON.stringify(observed);
  if (!pass) failed++;
  results[id] = { pass, observed, key };
  say(`${pass ? 'PASS' : 'FAIL'} ${id}: observed ${JSON.stringify(observed)}${pass ? '' : ` but the key says ${JSON.stringify(key)}`}`);
}
writeFileSync(join(here, 'results.json'), JSON.stringify({ kit: '@sveltejs/kit 3.0.1', results }, null, 2) + '\n');
writeFileSync(join(here, 'log.txt'), log.join('\n') + '\n');
process.exit(failed ? 1 : 0);
