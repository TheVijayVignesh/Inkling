// Svelte Chapter 5 · SvelteKit (scope B rework, 2026-10-14; audit fix WP-SV-5, 2026-10-21). Assumes JavaScript Chapters 0–5 and Svelte Chapters 0–4.
// SvelteKit 3 naming (`#lib`, `$app/env/private`, `$app/state`, `defineParams`). Route files only run inside a SvelteKit app, so examples are shown as
// the real files and the build runs their functions as plain JavaScript (imports removed, SvelteKit helpers replaced by
// small stand-ins) to check what the text says. Facts follow svelte.dev/docs/kit; the checks were verified in a real
// SvelteKit 3.0.1 app (DECISIONS: SvelteKit questions) or against the docs where noted in their `verify.reasoning`.
const L = (...lines) => lines.join('\n');
const explain = (title, text, code, verify) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(verify ? { verify } : {}) });
/** Runs a route file's code as plain JS: drops imports and `export`, prepends `stubs`, appends `call`. */
const run = (code, call, output, stubs = '') => ({ js: [stubs, code.replace(/^import .*$/gm, '').replace(/^export /gm, ''), call].join('\n'), output });
/** The `load` function of a route file as a value (imports and `export` removed), so two files can both define `load`. */
const fn = (code) => `(() => { ${code.replace(/^import .*$/gm, '').replace(/^export /gm, '')}\nreturn load; })()`;
const ERR = "function error(status, message) { throw { status, message }; }\nfunction redirect(status, location) { throw { status, location }; }";
const watch = (text, code) => ({ kind: 'watch', text, ...(code ? { code } : {}) });
const gotcha = { kind: 'gotcha' };
const recap = (...points) => ({ kind: 'recap', points });
const docs = (path, title) => ({ title: `Svelte docs: ${title}`, url: `https://svelte.dev/docs/svelte/${path}` });
const kit = (path, title) => ({ title: `SvelteKit docs: ${title}`, url: `https://svelte.dev/docs/kit/${path}` });
const reasoned = (prompt, choices, correct, reveal, reasoning) => ({ kind: 'guess', prompt, choices, correct, reveal, verify: { reasoning } });

const nextId = L('// src/routes/invoices/[id]/+page.js', 'export function load({ params }) {', '  const nextId = params.id + 1;', '  const asNumber = Number(params.id) + 1;', '  return { nextId, asNumber };', '}');
const rest = L('// src/routes/docs/[...path]/+page.js', 'export function load({ params }) {', "  return { segments: params.path.split('/') };", '}');
const matcher = L('// src/params.js', "import { defineParams } from '@sveltejs/kit/params';", '', 'export const params = defineParams({', '  integer: (param) => (/^\\d+$/.test(param) ? param : undefined),', '});', '', '// src/routes/items/[id=integer]/+page.svelte   /items/42', '// src/routes/items/[slug]/+page.svelte         /items/new', '// src/routes/[[lang]]/home/+page.svelte        /home, /fr/home');
const groups = L('src/routes/', '├── +layout.svelte', '├── (app)/', '│   ├── +layout.svelte', '│   ├── dashboard/', '│   │   └── +page.svelte', '│   └── settings/', '│       └── +page@.svelte', '└── (shop)/', '    └── cart/', '        └── +page.svelte');
const eventLoad = L('// src/routes/search/+page.js', 'export async function load({ url, fetch }) {', "  const q = url.searchParams.get('q') ?? '';", "  const res = await fetch('/api/search?q=' + encodeURIComponent(q));", '  return { q, hits: await res.json() };', '}');
const merge = L('// src/routes/+layout.js', 'export function load() {', "  return { site: { name: 'Inkling', theme: 'dark' }, user: { name: 'Ada' } };", '}', '', '// src/routes/pricing/+page.js', 'export function load() {', "  return { site: { name: 'Pricing' } };", '}');
const layoutOnly = L('export function load() {', "  return { site: { name: 'Inkling', theme: 'dark' }, user: { name: 'Ada' } };", '}');
const pageOnly = L('export function load() {', "  return { site: { name: 'Pricing' } };", '}');
const parent = L('// src/routes/inbox/+page.js', 'export async function load({ parent }) {', "  const stats = fetch('/api/stats');", '  const { user } = await parent();', "  return { greeting: 'Hi ' + user.name, user: { name: 'Guest' } };", '}');
const bothServer = L('// src/routes/team/+page.server.js', 'export function load() {', "  return { members: 2, since: new Date('2020-01-01') };", '}');
const bothUniversal = L('// src/routes/team/+page.js', 'export function load({ data }) {', "  return { ...data, label: data.members + ' members' };", '}');
const total = L('// src/routes/api/total/+server.js', 'export async function POST({ request }) {', '  const { qty } = await request.json();', '  if (!Number.isInteger(qty) || qty < 1) {', "    return Response.json({ error: 'qty must be a positive integer' }, { status: 400 });", '  }', '  return Response.json({ total: qty * 12 }, { status: 201 });', '}');
const hooks = L('// src/hooks.server.js', 'export async function handle({ event, resolve }) {', "  event.locals.user = { name: 'Ana' };", '  return resolve(event);', '}', '', '// src/routes/account/+page.server.js (called by resolve)', 'export function load({ locals }) {', "  return { name: locals.user?.name ?? 'guest' };", '}');
const seq = L('// src/hooks.server.js', "import { sequence } from '@sveltejs/kit/hooks';", '', 'const authenticate = async ({ event, resolve }) => {', "  event.locals.user = { name: 'Ana' };", '  return resolve(event);', '};', 'const greet = async ({ event, resolve }) => {', "  event.locals.hello = 'Hi ' + event.locals.user.name;", '  return resolve(event);', '};', '', 'export const handle = sequence(authenticate, greet);');
const signin = L('// src/hooks.server.js', 'export async function handle({ event, resolve }) {', "  const id = event.cookies.get('session');", '  event.locals.user = id ? await findUser(id) : null;', '  return resolve(event);', '}', '', '// src/routes/api/orders/+server.js', 'export function GET({ locals }) {', "  if (!locals.user) return Response.json({ error: 'sign in' }, { status: 401 });", '  return Response.json({ orders: [] });', '}');
const action = L('// src/routes/todos/+page.server.js', "import { fail } from '@sveltejs/kit';", "const todos = ['Buy milk', 'Call Ana'];", '', 'export const actions = {', '  add: async ({ request }) => {', '    const data = await request.formData();', "    const title = data.get('title')?.trim();", '    if (!title) return fail(400, { title });', '    todos.push(title);', '    return { success: true };', '  },', '};');
const enhanceForm = L('<script>', "  import { enhance } from '$app/forms';", '  let { form } = $props();', '</script>', '', '<form method="POST" use:enhance>', '  <input name="title" />', '  <button>Add</button>', '</form>', '<p>{form?.message}</p>');
const applyForm = L('<script>', "  import { enhance, applyAction } from '$app/forms';", '  let { form } = $props();', '', '  const keepFields = () => async ({ result }) => {', '    await applyAction(result);', '  };', '</script>', '', '<form method="POST" use:enhance={keepFields}>', '  <input name="title" />', '  <button>Add</button>', '</form>');
const blog = L('// src/routes/blog/[slug]/+page.server.js', "import { error } from '@sveltejs/kit';", "const posts = [{ slug: 'hello', title: 'Hello' }];", '', 'export function load({ params }) {', '  const post = posts.find((p) => p.slug === params.slug);', "  if (!post) error(404, 'Post not found');", '  return { title: post.title };', '}');
const guard = L('// src/routes/admin/+layout.server.js', "import { error, redirect } from '@sveltejs/kit';", '', 'export function load({ locals, url }) {', '  if (!locals.user) {', "    redirect(303, '/login?next=' + encodeURIComponent(url.pathname));", '  }', "  if (locals.user.role !== 'admin') error(403, 'Admins only');", '  return { user: locals.user };', '}');
const swallowed = L('// src/routes/invoices/[id]/+page.server.js', "import { error } from '@sveltejs/kit';", '', 'export async function load({ params }) {', '  try {', '    const invoice = null;', "    if (!invoice) error(404, 'Invoice not found');", '    return { invoice };', '  } catch {', "    error(500, 'Could not load invoice');", '  }', '}');
const rethrown = L('// src/routes/invoices/[id]/+page.server.js', "import { error, isHttpError, isRedirect } from '@sveltejs/kit';", "import { findInvoice } from '#lib/server/invoices.js';", '', 'export async function load({ params }) {', '  try {', '    const invoice = await findInvoice(params.id);', "    if (!invoice) error(404, 'Invoice not found');", '    return { invoice };', '  } catch (e) {', '    if (isHttpError(e) || isRedirect(e)) throw e;', "    error(500, 'Could not load invoice');", '  }', '}');
const predicate = L("import { invalidate } from '$app/navigation';", '', '// every load that depends on a URL under /api/tasks', "invalidate((url) => url.pathname.startsWith('/api/tasks'));", '', '// exactly the path /api/tasks, whatever the query', "invalidate((url) => url.pathname === '/api/tasks');");
const navigation = L('<script>', "  import { goto, afterNavigate } from '$app/navigation';", "  import { page } from '$app/state';", '', "  afterNavigate(() => console.log('now at', page.url.pathname));", '</script>', '', "<button onclick={() => goto('/boards/2')}>Board 2</button>", '<p>Path: {page.url.pathname}</p>');
const untracked = L('// src/routes/+layout.js', 'export function load({ url, untrack }) {', "  const tab = url.searchParams.get('tab') ?? 'intro';", '  const where = untrack(() => url.pathname);', '  return { tab, where };', '}');
const projectTree = L('my-app/', '├── src/', '│   ├── routes/         pages, layouts, endpoints', '│   ├── lib/            shared code', '│   ├── params.js       route matchers', '│   ├── env.js          environment variables', '│   ├── hooks.server.js', '│   └── app.html        page template', '├── static/             files served as they are', '├── package.json        scripts, dependencies, "imports"', '└── vite.config.js     SvelteKit options, adapter');
const ordersTree = L('src/routes/orders/', '├── +page.svelte        draws the table', '├── +page.server.js     load (data) and actions (forms)', '├── +server.js          POST handler for JSON clients', '└── +error.svelte       draws failures in this folder');
const envFile = L('// package.json (excerpt)', '//   "imports": { "#lib/*": "./src/lib/*" }', '', '// src/env.js', "import { defineEnvVars } from '@sveltejs/kit/env';", '', 'export const variables = defineEnvVars({', '  API_KEY: {},', '  SITE_NAME: { public: true },', '});', '', '// src/routes/+page.svelte (script)', "//   import { SITE_NAME } from '$app/env/public';", "//   import { price } from '#lib/format.js';");
const viteConfig = L('// vite.config.js', "import adapter from '@sveltejs/adapter-node';", "import { sveltekit } from '@sveltejs/kit/vite';", "import { defineConfig } from 'vite';", '', 'export default defineConfig({', '  plugins: [', '    sveltekit({', '      adapter: adapter(),', "      csrf: { trustedOrigins: ['https://partner.example'] },", '    }),', '  ],', '});');
const handleChunk = L('// src/hooks.server.js', 'export async function handle({ event, resolve }) {', "  console.log('in', event.url.pathname);", '  const response = await resolve(event, {', "    transformPageChunk: ({ html }) => html.replace('%lang%', 'en'),", '  });', "  console.log('out', response.status);", '  return response;', '}');
const pageOptions = L('// src/routes/about/+page.js', 'export const prerender = true;', '', '// src/routes/app/+layout.js', 'export const ssr = false;', '', '// src/routes/legal/+page.js', 'export const csr = false;');
const tryLoad = (fn, args) => `try { console.log(JSON.stringify(${fn}(${args}))); } catch (e) { console.log(JSON.stringify(e)); }`;

