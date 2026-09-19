// Svelte Chapter 5 · SvelteKit (scope B rework, 2026-10-14). Assumes JavaScript Chapters 0–5 and Svelte Chapters 0–4.
// SvelteKit 3 naming (`#lib`, `$app/env/private`). Route files only run inside a SvelteKit app, so examples are shown as
// the real files and the build runs their functions as plain JavaScript (imports removed, SvelteKit helpers replaced by
// small stand-ins) to check what the text says. Facts follow svelte.dev/docs/kit; the checks were verified in a real
// SvelteKit 3.0.1 app (DECISIONS: SvelteKit questions).
const L = (...lines) => lines.join('\n');
const explain = (title, text, code, verify) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(verify ? { verify } : {}) });
/** Runs a route file's code as plain JS: drops imports and `export`, prepends `stubs`, appends `call`. */
const run = (code, call, output, stubs = '') => ({ js: [stubs, code.replace(/^import .*$/gm, '').replace(/^export /gm, ''), call].join('\n'), output });
const ERR = "function error(status, message) { throw { status, message }; }\nfunction redirect(status, location) { throw { status, location }; }";
const watch = (text, code) => ({ kind: 'watch', text, ...(code ? { code } : {}) });
const gotcha = { kind: 'gotcha' };
const recap = (...points) => ({ kind: 'recap', points });
const kit = (path, title) => ({ title: `SvelteKit docs: ${title}`, url: `https://svelte.dev/docs/kit/${path}` });
const reasoned = (prompt, choices, correct, reveal, reasoning) => ({ kind: 'guess', prompt, choices, correct, reveal, verify: { reasoning } });

const nextId = L('// src/routes/invoices/[id]/+page.js', 'export function load({ params }) {', '  const nextId = params.id + 1;', '  const asNumber = Number(params.id) + 1;', '  return { nextId, asNumber };', '}');
const rest = L('// src/routes/docs/[...path]/+page.js', 'export function load({ params }) {', "  return { segments: params.path.split('/') };", '}');
const merge = L('// src/routes/+layout.js', 'export function load() {', "  return { site: { name: 'Inkling', theme: 'dark' }, user: 'Ada' };", '}', '', '// src/routes/pricing/+page.js', 'export function load() {', "  return { site: { name: 'Pricing' } };", '}');
const parent = L('// src/routes/inbox/+page.js', 'export async function load({ parent }) {', '  const { user } = await parent();', "  return { greeting: 'Hi ' + user.name, user: { name: 'Guest' } };", '}');
const total = L('// src/routes/api/total/+server.js', 'export async function POST({ request }) {', '  const { qty } = await request.json();', '  if (!Number.isInteger(qty) || qty < 1) {', "    return Response.json({ error: 'qty must be a positive integer' }, { status: 400 });", '  }', '  return Response.json({ total: qty * 12 }, { status: 201 });', '}');
const hooks = L('// src/hooks.server.js', 'export async function handle({ event, resolve }) {', "  event.locals.user = { name: 'Ana' };", '  return resolve(event);', '}', '', '// src/routes/account/+page.server.js (called by resolve)', 'export function load({ locals }) {', "  return { name: locals.user?.name ?? 'guest' };", '}');
const action = L('// src/routes/todos/+page.server.js', "import { fail } from '@sveltejs/kit';", "const todos = ['Buy milk', 'Call Ana'];", '', 'export const actions = {', '  add: async ({ request }) => {', '    const data = await request.formData();', "    const title = data.get('title')?.trim();", '    if (!title) return fail(400, { title });', '    todos.push(title);', '    return { success: true };', '  },', '};');
const blog = L('// src/routes/blog/[slug]/+page.server.js', "import { error } from '@sveltejs/kit';", "const posts = [{ slug: 'hello', title: 'Hello' }];", '', 'export function load({ params }) {', '  const post = posts.find((p) => p.slug === params.slug);', "  if (!post) error(404, 'Post not found');", '  return { title: post.title };', '}');
const swallowed = L('// src/routes/invoices/[id]/+page.server.js', "import { error } from '@sveltejs/kit';", '', 'export async function load({ params }) {', '  try {', '    const invoice = null;', "    if (!invoice) error(404, 'Invoice not found');", '    return { invoice };', '  } catch {', "    error(500, 'Could not load invoice');", '  }', '}');
const guard = L('// src/routes/billing/+page.server.js', "import { error, redirect } from '@sveltejs/kit';", '', 'export function load({ locals, url }) {', "  if (!locals.user) redirect(303, '/login?next=' + url.pathname);", "  if (url.pathname.startsWith('/admin') && locals.user.role !== 'admin') error(403, 'Admins only');", '  return { user: locals.user };', '}');
const tryLoad = (fn, args) => `try { console.log(JSON.stringify(${fn}(${args}))); } catch (e) { console.log(JSON.stringify(e)); }`;

export const sources = {
  'svelte-routing': [kit('routing', 'Routing'), kit('advanced-routing', 'Advanced routing (rest parameters)'), kit('load', 'Loading data')],
  'svelte-load': [kit('load', 'Loading data'), kit('routing#layout', 'Routing: layouts'), kit('server-only-modules', 'Server-only modules')],
  'svelte-server': [kit('routing#server', 'Routing: +server'), kit('hooks', 'Hooks'), kit('server-only-modules', 'Server-only modules')],
  'svelte-actions': [kit('form-actions', 'Form actions'), kit('form-actions#progressive-enhancement', 'Progressive enhancement'), { title: 'MDN: The form element', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/form' }],
  'svelte-errors': [kit('errors', 'Errors'), kit('load#redirects', 'Loading data: redirects'), kit('routing#error', 'Routing: +error')],
  'svelte-invalidation': [kit('load#rerunning-load-functions', 'Rerunning load functions'), kit('$app-navigation', '$app/navigation')],
};

export default {
  'svelte-routing': [
    explain(
      'SvelteKit: from components to an app',
      'Svelte builds components; SvelteKit builds whole web apps from them. It decides which page to show for each URL (routing), loads the data a page needs, runs code on a server, handles forms and errors. This course teaches SvelteKit 3. A SvelteKit app is a project of files in agreed places, and SvelteKit calls the functions in them when a request arrives, so these files only run inside such an app. The lessons show them as files; the build checked what each example does by running its functions.',
    ),
    reasoned('A file is at `src/routes/blog/[slug]/+page.svelte`. Which URL does it render?', ['/blog/[slug]', '/blog/hello-world (any value for slug)', '/src/routes/blog'], 1, 'A bracketed folder is a parameter: it matches any one path segment, available as `params.slug`.', 'SvelteKit routing docs: [param] directories define dynamic route parameters.'),
    explain(
      'Folders are URLs',
      'The folders inside `src/routes` mirror the URL paths. A `+page.svelte` file in a folder is the page for that folder\'s path: `src/routes/+page.svelte` is the home page /, `src/routes/about/+page.svelte` is /about, and `src/routes/projects/[id]/settings/+page.svelte` is /projects/42/settings. Each part of the path between slashes, called a segment, matches one folder level. A URL whose segments don\'t lead to a folder with a `+page.svelte` gets the 404 Not Found page. Other files in route folders are ignored by the router.',
    ),
    explain(
      'Parameters are strings',
      'A folder name in square brackets, such as `[id]`, is a parameter: it matches any one segment, and SvelteKit hands the value to the route\'s `load` function as `params.id`. Values come from the URL text, so they are always strings: for /invoices/9, `params.id` is \'9\', and `params.id + 1` joins text to make 91. Convert first, `Number(params.id)`, and check the result is a valid number before trusting it. `load` returns an object, which the page receives as its `data` prop (next lesson).',
      nextId,
      run(nextId, "console.log(JSON.stringify(load({ params: { id: '9' } })));", '{"nextId":"91","asNumber":10}'),
    ),
    explain(
      'Rest parameters',
      'A folder named `[...path]` is a rest parameter: it matches any number of segments, slashes included, and `params.path` holds them all as one string. For /docs/guides/setup/linux, `params.path` is guides/setup/linux. Splitting it at the slashes with `split(\'/\')` gives an array of the segments, 3 here. Rest parameters suit documentation pages or file browsers, where the depth of the path varies.',
      rest,
      run(rest, "console.log(load({ params: { path: 'guides/setup/linux' } }).segments.length);", '3'),
    ),
    watch('Press "Render the snippet": this preview stands in for the page, showing the `data.name` its load function would return for /projects/7.', L('<script>', "  let { data = { name: 'Project 7' } } = $props();", '</script>', '', '<h1>{data.name}</h1>')),
    gotcha,
    recap(
      'Folders in `src/routes` are URL paths; `+page.svelte` is the page for its folder.',
      'Each segment matches one folder; unmatched URLs give 404.',
      '`[id]` matches one segment, `[...path]` any number; their values are strings.',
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
      'Layouts and merged data',
      'A `+layout.svelte` wraps every page in its folder and below, for shared parts such as a header; it shows the page where it writes `{@render children()}`. A `+layout.js` load provides data too. A page\'s `data` is all the layout loads above it and its own load merged into one object. The merge is shallow: when two return the same key, the page\'s value replaces the layout\'s whole value. In the example, both files export a function named `load`, and the page\'s `site` replaces the layout\'s, so `data.site.theme` is undefined, while `user` comes from the layout.',
      merge,
      {
        js: [
          "const layoutLoad = (() => { function load() { return { site: { name: 'Inkling', theme: 'dark' }, user: 'Ada' }; } return load; })();",
          "const pageLoad = (() => { function load() { return { site: { name: 'Pricing' } }; } return load; })();",
          'const data = { ...layoutLoad(), ...pageLoad() };',
          'console.log(data.site.name, data.site.theme, data.user);',
        ].join('\n'),
        output: 'Pricing undefined Ada',
      },
    ),
    explain(
      'Reading layout data: parent',
      'A page\'s `load` can read the data of the layout loads above it with `await parent()`. That is useful when the page\'s data depends on the layout\'s, such as a greeting for the signed-in user. The page\'s returned object is still merged on top afterwards, so a key it returns replaces the layout\'s. In the example, the greeting is built from the layout\'s user, Ada, but the page also returns `user`, so `data.user.name` is Guest.',
      parent,
      run(parent, "const fromLayout = { user: { name: 'Ada' }, flags: ['beta'] };\nconst data = { ...fromLayout, ...(await load({ parent: async () => fromLayout })) };\nconsole.log(data.greeting + ', ' + data.user.name);", 'Hi Ada, Guest'),
    ),
    explain(
      'Universal and server load',
      'A `load` in `+page.js` is universal: it runs on the server for the first page a visitor opens, and in the browser when they move to the page by a link. One in `+page.server.js` runs only on the server; the browser fetches its result when needed. Only server-only code may use secrets: database modules under `#lib/server` and private settings from `$app/env/private`. Code in `+page.js` can\'t, since it also runs in the browser, and browser-only features aren\'t safe there either, since it also runs on the server.',
    ),
    watch('Press "Render the snippet": this preview stands in for the page with sample `data`, a title and two items.', L('<script>', "  let { data = { title: 'Inventory', items: [{ id: 1, label: 'Lamp' }, { id: 2, label: 'Desk' }] } } = $props();", '</script>', '', '<h1>{data.title}</h1>', '<ul>', '  {#each data.items as item (item.id)}', '    <li>{item.label}</li>', '  {/each}', '</ul>')),
    gotcha,
    recap(
      '`load` returns the page\'s data; the page reads it as `data` from `$props()`.',
      'Layout and page data merge shallowly; the page\'s keys replace the layout\'s.',
      '`await parent()` reads layout data inside a page load.',
      '`+page.js` runs on server and browser; `+page.server.js` only on the server, so only it may use secrets.',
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
      '`await request.json()` gives whatever the client sent, and clients can send anything: a number as text, a negative amount, a missing field. Check every value before using it. `Number.isInteger(qty)` is false for the string \'3\', so { "qty": "3" } is refused, as is 0 with `qty < 1`. In the example, four requests give 201, 400, 400, 201: only two are accepted. Refuse bad input with a 400 response that says what was wrong.',
    ),
    explain(
      'Server-only code',
      'Secrets such as database passwords must never reach the browser. SvelteKit treats some modules as server-only: anything under `#lib/server` (the `src/lib/server` folder), files named `*.server.js`, and `$app/env/private` (private settings). Only files that run solely on the server may import them: `+page.server.js`, `+layout.server.js`, `+server.js` and `src/hooks.server.js`. Importing one from `+page.svelte`, `+page.js`, or from any module those import, even indirectly (such as `src/lib/format.js` used by a page), is an error, so nothing leaks.',
    ),
    explain(
      'Hooks and locals',
      '`src/hooks.server.js` can export a `handle` function that SvelteKit calls for every request, with the request `event` and a `resolve` function. `resolve(event)` runs the route, its loads and rendering, and returns the response. `event.locals` is an object for passing data, such as the signed-in user, from `handle` to the loads and endpoints of that request. Set it before calling `resolve`: anything assigned afterwards is too late, because the loads have already run. In the example, the order is right, so the page gets Ana.',
      hooks,
      run(hooks, "const event = { locals: {} };\nconsole.log(JSON.stringify(await handle({ event, resolve: (e) => load({ locals: e.locals }) })));", '{"name":"Ana"}'),
    ),
    watch('Press "Render the snippet": this preview stands in for a page that shows the health endpoint\'s JSON.', L('<script>', "  let { health = { status: 'ok', users: 3 } } = $props();", '</script>', '', '<p>Status: {health.status}, {health.users} users</p>')),
    gotcha,
    recap(
      '`+server.js` exports handlers named after methods; a missing method gives 405.',
      'Validate every value from `request.json()`; answer 400 for bad input.',
      '`#lib/server`, `*.server.js` and `$app/env/private` may only be imported by server-only files.',
      'Set `event.locals` in `handle` before `resolve(event)`.',
    ),
  ],
  'svelte-actions': [
    reasoned('JavaScript is turned off in the browser. Does a form with a default action still submit?', ['Yes: it posts like a plain HTML form', 'No: actions need `use:enhance`', 'Only with `method="GET"`'], 0, 'Actions handle ordinary form posts; `use:enhance` only improves the experience when JavaScript is available.', 'SvelteKit docs (Form actions, progressive enhancement).'),
    explain(
      'Forms send named fields',
      'An HTML `<form method="POST">` sends its fields to the server when submitted, without any JavaScript: the browser does it. Only fields with a `name` attribute are sent, under that name; an input with just an `id` sends nothing. In SvelteKit, `+page.server.js` exports `actions`, functions that receive these posts. `await request.formData()` gives the fields, and `data.get(\'title\')` reads one by its name; a field that wasn\'t sent gives `null`. A form posting to the page runs the action called `default`.',
      L('// src/routes/tickets/+page.server.js', 'export const actions = {', '  default: async ({ request }) => {', '    const data = await request.formData();', "    return { title: data.get('title'), note: data.get('note') };", '  },', '};'),
      run(L('const actions = {', '  default: async ({ request }) => {', '    const data = await request.formData();', "    return { title: data.get('title'), note: data.get('note') };", '  },', '};'), "const fields = new Map([['title', 'Fix login']]);\nconst request = { formData: async () => ({ get: (k) => fields.get(k) ?? null }) };\nconsole.log(JSON.stringify(await actions.default({ request })));", '{"title":"Fix login","note":null}'),
    ),
    explain(
      'Results reach the page as form',
      'What an action returns is passed to the page as its `form` prop (`let { form } = $props();`), and the page is shown again with it. To report a problem, return `fail(400, { missing: true })` from \'@sveltejs/kit\': the status says the request failed, and the object becomes `form`, so the page can show "Title required". A `fail` is not an error: it doesn\'t show the error page, and the page\'s `data` is unchanged. Without JavaScript, the browser receives the re-rendered page as the answer to its post, at the same URL.',
    ),
    explain(
      'use:enhance and named actions',
      '`use:enhance` on the form, imported from \'$app/forms\', submits in the background when JavaScript is on: no full page reload, the page stays where it is, and `form` is updated with the result. After a successful action it also reruns the page\'s loads, so a list on the page shows the new item. A page can have several actions; `action="?/add"` on the form calls the one named `add`. In the example, posting Tea, spaces only and Rice adds two todos, so the list has 4.',
      action,
      run(action, "for (const t of ['Tea', '   ', 'Rice']) {\n  const request = { formData: async () => ({ get: () => t }) };\n  console.log(JSON.stringify(await actions.add({ request })));\n}\nconsole.log(todos.length);", '{"success":true}\n{"status":400,"data":{"title":""}}\n{"success":true}\n4', 'const fail = (status, data) => ({ status, data });'),
    ),
    watch('Press "Render the snippet": this preview stands in for the page after a failed post, showing the message from `form`.', L('<script>', "  let { form = { message: 'Write something first' } } = $props();", '</script>', '', '<form method="POST">', '  <textarea name="text"></textarea>', '  <button>Post</button>', '</form>', '<p>{form?.message}</p>')),
    gotcha,
    recap(
      'Forms send fields by `name`; an action reads them with `request.formData()`.',
      'The action\'s return value is the page\'s `form`; `fail(status, data)` reports problems without an error page.',
      'Without JavaScript the browser posts and gets the re-rendered page; `use:enhance` does it without a reload and reruns loads on success.',
      '`action="?/name"` calls a named action.',
    ),
  ],
  'svelte-errors': [
    reasoned('A load function calls `error(404, "Not found")` inside a `try { … } catch {}`. What happens?', ['The 404 page is shown', 'The catch swallows it and load carries on', 'The build fails'], 1, '`error()` works by throwing; an empty catch catches it like any other exception.', 'SvelteKit docs: error() and redirect() throw; a try/catch must rethrow them.'),
    explain(
      'error() stops the load',
      '`error(404, \'Post not found\')`, from \'@sveltejs/kit\', throws: the `load` stops at that line, so code after it never runs (here, `post.title` would have failed). SvelteKit catches it and shows an error page with that status and message. The page shown is the nearest `+error.svelte` above the route: for a load in `routes/blog/[slug]`, `routes/blog/+error.svelte` wins over `routes/+error.svelte`. Errors in the root layout use a fallback page instead.',
      blog,
      run(blog, `${tryLoad('load', "{ params: { slug: 'hello' } }")}\n${tryLoad('load', "{ params: { slug: 'missing' } }")}`, '{"title":"Hello"}\n{"status":404,"message":"Post not found"}', ERR),
    ),
    explain(
      'redirect() and the order of checks',
      '`redirect(303, \'/login\')` also throws, and sends the visitor to another URL instead of showing the page; 303 is the usual status after a form post or for "go and sign in". Because each helper ends the load where it is called, the order of the checks decides what a visitor gets. In the example, an anonymous visitor is redirected before the admin check is reached; a member at /admin/users gets 403; an admin gets the data.',
      guard,
      run(guard, `${tryLoad('load', "{ locals: {}, url: { pathname: '/admin/users' } }")}\n${tryLoad('load', "{ locals: { user: { role: 'member' } }, url: { pathname: '/admin/users' } }")}\n${tryLoad('load', "{ locals: { user: { role: 'admin' } }, url: { pathname: '/admin/users' } }")}`, '{"status":303,"location":"/login?next=/admin/users"}\n{"status":403,"message":"Admins only"}\n{"user":{"role":"admin"}}', ERR),
    ),
    explain(
      'try/catch catches them too',
      'Since `error()` and `redirect()` work by throwing, a surrounding `try...catch` catches them like any other error. In the example, finding nothing calls `error(404, ...)` inside `try`, the `catch` catches it and calls `error(500, ...)`, so the visitor gets 500 instead of 404. Keep these calls outside `try` blocks, or rethrow what you didn\'t mean to catch. Any other error thrown in a load, such as a TypeError, is unexpected: SvelteKit answers 500 with a generic "Internal Error" message, hiding the details.',
      swallowed,
      run(swallowed, "try { await load({ params: { id: '999' } }); } catch (e) { console.log(e.status); }", '500', ERR),
    ),
    watch('Press "Render the snippet": this preview stands in for the error page for a missing project, showing the status and message.', L('<script>', "  let { status = 404, message = 'Project not found' } = $props();", '</script>', '', '<h1>{status}</h1>', '<p>{message}</p>')),
    gotcha,
    recap(
      '`error(status, msg)` and `redirect(status, url)` throw, ending the load at that line.',
      'The nearest `+error.svelte` above the route shows the error.',
      'A `try...catch` around them swallows them; other thrown errors become a 500.',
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
      'To rerun loads on purpose, for example after data changed on the server, a load declares a dependency with `depends(\'app:board\')`, a made-up key of the form name:something. Calling `invalidate(\'app:board\')`, imported from \'$app/navigation\', reruns every load on the current page that depends on that key, layouts included, and the page shows the new data, without a reload. A universal load (`+page.js`, `+layout.js`) that calls `fetch(url)` depends on that exact URL, query included, so `invalidate(\'/api/tasks?status=open\')` matches it and `invalidate(\'/api/tasks\')` doesn\'t. A server load never depends on a fetched URL: give it `depends(...)`.',
    ),
    explain(
      'Wait before you invalidate',
      '`invalidate` doesn\'t change anything on the server: it only reruns loads, straight away, and its promise resolves when they have finished. So if you start a change with `fetch(\'/api/cards\', { method: \'POST\', ... })` and don\'t wait for it, the loads may rerun before the server has saved the card, and the page shows the old list. `await` the change first, then invalidate. `refreshAll()` reruns every load on the page when you don\'t know which keys are affected (`invalidateAll` is its older name).',
      L('// src/routes/board/+page.svelte (script)', '//   async function addCard() {', "//     await fetch('/api/cards', { method: 'POST', body });", "//     await invalidate('app:board');", '//   }'),
      { js: L('const log = [];', "const post = () => new Promise((r) => setTimeout(() => { log.push('saved'); r(); }, 10));", "const invalidate = async () => log.push('reloaded');", 'post(); await invalidate();', 'console.log(log.join());', 'await new Promise((r) => setTimeout(r, 20));', 'log.length = 0;', 'await post(); await invalidate();', 'console.log(log.join());'), output: 'reloaded\nsaved,reloaded' },
    ),
    watch('Press "Render the snippet": this preview stands in for the board with sample cards.', L('<script>', "  let { data = { cards: [{ id: 1, title: 'Plan' }, { id: 2, title: 'Build' }] } } = $props();", '</script>', '', '<ul>', '  {#each data.cards as card (card.id)}', '    <li>{card.title}</li>', '  {/each}', '</ul>')),
    gotcha,
    recap(
      'On navigation, only loads whose params, url parts or parent changed rerun.',
      '`depends(key)` + `invalidate(key)` rerun the loads that depend on the key.',
      'A universal load that calls `fetch(url)` depends on that exact URL; a server load needs `depends(key)`.',
      '`invalidate` reruns at once and changes no server data: await your change first.',
    ),
  ],
};