// ---- svelte-frontier: edges that the build's compiler call or a browser cannot run end to end. Component code that needs a flag is shown
// as a file and the build compiles it with `compile()` in a module probe (with and without the flag); Kit files run with stand-ins.
const probe = (src, body) => `import { compile } from 'svelte/compiler';\nconst src = ${JSON.stringify(src)};\n${body}`;
const asText = { as: 'sample.txt' };
const asyncPage = L('<script>', '  let id = $state(1);', "  const getUser = async (n) => ({ name: 'user ' + n });", '</script>', '', '<button onclick={() => id++}>Next</button>', '', '<svelte:boundary>', '  <p>{(await getUser(id)).name}</p>', '  {#snippet pending()}<p>loading...</p>{/snippet}', '</svelte:boundary>');
const asyncProbe = "let first;\ntry { compile(src, { generate: 'client', filename: 'A.svelte' }); first = 'compiled'; } catch (e) { first = e.code; }\ncompile(src, { generate: 'client', filename: 'A.svelte', experimental: { async: true } });\nconsole.log(first);\nconsole.log('compiled with the flag');";
const elementPage = L('<svelte:options', '  customElement={{', "    tag: 'user-card',", "    shadow: 'open',", "    props: { index: { attribute: 'element-index', reflect: true, type: 'Number' } },", '  }}', '/>', '', '<script>', "  let { index = 0, name = 'world' } = $props();", '</script>', '', '<p>{name} is number {index}</p>');
const elementProbe = "const code = compile(src, { generate: 'client', filename: 'U.svelte', customElement: true }).js.code.replace(/\\s+/g, ' ');\nconsole.log(code.includes(\"define('user-card'\"), code.includes(\"index: { attribute: 'element-index', reflect: true, type: 'Number' }\"), code.includes(\"mode: 'open'\"));\nconsole.log(compile(src, { generate: 'client', filename: 'U.svelte' }).warnings.map((w) => w.code).join());";
const htmlPage = L('<script>', "  let { bio = '<b>hello</b>' } = $props();", '</script>', '', '<p>{bio}</p>', '<p>{@html bio}</p>');
// jsdom has no HTMLMediaElement, which Svelte's on: handlers look up; a one-line shim file stands in for it.
const shimFiles = { 'App.svelte': "<script>import './shim.js'; import Label from './Label.svelte';</script><Label />", 'shim.js': 'globalThis.HTMLMediaElement ??= class HTMLMediaElement {};' };
const legacyPage = L('<script>', '  export let step = 2;', '  let count = 0;', '  $: double = count * step;', '</script>', '', '<button on:click={() => (count += step)}>', '  {count} x {step} = {double}', '</button>');
const runesPage = L('<script>', '  let { step = 2 } = $props();', '  let count = $state(0);', '  const double = $derived(count * step);', '</script>', '', '<button onclick={() => (count += step)}>', '  {count} x {step} = {double}', '</button>');
const remoteFile = L('// src/routes/likes.remote.js', "import { query, command } from '$app/server';", "import * as v from 'valibot';", '', 'const likes = new Map(); // stands in for a database', '', 'export const getLikes = query(v.string(), async (id) => likes.get(id) ?? 0);', '', 'export const addLike = command(v.string(), async (id) => {', '  likes.set(id, (likes.get(id) ?? 0) + 1);', '});', '', '// a component:  {await getLikes(item.id)}', '//                <button onclick={() => addLike(item.id)}>');
const snapshotPage = L('<script>', "  import { snapshot } from '$app/navigation';", "  let comment = $state('');", '', '  snapshot({', '    capture: () => comment,', '    restore: (value) => (comment = value),', '  });', '</script>', '', '<textarea bind:value={comment}></textarea>');

export const sources = {
  'svelte-routing': [kit('routing', 'Routing'), kit('advanced-routing#Matching', 'Advanced routing: matchers'), kit('advanced-routing#Advanced-layouts', 'Advanced routing: groups and layouts')],
  'svelte-load': [kit('load', 'Loading data (streaming, universal and server load)'), kit('routing#layout', 'Routing: layouts'), kit('server-only-modules', 'Server-only modules')],
  'svelte-server': [kit('routing#server', 'Routing: +server'), kit('hooks', 'Hooks'), kit('server-only-modules', 'Server-only modules'), kit('auth', 'Auth')],
  'svelte-actions': [kit('form-actions', 'Form actions'), kit('form-actions#Progressive-enhancement', 'Progressive enhancement'), kit('configuration', 'Configuration (csrf)'), { title: 'MDN: The form element', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/form' }],
  'svelte-errors': [kit('errors', 'Errors'), kit('load#Redirects', 'Loading data: redirects'), kit('routing#error', 'Routing: +error'), { title: 'MDN: 303 See Other', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/303' }],
  'svelte-invalidation': [kit('load#Rerunning-load-functions', 'Rerunning load functions'), kit('$app-navigation', '$app/navigation'), kit('$app-state', '$app/state')],
  'svelte-frontier': [docs('await-expressions', 'await expressions'), docs('custom-elements', 'Custom elements'), docs('v5-migration-guide', 'Svelte 5 migration guide'), kit('remote-functions', 'Remote functions')],
  'svelte-project': [kit('project-structure', 'Project structure'), kit('configuration', 'Configuration and adapter'), kit('hooks', 'Hooks'), kit('page-options', 'Page options')],
};

export default {
  'svelte-routing': [
    explain(
      'SvelteKit: from components to an app',
      'Svelte builds components; SvelteKit builds whole web apps from them. It decides which page to show for each URL (routing), loads the data a page needs, runs code on a server, handles forms and errors. This course teaches SvelteKit 3. A SvelteKit app is a project of files in agreed places, and SvelteKit calls the functions in them when a request arrives, so these files run only inside such an app. The lessons show them as file listings; the preview in each Watch it run step is only a stand-in component with sample data.',
    ),
    reasoned('A file is at `src/routes/blog/[slug]/+page.svelte`. Which URL does it render?', ['/blog/[slug]', '/blog/hello-world (any value for slug)', '/src/routes/blog'], 1, 'A bracketed folder is a parameter: it matches any one path segment, available as `params.slug`.', 'SvelteKit routing docs: [param] directories define dynamic route parameters.'),
    explain(
      'Folders are URLs',
      'The folders inside `src/routes` mirror the URL paths. A `+page.svelte` file in a folder is the page for that folder\'s path: `src/routes/+page.svelte` is the home page /, `src/routes/about/+page.svelte` is /about, and `src/routes/projects/[id]/settings/+page.svelte` is /projects/42/settings. Each part of the path between slashes, called a segment, matches one folder level. A URL whose segments don\'t lead to a folder with a `+page.svelte` gets the 404 Not Found page. Other files in route folders are ignored by the router.',
    ),
    explain(
      'Parameters are strings',
      'A folder name in square brackets, such as `[id]`, is a parameter: it matches any one segment. SvelteKit calls the route\'s `load` function (next lesson) with one object whose `params` member holds the values; `load({ params })` picks `params` out of that object. Values come from the URL text, so they are always strings: for /invoices/9, `params.id` is \'9\', and `params.id + 1` joins text to make 91. Convert first, `Number(params.id)`, and check the result is a valid number before trusting it. What `load` returns reaches the page as its `data` prop.',
      nextId,
      run(nextId, "console.log(JSON.stringify(load({ params: { id: '9' } })));", '{"nextId":"91","asNumber":10}'),
    ),
    explain(
      'Rest parameters',
      'A folder named `[...path]` is a rest parameter: it matches any number of segments, slashes included, and `params.path` holds them all as one string. For /docs/guides/setup/linux, `params.path` is guides/setup/linux. Splitting it at the slashes with `split(\'/\')` gives an array of the segments, 3 here. It also matches zero segments: for /docs, `params.path` is an empty string, and splitting that gives an array of length 1, not 0. Rest parameters suit documentation pages or file browsers, where the depth varies.',
      rest,
      run(rest, "console.log(load({ params: { path: 'guides/setup/linux' } }).segments.length, load({ params: { path: '' } }).segments.length);", '3 1'),
    ),
    explain(
      'Matchers and optional parameters',
      '`[slug]` also takes /items/rocketship when you wanted numbers. A param matcher narrows it. In SvelteKit 3 you define matchers in `src/params.js` with `defineParams`; a matcher returns the value to accept it, or nothing to reject it. You name it in the folder, `[id=integer]`. If the matcher rejects, SvelteKit tries the other routes, and only then gives 404; routes whose parameter has a matcher rank above plain ones. Double brackets, `[[lang]]`, make a parameter optional: `[[lang]]/home` serves both /home and /fr/home, and `params.lang` is undefined for the first.',
      matcher,
      run(matcher, "console.log(params.integer('42'), params.integer('new'));", '42 undefined', 'const defineParams = (m) => m;'),
    ),
    explain(
      'Groups, layouts and special files',
      'A `+layout.svelte` wraps the pages below it with shared parts such as a header. A folder in parentheses, `(app)`, is a group: its routes share a layout, but the name adds nothing to the URL, so the dashboard is /dashboard. A page named `+page@.svelte` skips the groups\' layouts and uses the root layout only. The files SvelteKit treats specially are `+page.svelte`, `+page.js`, `+page.server.js`, `+layout.svelte`, `+layout.js`, `+layout.server.js`, `+error.svelte` and `+server.js`; any other file in a route folder is ignored, so components can sit beside their page.',
      groups,
    ),
    watch('Press "Render the snippet": this preview is only a stand-in component with sample data, showing the `data.name` the load function would return for /projects/7. The SvelteKit files are in the listings above.', L('<script>', "  let { data = { name: 'Project 7' } } = $props();", '</script>', '', '<h1>{data.name}</h1>')),
    gotcha,
    recap(
      'Folders in `src/routes` are URL paths; `+page.svelte` is the page for its folder, and unmatched URLs give 404.',
      '`[id]` matches one segment, `[...path]` zero or more, `[[lang]]` is optional; their values are strings.',
      '`[id=integer]` uses a matcher from `src/params.js`; `(group)` folders share a layout without changing the URL.',
    ),
  ],
  'svelte-load': [
    reasoned('A `+page.server.js` load returns `{ title: "Inventory" }`. Where does the page read it?', ['`data.title` from `$props()`', '`load.title`', 'An import from `+page.server.js`'], 0, 'SvelteKit runs load and passes its result to the page as the `data` prop.', 'SvelteKit docs (Loading data): the page receives the load result as `data`.'),
    explain(
      'load and the data prop',
      'A page often needs data before it can be shown. Next to `+page.svelte`, a `+page.js` (or `+page.server.js`) file can export a function named `load`. SvelteKit calls it before showing the page and passes what it returns to the page as the `data` prop: `let { data } = $props();`. `load` may be `async` and `await` other work, such as reading a database. The page never imports or calls `load` itself.',
      L('// src/routes/inventory/+page.js', 'export async function load() {', "  return { title: 'Inventory', items: ['Lamp', 'Desk'] };", '}', '', '// src/routes/inventory/+page.svelte', '//   let { data } = $props();', '//   <h1>{data.title}</h1>'),
      { js: L('async function load() {', "  return { title: 'Inventory', items: ['Lamp', 'Desk'] };", '}', 'const data = await load();', 'console.log(data.title, data.items.length);'), output: 'Inventory 2' },
    ),
    explain(
      'What load receives',
      'SvelteKit calls `load` with one object, the event, and `load({ url, fetch })` picks members out of it by name (destructuring). The ones used in this chapter: `params`, the route\'s parameter values; `url`, the requested URL, where `url.pathname` is its path (/search for /search?q=lamp) and `url.searchParams` its query; `fetch`, SvelteKit\'s own `fetch`, which also works while rendering on the server; `parent`, the layout data; `depends`, which registers a key (the last lesson). A server load also gets `locals` and `cookies`.',
      eventLoad,
      run(eventLoad, "const fetch = async (u) => ({ json: async () => [u] });\nconst data = await load({ url: new URL('http://x/search?q=a b'), fetch });\nconsole.log(data.q + ' | ' + data.hits[0]);", 'a b | /api/search?q=a%20b'),
    ),
    explain(
      'Layouts and merged data',
      'A `+layout.svelte` wraps every page in its folder and below; it shows the page where it writes `{@render children()}`. A `+layout.js` or `+layout.server.js` load provides data too. A page\'s `data` is all the layout loads above it and its own load merged into one object. The merge is shallow: when two return the same key, the page\'s value replaces the layout\'s whole value. In the example, both files export a function named `load`, and the page\'s `site` replaces the layout\'s, so `data.site.theme` is undefined, while `user` comes from the layout. With several layouts, the nearer one\'s key wins, and `parent()` (next) returns that merged result.',
      merge,
      {
        js: [
          `const layoutLoad = ${fn(layoutOnly)};`,
          `const pageLoad = ${fn(pageOnly)};`,
          'const data = { ...layoutLoad(), ...pageLoad() };',
          'console.log(data.site.name, data.site.theme, data.user.name);',
        ].join('\n'),
        output: 'Pricing undefined Ada',
      },
    ),
    explain(
      'Reading layout data: parent',
      'A page\'s `load` can read the data of the layout loads above it with `await parent()`. That is useful when its data depends on the layout\'s, such as a greeting for the signed-in user. The page\'s returned object is still merged on top afterwards, so a key it returns replaces the layout\'s: here the greeting uses the layout\'s user, Ada, but the page also returns `user`, so `data.user.name` is Guest. Awaiting `parent()` waits for the layout loads, so start independent work, like the `fetch` above it, first; otherwise the requests run one after another, a waterfall.',
      parent,
      run(parent, "const fetch = async () => ({});\nconst fromLayout = { user: { name: 'Ada' }, flags: ['beta'] };\nconst data = { ...fromLayout, ...(await load({ parent: async () => fromLayout })) };\nconsole.log(data.greeting + ', ' + data.user.name);", 'Hi Ada, Guest'),
    ),
    explain(
      'Universal and server load',
      'A `load` in `+page.js` is universal. On a first visit it runs on the server while rendering, then again in the browser while the page hydrates (becomes interactive), reusing the `fetch` responses; after that it runs in the browser whenever they follow a link to the page. So a `console.log` in it appears twice at first. One in `+page.server.js` runs only on the server: on a link click the browser asks the server to run it and receives the result, so the code is never bundled into the client (shipped to the browser). Secrets, such as database modules under `#lib/server` and private settings from `$app/env/private` (the server lesson explains both), belong there; `+page.js` can\'t use them.',
    ),
    explain(
      'Both files, and what crosses the wire',
      'A route may have both files. The server `load` runs first, and its result goes not to the page but to the universal `load`, as its `data` argument; the page receives what the universal one returns, so spread `data` to keep it. A server `load` must return data SvelteKit can serialise (turn into text to send to the browser). By default that is anything JSON can hold, plus `Date`, `Map`, `Set`, `BigInt` and `RegExp`; functions and instances of your own classes are not allowed. A promise inside the result is allowed: it streams in later, shown with `{#await}`, and needs JavaScript in the browser.',
      L(bothServer, '', bothUniversal),
      {
        js: [
          `const serverLoad = ${fn(bothServer)};`,
          `const universalLoad = ${fn(bothUniversal)};`,
          'const data = universalLoad({ data: serverLoad() });',
          'console.log(data.label, data.since.getFullYear());',
        ].join('\n'),
        output: '2 members 2020',
      },
    ),
    watch('Press "Render the snippet": this preview is only a stand-in component with sample `data`, a title and two items.', L('<script>', "  let { data = { title: 'Inventory', items: [{ id: 1, label: 'Lamp' }, { id: 2, label: 'Desk' }] } } = $props();", '</script>', '', '<h1>{data.title}</h1>', '<ul>', '  {#each data.items as item (item.id)}', '    <li>{item.label}</li>', '  {/each}', '</ul>')),
    gotcha,
    recap(
      '`load` receives one event object (`params`, `url`, `fetch`, `parent`...) and returns the page\'s data; the page reads it as `data` from `$props()`.',
      'Layout and page data merge shallowly; the page\'s keys replace the layout\'s. `await parent()` reads layout data but waits for it.',
      '`+page.js` runs on the server, then again while hydrating, then in the browser on links; `+page.server.js` only on the server, with serialisable results.',
      'With both files, the server result reaches the page through `data` in the universal `load`. A promise in a server result streams in later.',
    ),
  ],
  'svelte-server': [
    reasoned('A `+page.svelte` imports `#lib/server/db.js`. What happens?', ['It works, and the database code ships to the browser', 'The build fails', 'It works only on the server'], 1, 'SvelteKit refuses to let client code import server-only modules, so the build fails rather than leak them.', 'SvelteKit docs (Server-only modules): importing from lib/server in client code is a build error.'),
    explain(
      'Endpoints: +server.js',
      'A `+server.js` file makes a route that answers requests with data instead of a page: an API endpoint. It exports functions named after HTTP methods, the kind of request: `GET` to read, `POST` to create, `PUT`, `PATCH`, `DELETE`. Each receives the request event and returns a response; `Response.json(data, { status })` builds a JSON one. A request using a method the file doesn\'t export, such as DELETE here, gets 405 Method Not Allowed. Status 201 means created; 400 means the request was bad.',
      total,
      run(total, "for (const qty of [3, '3', 0, 2]) {\n  const res = await POST({ request: { json: async () => ({ qty }) } });\n  console.log(res.status);\n}", '201\n400\n400\n201'),
    ),
    explain(
      'Never trust request data',
      '`await request.json()` reads the request body, the data sent with the request, here JSON (a form post uses `request.formData()`). It gives whatever the client sent, and clients can send anything: a number as text, a negative amount, a missing field. Check every value before using it. `Number.isInteger(qty)` is false for the string \'3\', so { "qty": "3" } is refused, as is 0 with `qty < 1`. In the example, four requests give 201, 400, 400, 201: only two are accepted. Refuse bad input with a 400 response that says what was wrong.',
    ),
    explain(
      'Server-only code',
      'Secrets such as database passwords must never reach the browser. SvelteKit treats some modules as server-only: anything in a `server` folder outside `src/routes`, such as `src/lib/server` (imported as `#lib/server`), files with `.server` in the name, such as `secrets.server.js`, and `$app/env/private` (private settings). Only files that run solely on the server may import them: `+page.server.js`, `+layout.server.js`, `+server.js` and `src/hooks.server.js`. Importing one from `+page.svelte`, `+page.js`, or from any module those import, even indirectly (such as `src/lib/format.js` used by a page), is an error, so nothing leaks.',
    ),
    explain(
      'Hooks and locals',
      '`src/hooks.server.js` can export a `handle` function that SvelteKit calls for each request it handles (static files and prerendered pages are served without it), with the request `event` and a `resolve` function. `resolve(event)` runs the route, its loads and rendering, and returns the response. `event.locals` is an object for passing data, such as the signed-in user, from `handle` to the loads and endpoints of that request. Set it before calling `resolve`: anything assigned afterwards is too late, because the loads have already run. Here the order is right, so the page gets Ana. A variable at the top of a module is not per request: every visitor shares it until the server restarts.',
      hooks,
      run(hooks, "const event = { locals: {} };\nconsole.log(JSON.stringify(await handle({ event, resolve: (e) => load({ locals: e.locals }) })));", '{"name":"Ana"}'),
    ),
    explain(
      'More hooks: sequence, handleFetch, handleError',
      'Several `handle` functions combine with `sequence(first, second)` from \'@sveltejs/kit/hooks\': the code before `resolve` runs in the order given, and the code after it in reverse. In the example, `authenticate` sets the user before `greet` reads it. `handleFetch` can rewrite a server-side `fetch` made through SvelteKit, for example to call an API at an internal address. `handleError` runs for errors thrown while handling a request: log them there, and return a small object to decide what the visitor sees. Redirects never reach it.',
      seq,
      {
        js: [
          'const sequence = (...hs) => ({ event, resolve }) => hs.reduceRight((next, h) => (e) => h({ event: e, resolve: next }), resolve)(event);',
          seq.replace(/^import .*$/gm, '').replace(/^export /gm, ''),
          'const event = { locals: {} };',
          'console.log(await handle({ event, resolve: async (e) => e.locals.hello }));',
        ].join('\n'),
        output: 'Hi Ana',
      },
    ),
    explain(
      'Signing visitors in',
      'A common pattern: `handle` reads the session cookie with `event.cookies.get(...)`, looks the user up, and sets `event.locals.user`; every load and endpoint then checks that one place. Layouts do not protect endpoints: a `+layout` load never runs for a `+server.js` request, so each endpoint, or `handle` itself, must check `locals.user`. In the example, a visitor with a session cookie gets 200 from the orders endpoint, and one without gets 401 (not signed in).',
      signin,
      run(signin, "const visitor = (id) => ({ cookies: { get: () => id }, locals: {} });\nconst a = visitor('abc');\nawait handle({ event: a, resolve: async () => 0 });\nconst b = visitor(undefined);\nawait handle({ event: b, resolve: async () => 0 });\nconsole.log(GET(a).status, GET(b).status);", '200 401', "const findUser = async () => ({ name: 'Ana' });"),
    ),
    watch('Press "Render the snippet": this preview is only a stand-in component, showing the health endpoint\'s JSON as a page might.', L('<script>', "  let { health = { status: 'ok', users: 3 } } = $props();", '</script>', '', '<p>Status: {health.status}, {health.users} users</p>')),
    gotcha,
    recap(
      '`+server.js` exports handlers named after methods; a missing method gives 405. Validate every value from `request.json()`.',
      '`#lib/server`, `*.server.js` and `$app/env/private` may only be imported by server-only files.',
      'Set `event.locals` in `handle` before `resolve(event)`; `sequence` combines handlers, and layouts never guard `+server.js`. `locals` is per request; a module variable is shared by every visitor.',
    ),
  ],
  'svelte-actions': [
    reasoned('JavaScript is turned off in the browser. Does a form with a default action still submit?', ['Yes: it posts like a plain HTML form', 'No: actions need `use:enhance`', 'Only with `method="GET"`'], 0, 'Actions handle ordinary form posts; `use:enhance` only improves the experience when JavaScript is available.', 'SvelteKit docs (Form actions, progressive enhancement).'),
    explain(
      'Forms send named fields',
      'An HTML `<form method="POST">` sends its fields to the server when submitted, without any JavaScript: the browser does it, to the current URL unless the form has an `action` attribute. Only fields with a `name` attribute are sent, under that name; an input with just an `id` sends nothing. In SvelteKit, `+page.server.js` exports `actions`, functions that receive these posts. `await request.formData()` gives the fields, and `data.get(\'title\')` reads one by its name; a field that wasn\'t sent gives `null`. A form posting to the page runs the action called `default`.',
      L('// src/routes/tickets/+page.server.js', 'export const actions = {', '  default: async ({ request }) => {', '    const data = await request.formData();', "    return { title: data.get('title'), note: data.get('note') };", '  },', '};'),
      run(L('const actions = {', '  default: async ({ request }) => {', '    const data = await request.formData();', "    return { title: data.get('title'), note: data.get('note') };", '  },', '};'), "const fields = new Map([['title', 'Fix login']]);\nconst request = { formData: async () => ({ get: (k) => fields.get(k) ?? null }) };\nconsole.log(JSON.stringify(await actions.default({ request })));", '{"title":"Fix login","note":null}'),
    ),
    explain(
      'Results reach the page as form',
      'What an action returns is passed to the page as its `form` prop (`let { form } = $props();`), and the page is shown again with it. To report a problem, return `fail(400, { missing: true })` from \'@sveltejs/kit\': the status says the request failed, and the object becomes `form`, so the page can show "Title required". Tests such as `email.includes(\'@\')`, true when the text contains an @, decide when to fail. `String(x)` turns a value into text: `String(data.get(\'email\') ?? \'\')` is text even if the field is missing. A `fail` is not an error: it doesn\'t show the error page, and the page\'s `data` is unchanged. Without JavaScript, the browser gets the re-rendered page as the answer.',
    ),
    explain(
      'use:enhance',
      '`use:enhance` on the form, imported from \'$app/forms\', submits it in the background when JavaScript is on. (`use:` attaches behaviour to an element; here, the form.) The page stays where it is, with no full reload, and `form` is updated with the result. After a successful action it also clears the form and reruns the page\'s loads, so a list on the page shows the new item. After a `fail` it does neither: the fields keep what the visitor typed, and the loads stay as they were.',
      enhanceForm,
    ),
    explain(
      'Named actions',
      'A page can have several actions, exported by name. `action="?/add"` on the form calls the one named `add`, and a button\'s `formaction` can pick another. A page has either a `default` action or named ones, not both. Without JavaScript, the answer page then sits at /todos?/add instead of /todos. The `todos` array is module state: it lives as long as the server runs, unlike `locals`, which is rebuilt for each request. In the example, posting Tea, spaces only and Rice adds two todos, so the list has 4.',
      action,
      run(action, "for (const t of ['Tea', '   ', 'Rice']) {\n  const request = { formData: async () => ({ get: () => t }) };\n  console.log(JSON.stringify(await actions.add({ request })));\n}\nconsole.log(todos.length);", '{"success":true}\n{"status":400,"data":{"title":""}}\n{"success":true}\n4', 'const fail = (status, data) => ({ status, data });'),
    ),
    explain(
      'After a successful post',
      'An action can end with `redirect(303, \'/todos/7\')`, which works as in a load: the visitor goes to the new page. For other behaviour, give `use:enhance` a function that returns a callback. A returned callback replaces the default: call `update()` inside it to get the default back, or `applyAction(result)` to only put the result into `form` (and follow a redirect), without clearing the form or rerunning loads. In the example, the fields and loads are left alone.',
      applyForm,
    ),
    explain(
      'POST only, and the origin check',
      'Actions answer only POST. A form without `method="POST"` sends GET, which never runs an action, so the page just loads again. Posts from other sites are blocked too: in production, SvelteKit compares the request\'s `Origin` header with your own site and refuses a cross-site form post with 403 Forbidden (you may not do this). That defends against cross-site request forgery, where another site makes a visitor\'s browser submit your form. A site that must accept such posts lists their origins in `csrf.trustedOrigins` in its config.',
    ),
    watch('Press "Render the snippet": this preview is only a stand-in component, showing the message from `form` after a failed post.', L('<script>', "  let { form = { message: 'Write something first' } } = $props();", '</script>', '', '<form method="POST">', '  <textarea name="text"></textarea>', '  <button>Post</button>', '</form>', '<p>{form?.message}</p>')),
    gotcha,
    recap(
      'Forms send fields by `name`; an action reads them with `request.formData()`; its return value is the page\'s `form`, and `fail(status, data)` reports problems without an error page.',
      '`use:enhance` posts without a reload; on success it clears the form and reruns loads, on `fail` it does neither. `action="?/name"` calls a named action.',
      'Actions are POST only; cross-site form posts get 403 unless the origin is trusted.',
    ),
  ],
  'svelte-errors': [
    reasoned('A load function calls `error(404, "Not found")` inside a `try { … } catch {}`. What happens?', ['The 404 page is shown', 'The catch swallows it and load carries on', 'The build fails'], 1, '`error()` works by throwing; an empty catch catches it like any other exception.', 'SvelteKit docs: error() and redirect() throw; a try/catch must rethrow them.'),
    explain(
      'error() stops the load',
      '`error(404, \'Post not found\')`, from \'@sveltejs/kit\', throws: the `load` stops at that line, so code after it never runs. (`posts.find(fn)` returns the first item for which `fn` is true, or undefined.) SvelteKit shows an error page with that status and message: the closest `+error.svelte`, starting in the route\'s own folder and walking up, so `routes/blog/[slug]`, then `routes/blog`, then `routes`. For a failing layout load, the search starts above that layout. If the root layout\'s load fails, SvelteKit uses `src/error.html`, a plain static page.',
      blog,
      run(blog, `${tryLoad('load', "{ params: { slug: 'hello' } }")}\n${tryLoad('load', "{ params: { slug: 'missing' } }")}`, '{"title":"Hello"}\n{"status":404,"message":"Post not found"}', ERR),
    ),
    explain(
      'redirect() and the order of checks',
      '`redirect(303, \'/login\')` also throws, and sends the visitor to another URL instead of showing the page. Each helper ends the load where it is called, so the order of the checks decides what a visitor gets. This layout load guards everything under /admin. `url` is the requested URL, `url.pathname` its path; `encodeURIComponent` escapes characters such as `/` (it becomes `%2F`, so /admin gives %2Fadmin) so the path travels safely inside the query. An anonymous visitor is redirected before the role check; a member gets 403 Forbidden (you may not see this page); an admin gets the data.',
      guard,
      run(guard, `${tryLoad('load', "{ locals: {}, url: { pathname: '/admin/users' } }")}\n${tryLoad('load', "{ locals: { user: { role: 'member' } }, url: { pathname: '/admin/users' } }")}\n${tryLoad('load', "{ locals: { user: { role: 'admin' } }, url: { pathname: '/admin/users' } }")}`, '{"status":303,"location":"/login?next=%2Fadmin%2Fusers"}\n{"status":403,"message":"Admins only"}\n{"user":{"role":"admin"}}', ERR),
    ),
    explain(
      'Which redirect status',
      'The number tells the browser how to follow. 303 See Other means "fetch the new URL with GET", the right choice after a form post, because refreshing the new page then does not send the form again. 307 Temporary Redirect repeats the original method and body, so a POST would be sent again. 301 Moved Permanently says the move is forever: browsers and search engines remember it, so keep it for URLs that really moved. If the login page sends visitors back to the `next` value, follow it only when it starts with `/` and not `//`, or a link could send them to another site.',
    ),
    explain(
      'try/catch catches them too',
      'Since `error()` and `redirect()` work by throwing, a surrounding `try...catch` catches them like any other error. In the example, finding nothing calls `error(404, ...)` inside `try`, the `catch` catches it and calls `error(500, ...)`, so the visitor gets 500 instead of 404. Keep these calls outside `try` blocks, or rethrow what you didn\'t mean to catch (next part).',
      swallowed,
      run(swallowed, "try { await load({ params: { id: '999' } }); } catch (e) { console.log(e.status); }", '500', ERR),
    ),
    explain(
      'Rethrowing, and unexpected errors',
      'When a `try` must surround these calls, rethrow them: `isHttpError(e)` is true for what `error()` threw, `isRedirect(e)` for what `redirect()` threw. Only real failures then become your own answer. Any other error nobody expected, such as a TypeError, is unexpected: SvelteKit answers 500 with the generic message "Internal Error", hiding the details from visitors, and passes it to the `handleError` hook (previous lesson) for logging. In the example, a missing invoice gives 404, and a failing database 500.',
      rethrown,
      run(rethrown, "for (const id of ['999', '5']) {\n  try { await load({ params: { id } }); } catch (e) { console.log(e.status); }\n}", '404\n500', `${ERR}\nconst isHttpError = (e) => !(e instanceof Error) && e.message !== undefined;\nconst isRedirect = (e) => e.location !== undefined;\nconst findInvoice = async (id) => { if (id === '5') throw new TypeError('db down'); return null; };`),
    ),
    watch('Press "Render the snippet": this preview is only a stand-in component for the error page of a missing project, showing the status and message.', L('<script>', "  let { status = 404, message = 'Project not found' } = $props();", '</script>', '', '<h1>{status}</h1>', '<p>{message}</p>')),
    gotcha,
    recap(
      '`error(status, msg)` and `redirect(status, url)` throw, ending the load at that line; the closest `+error.svelte` shows the error, and `src/error.html` covers the root layout.',
      'After a form post, redirect with 303 (GET), not 307 or 301.',
      'A `try...catch` swallows them: keep them outside `try` or rethrow with `isHttpError`/`isRedirect`; other thrown errors become a generic 500.',
    ),
  ],
  'svelte-invalidation': [
    reasoned('A load calls `depends("app:board")`. Elsewhere, `invalidate("app:board")` runs. What happens?', ['That load runs again and the page gets fresh data', 'The server data is deleted', 'The whole page reloads'], 0, 'Invalidation marks the load\'s data as stale, so SvelteKit reruns it, without a full reload.', 'SvelteKit docs (Rerunning load functions).'),
    explain(
      'When loads run again',
      'Moving between pages by a link doesn\'t reload the whole app. SvelteKit reruns only the loads whose inputs changed. It tracks what each load used: a load reruns if a `params` value it read changed, a part of `url` it read changed, or it called `await parent()` and a parent load reran. So going from /boards/1 to /boards/2 reruns the page load of `boards/[id]`, which reads `params.id`, but not a layout load in `boards` that reads no params: the layout keeps its data, and only the page load runs once per move.',
    ),
    explain(
      'depends and invalidate',
      'To rerun loads on purpose, for example after data changed on the server, a load declares a dependency with `depends(\'app:board\')`, a made-up key of the form name:something. Calling `invalidate(\'app:board\')`, imported from \'$app/navigation\', reruns every load on the current page that depends on that key, layouts included, and the page shows the new data, without a reload. A universal load (`+page.js`, `+layout.js`) that calls `fetch(url)` depends on that exact URL, query included, so `invalidate(\'/api/cards?col=todo\')` matches it and `invalidate(\'/api/cards\')` doesn\'t. A server load never depends on a fetched URL: give it `depends(...)`.',
    ),
    explain(
      'Matching many URLs',
      '`invalidate` also accepts a function. SvelteKit calls it with the URL of each dependency of the page\'s loads, and reruns every load for which it returns true. That is how to match all of /api/tasks whatever its query: test `url.pathname`. `url.pathname.startsWith(\'/api/tasks\')` is true when the path begins with that text, so it also matches /api/tasks/7; `url.pathname === \'/api/tasks\'` matches that one path with any query. In the example, the first test is true for /api/tasks?status=open and /api/tasks/7 but false for /api/users; the second only for the first.',
      predicate,
      run(predicate, '', 'true true false\ntrue false false', "const invalidate = (test) => console.log(['/api/tasks?status=open', '/api/tasks/7', '/api/users'].map((p) => test(new URL(p, 'http://x'))).join(' '));"),
    ),
    explain(
      'Wait before you invalidate',
      '`invalidate` doesn\'t change anything on the server: it only reruns loads, straight away, and its promise resolves when they have finished. So if you start a change with `fetch(\'/api/cards\', { method: \'POST\', ... })` and don\'t wait for it, the loads may rerun before the server has saved the card, and the page shows the old list. `await` the change first, then invalidate. `refreshAll()` reruns every load on the page when you don\'t know which keys are affected (`invalidateAll` is its older name).',
      L('// src/routes/board/+page.svelte (script)', '//   async function addCard() {', "//     await fetch('/api/cards', { method: 'POST', body });", "//     await invalidate('app:board');", '//   }'),
      { js: L('const log = [];', "const post = () => new Promise((r) => setTimeout(() => { log.push('saved'); r(); }, 10));", "const invalidate = async () => log.push('reloaded');", 'post(); await invalidate();', 'console.log(log.join());', 'await new Promise((r) => setTimeout(r, 20));', 'log.length = 0;', 'await post(); await invalidate();', 'console.log(log.join());'), output: 'reloaded\nsaved,reloaded' },
    ),
    explain(
      'Links, goto and the page',
      'Following an `<a href>` link inside the app is a client-side navigation: SvelteKit swaps the page without a reload and reruns the loads that need it. `goto(url)` does the same from code and returns a promise. `afterNavigate(callback)` runs the callback when the component mounts and after every navigation, so call it while the component is being set up. `page` from \'$app/state\' is a reactive object, `page.url`, `page.params`, `page.data` and `page.form` among its members: `{page.url.pathname}` in a template updates on every navigation.',
      navigation,
    ),
    explain(
      'What a client navigation fetches',
      'A page\'s first HTML comes from the server; later link clicks fetch no HTML. The browser reruns universal loads itself, and for server loads it asks the server: a request to the page\'s address plus `/__data.json`, answered with the results as JSON. The request lists which loads are stale, so the server skips the fresh ones. A load can opt out of tracking with the `untrack` function it receives: `untrack(() => url.pathname)` reads the path without making a path change rerun the load. In the example, only a change to the `tab` search parameter reruns the load: a link to another path, or one that adds a parameter the load never read, leaves it alone.',
      untracked,
      run(untracked, "console.log(JSON.stringify(load({ url: new URL('http://x/docs?tab=api'), untrack: (f) => f() })));", '{"tab":"api","where":"/docs"}'),
    ),
    watch('Press "Render the snippet": this preview is only a stand-in component for the board, showing sample cards.', L('<script>', "  let { data = { cards: [{ id: 1, title: 'Plan' }, { id: 2, title: 'Build' }] } } = $props();", '</script>', '', '<ul>', '  {#each data.cards as card (card.id)}', '    <li>{card.title}</li>', '  {/each}', '</ul>')),
    gotcha,
    recap(
      'On navigation, only loads whose params, url parts or parent changed rerun.',
      '`depends(key)` + `invalidate(key)` rerun the loads that depend on the key; `invalidate(fn)` matches dependency URLs with a test. A universal load that calls `fetch(url)` depends on that exact URL; a server load needs `depends(key)`.',
      '`invalidate` reruns at once and changes no server data: await your change first. Links and `goto` navigate in the app; `page` from `$app/state` follows the current page.',
      'A client navigation asks the server for stale server loads as JSON (`/__data.json`); `untrack` opts a read out of dependency tracking.',
    ),
  ],
  'svelte-project': [
    reasoned('A visitor opens /account. Which runs first: `handle` in `src/hooks.server.js`, the `load` in `src/routes/account/+page.server.js`, or the markup of `+page.svelte`?', ['`handle`, then `load`, then the markup', '`load`, then `handle`, then the markup', 'The markup, then `load`, then `handle`'], 0, '`handle` wraps the whole request: it runs first, and `resolve(event)` inside it is what runs the loads and renders the page.', 'SvelteKit docs (Hooks): handle runs every time the server receives a request, and resolve renders the route.'),
    explain(
      'What is in a SvelteKit project',
      'A SvelteKit app is an ordinary npm project (npm is Node\'s package manager). `npm run dev` starts a development server that updates as you edit; `npm run build` makes the production version, and `npm run preview` serves it locally. Only `src/routes` and `src/app.html` (the page template) are required. Everything else is optional: `src/lib` for shared code, `src/params.js` for route matchers, `src/hooks.server.js`, `src/env.js` for settings, `static` for files served as they are (such as `robots.txt`), and `vite.config.js`, where SvelteKit 3 keeps its configuration (Vite is the build tool underneath). `.svelte-kit` is generated output that `dev` and `build` rebuild, so it can be deleted.',
      projectTree,
    ),
    explain(
      'Route files, together',
      'One URL can involve several route files, each with one job. `+page.svelte` draws the page; `+page.js` (runs on the server, then in the browser) or `+page.server.js` (server only) supplies its `data`, and the server file also holds form `actions`. `+layout` files do the same for everything below a folder, `+error.svelte` draws failures, and `+server.js` answers with data instead of a page. It may sit beside a `+page.svelte`: a browser page request (its `Accept` header, which lists the content types the sender wants, puts text/html first) goes to the page, other requests go to `+server.js`, and PUT, PATCH and DELETE always do. `.server` files never reach the browser.',
      ordersTree,
    ),
    explain(
      'Shared code, secrets and settings',
      'Code shared by many routes lives in `src/lib`. SvelteKit 3 imports it as `#lib`: the `imports` field of `package.json` maps `#lib/*` to `./src/lib/*`, and, as in Node, the import ends with the file extension, `#lib/format.js`. (Older projects wrote `$lib`; SvelteKit 3 no longer generates it.) Its `server` folder is server-only. Environment variables live in `src/env.js`, where `defineEnvVars` lists each one. Private ones are read from `$app/env/private`, public ones (marked `public: true`) from `$app/env/public`, and a value that fails its check stops the app at startup. `$app/env` has `dev`, `browser` and `building`.',
      envFile,
      run(envFile, "console.log(Object.keys(variables).join(), variables.SITE_NAME.public);", 'API_KEY,SITE_NAME true', 'const defineEnvVars = (v) => v;'),
    ),
    explain(
      'Configuration and adapters',
      'SvelteKit 3 reads its configuration from `vite.config.js`, as options of the `sveltekit()` plugin; `svelte.config.js` is no longer supported. The key option is `adapter`: when you run `vite build`, the adapter takes the built app and shapes it for a host. `adapter-node` makes a server you start with `node build`, `adapter-static` writes every page as a file (so all must be prerendered), and others target Vercel, Netlify and Cloudflare. Some give you host objects as `event.platform`. Other options include `csrf.trustedOrigins` and `paths.origin`, your public origin.',
      viteConfig,
      { js: ["const adapter = () => ({ name: 'adapter-node' });", 'const sveltekit = (options) => options;', 'const defineConfig = (config) => config;', viteConfig.replace(/^import .*$/gm, '').replace(/^export default /m, 'const config = '), 'console.log(config.plugins[0].adapter.name, config.plugins[0].csrf.trustedOrigins[0]);'].join('\n'), output: 'adapter-node https://partner.example' },
    ),
    explain(
      'One request, start to finish',
      'Every request the server answers goes through the same steps. In production a cross-site form post is refused first (403). A `/__data.json` suffix marks a request for load data. `reroute` may rewrite the address; then the URL is matched to a route (so `event.route.id` is set) and a trailing slash is fixed. Now `handle` runs, and `resolve(event)` inside it does the rest: a `+server.js` handler answers, or the page runs its form action (for a POST) and its loads (in parallel unless one awaits `parent()`), then renders. A thrown error goes to `handleError`. Static files skip all this. `resolve` takes options: `transformPageChunk` edits the HTML (here it fills `%lang%`).',
      handleChunk,
      run(handleChunk, "const resolve = async (e, o) => ({ status: 200, html: o.transformPageChunk({ html: '<html lang=\"%lang%\">' }) });\nconst res = await handle({ event: { url: new URL('http://x/orders') }, resolve });\nconsole.log(res.html);", 'in /orders\nout 200\n<html lang="en">'),
    ),
    explain(
      'Rendering options and the build',
      'By default a page is rendered twice: to HTML on the server, so it shows before any JavaScript arrives, and in the browser, which takes over that HTML (hydration). Page options exported from `+page.js` or a layout change this: `prerender = true` renders the page once, at build time (not with actions or `url.searchParams`); `ssr = false` sends an empty shell, rendered in the browser; `csr = false` ships no JavaScript, so links load whole pages and `use:enhance` does nothing. `vite build` builds the server and browser code, then loads the app to analyse and prerender it. Prerendering crawls links from the entry pages; `prerender.entries` adds dynamic ones, and a broken link fails the build.',
      pageOptions,
      run(pageOptions, 'console.log(prerender, ssr, csr);', 'true false false'),
    ),
    watch('Press "Render the snippet": this preview is only a stand-in component, showing the site name that `src/env.js` would mark as public.', L('<script>', "  let { data = { site: 'Inkling' } } = $props();", '</script>', '', '<h1>{data.site}</h1>')),
    gotcha,
    recap(
      'Only `src/routes` and `src/app.html` are required. SvelteKit 3 imports shared code as `#lib/...js` (from `package.json` `imports`), reads settings from `src/env.js`, and configures everything, the adapter included, in `vite.config.js`.',
      'A request goes: cross-site check, `reroute`, route match, `handle`, then `resolve` runs the endpoint, or the action, the loads and the render.',
      '`prerender`, `ssr` and `csr` choose where a page is rendered; `vite build` plus an adapter produce what you deploy.',
    ),
  ],
  'svelte-frontier': [
    {
      kind: 'guess',
      prompt: 'A component starts its script with `const n = await Promise.resolve(1);`, and no compiler option is set. What does the Svelte 5 compiler do?',
      choices: ['It compiles, and the page waits for the promise', 'It stops with an error that names the option `experimental.async`', 'It compiles, but ignores the `await`'],
      correct: 1,
      reveal: '`await` in components is still experimental: the compiler refuses it until the `experimental.async` option is on.',
      verify: { checks: [{ module: probe('<script>const n = await Promise.resolve(1);</script><p>{n}</p>', asyncProbe), output: 'experimental_async\ncompiled with the flag' }] },
    },
    explain(
      'Async Svelte: await in components',
      '`await` in components, new in Svelte 5.36, is still experimental: switch it on with the compiler option `experimental: { async: true }` (the flag goes away in Svelte 6). You may then write `await` at the top of a `<script>`, inside `$derived(...)` and in markup. When an awaited value depends on state, the page waits for the new result instead of showing a half-updated mix. Independent awaits in markup run in parallel. A `<svelte:boundary>` with a `pending` snippet shows its placeholder only when the boundary is first created; `$effect.pending()` is true during later updates. The `{#await}` block is different: it wraps one promise in pending, then and catch branches, and needs no flag.',
      asyncPage,
      { ...asText, module: probe(asyncPage, asyncProbe), output: 'experimental_async\ncompiled with the flag' },
    ),
    explain(
      'Custom elements',
      'A custom element is a tag the browser itself knows, such as `<user-card>`. Compile with the option `customElement: true` (without it the compiler warns) and describe the element in `<svelte:options customElement={...} />`: a string is just the tag, which must be lowercase with a hyphen. An object adds `shadow` (`\'open\'` by default, `\'none\'` for no shadow root) and, per prop, `attribute`, `reflect` and `type`. List props in the `$props()` destructuring: `let props = $props()` exposes none. Styles stay inside the shadow root, so `:global` rules do not reach in. The component is created on the next tick after `connectedCallback` and destroyed on the next tick after `disconnectedCallback`.',
      elementPage,
      { ...asText, module: probe(elementPage, elementProbe), output: 'true true true\noptions_missing_custom_element' },
    ),
    explain(
      'Security: {@html}, CSP and Trusted Types',
      '`{bio}` shows a string as text, with `<` and `&` escaped. `{@html bio}` inserts it as HTML, so a visitor-controlled `bio` can add `<img src=x onerror=...>`, running code in other browsers: cross-site scripting (XSS). A Content Security Policy (CSP) limits what scripts may run. In SvelteKit 3 set `csp: { mode: \'auto\', directives: { \'script-src\': [\'self\'] } }` in `sveltekit({...})`. Kit adds a nonce (a one-use token) to inline scripts on dynamic pages, a hash on prerendered ones; `%sveltekit.nonce%` does it for tags you add in `src/app.html`. `reportOnly` is report-only mode: violations are reported, not blocked. Trusted Types: `\'require-trusted-types-for\': [\'script\']` in `directives`.',
      htmlPage,
      { texts: ['<b>hello</b> hello'] },
    ),
    explain(
      'Migrating from Svelte 4',
      'Run `npx sv migrate svelte-5`. It is a legacy migration that gets no new fixes, so commit first and read the result. It turns `export let` into `$props()`, `$:` into `$derived` (or `$effect` for side effects), top-level `let` into `$state`, `on:click` into `onclick` and `<slot />` into `{@render children?.()}`. It leaves `createEventDispatcher` to you; stores keep working. A component is in runes mode if it uses a rune or `<svelte:options runes />`, and there `export let` and `$:` are errors; otherwise it is in legacy mode, like the code here. Components of both kinds can import each other, but one component cannot mix them. Legacy `$:` statements run in dependency order, not source order.',
      legacyPage,
      { as: 'Label.svelte', entry: 'App.svelte', files: shimFiles, actions: [{ click: 'button' }], texts: ['0 x 2 = 0', '2 x 2 = 4'] },
    ),
    explain(
      'Remote functions',
      'Remote functions are experimental: enable them with `experimental.remoteFunctions: true` in `sveltekit({...})`, plus `compilerOptions.experimental.async` for the `{await ...}` in the example; the docs warn they may change without notice. They live in files with `remote` in the name and run only on the server, called like ordinary functions. Import `query`, `form`, `command` and `prerender` from `$app/server`. `query` reads data, `command` changes it from a handler (never during render), `form` is a form that works without JavaScript, and `prerender` runs at build time for data that changes at most once per deployment. Validate arguments with a schema: each function is an HTTP endpoint.',
      remoteFile,
      run(remoteFile, "await addLike('a');\nawait addLike('a');\nconsole.log(await getLikes('a'), await getLikes('b'));", '2 0', "const v = { string: () => 'string' };\nconst query = (schema, fn) => fn;\nconst command = (schema, fn) => fn;"),
    ),
    explain(
      'URL state, snapshots and speed',
      'State that must survive a reload, be shared or shape server rendering belongs in the URL (`?sort=price`), read with `url.searchParams` in `load`. Throwaway state, like a half-typed comment, belongs in a snapshot: call `snapshot({ capture, restore })` from `$app/navigation` while the component initialises, and Kit saves the captured value (serialised, in `sessionStorage`) with the history entry and restores it on Back. For speed: new apps preload links by default; a dynamic `import()` loads code only when needed; `@sveltejs/enhanced-img` shrinks images; and a `load` that waits on another creates a waterfall, so fetch in parallel, prefer server `load` and stream slow data as promises.',
      snapshotPage,
    ),
    watch('Press "Render the snippet": the Svelte 4 counter from the migration part, rewritten with runes. It behaves the same: click to add the step to the count and see the product.', runesPage),
    gotcha,
    recap(
      '`await` in components needs `experimental.async`, and remote functions need `experimental.remoteFunctions`: both are experimental and may change outside a major release. A `pending` snippet shows only when a boundary is first created.',
      'A custom element needs `customElement: true` and a hyphenated tag; list props in the `$props()` destructuring, and expect shadow DOM styles.',
      '`{@html}` plus visitor text is an XSS hole; a CSP with nonces or hashes is a second wall, not a fix.',
      '`npx sv migrate svelte-5` converts the syntax; runes mode forbids `export let` and `$:`, and legacy and runes components can import each other. URL for shareable state, snapshot for throwaway state.',
    ),
  ],
};
