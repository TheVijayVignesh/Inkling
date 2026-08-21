// Mount the original component/state and real runed/toolbelt helpers via the supplied Svelte runner.
import { readFileSync, mkdirSync, writeFileSync, rmSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import ts from 'typescript';
import { mountRun } from '../../../../tools/svelterun.mjs';
import { isSubsequence } from '../../../../tools/jsindex.mjs';
const here = dirname(fileURLToPath(import.meta.url));
const base = resolve(here, '../../../repos/svelte-boss-bits-2141/files');
const issuePath = resolve(here, '../../../src/bosses/svelte-boss-bits-2141.json');
const lib = 'packages/bits-ui/src/lib/';
const stateFile = lib + 'bits/utilities/dismissible-layer/use-dismissable-layer.svelte.ts';
const componentFile = lib + 'bits/utilities/dismissible-layer/dismissible-layer.svelte';
const deps = join(tmpdir(), 'inkling-m8-bits-deps/node_modules');
if (!existsSync(join(deps, 'runed'))) throw Error('Install the exact TMPDIR dependencies documented in SOURCE.md first.');
const read = (file) => readFileSync(join(base, file), 'utf8');
const transpile = (s, file) => ts.transpileModule(s, { fileName: file, compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: false } }).outputText;
const relImport = (from, to) => { const r = posix.relative(posix.dirname(from), to); return r.startsWith('.') ? r : './' + r; };
const traceNames = new Map([
  [stateFile, ['create', 'constructor', '#addEventListeners', 'isResponsibleLayer', 'isValidEvent']],
  [lib+'internal/elements.ts', ['getOwnerDocument']],
  [lib+'internal/dom.ts', ['isClickTrulyOutside']],
]);
function markFunctions(text, file) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const wanted = traceNames.get(file) ?? [], edits = [];
  function visit(n) {
    const name = ts.isConstructorDeclaration(n) ? 'constructor' : n.name?.getText(sf);
    if ((ts.isFunctionDeclaration(n) || ts.isMethodDeclaration(n) || ts.isConstructorDeclaration(n)) && wanted.includes(name) && n.body) edits.push({ at: n.body.getStart(sf)+1, text: `console.log(${JSON.stringify('PATH '+file+':'+name)});` });
    ts.forEachChild(n,visit);
  }
  visit(sf); edits.sort((a,b)=>b.at-a.at);
  for (const e of edits) text = text.slice(0,e.at)+e.text+text.slice(e.at);
  return text;
}
function runtime(state, traced = false) {
  const map = {};
  for (const file of [componentFile, stateFile, ...['debounce','noop','elements','is','dom'].map(n=>lib+'internal/'+n+'.ts')]) {
    const out = file.replace(/\.ts$/, '.js');
    let text = file === stateFile ? state : read(file);
    if (traced && file.endsWith('.ts')) text = markFunctions(text,file);
    if (traced && file === componentFile) text = text.replace('const dismissibleLayerState =', `console.log(${JSON.stringify('PATH '+componentFile+':dismissibleLayerState')});\n\tconst dismissibleLayerState =`);
    if (file.endsWith('.ts')) text = transpile(text, file);
    text = text.replace(/(['"])\$lib\/([^'"]+)\1/g, (_, q, p) => q + relImport(out, lib+p) + q)
      .replace(/(['"])svelte-toolbelt\1/g, (_, q) => q + relImport(out, 'vendor/toolbelt.js') + q)
      .replace(/(['"])runed\1/g, (_, q) => q + relImport(out, 'vendor/runed/watch.svelte.js') + q);
    map[out] = text;
  }
  // The original state only imports these two literal constants from the otherwise unrelated menu state.
  const menu = read(lib+'bits/menu/menu.svelte.ts');
  map[lib+'bits/menu/menu.svelte.js'] = menu.split('\n').filter(l=>/^export const CONTEXT_MENU_(?:TRIGGER|CONTENT)_ATTR =/.test(l)).join('\n');
  if (!map[lib+'bits/menu/menu.svelte.js'].includes('data-context-menu-trigger')) throw Error('Cannot extract original context-menu constants');
  const vendor = ['box/box-extras.svelte.js','utils/is.js','utils/after-sleep.js','utils/after-tick.js','utils/execute-callbacks.js','utils/on-destroy-effect.svelte.js'];
  for (const f of vendor) map['vendor/toolbelt/'+f] = readFileSync(join(deps,'svelte-toolbelt/dist',f),'utf8');
  map['vendor/runed/watch.svelte.js'] = readFileSync(join(deps,'runed/dist/utilities/watch/watch.svelte.js'),'utf8');
  map['vendor/toolbelt.js'] = [
    'export { boxWith } from "./toolbelt/box/box-extras.svelte.js";',
    'export { afterSleep } from "./toolbelt/utils/after-sleep.js";',
    'export { afterTick } from "./toolbelt/utils/after-tick.js";',
    'export { executeCallbacks } from "./toolbelt/utils/execute-callbacks.js";',
    'export { onDestroyEffect } from "./toolbelt/utils/on-destroy-effect.svelte.js";',
  ].join('\n');
  map['Harness.svelte'] = `<script>
    import Layer from './${componentFile}';
    import { boxWith } from './vendor/toolbelt.js';
    let open = $state(false), node = $state(null), dismissals = $state(0), early = $state(0);
    const ref = boxWith(() => node, v => node = v);
    globalThis.SVGElement = window.SVGElement;
    if (!globalThis.PointerEvent) globalThis.PointerEvent = class extends window.MouseEvent {
      constructor(type, options) { super(type, options); this.pointerType = options.pointerType ?? 'mouse'; }
    };
    function outsideClick() {
      for (const type of ['pointerdown','mousedown','pointerup','mouseup','click']) {
        const C = type.startsWith('pointer') ? PointerEvent : window.MouseEvent;
        document.documentElement.dispatchEvent(new C(type, { bubbles: true, composed: true, cancelable: true, clientX: 900, clientY: 10, button: 0, buttons: type.endsWith('down') ? 1 : 0, pointerType: 'mouse' }));
      }
    }
    const observer = new MutationObserver(() => {
      if (!document.querySelector('[role="menu"][data-starting-style]')) return;
      observer.disconnect(); early++; outsideClick();
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    function dismiss() { dismissals++; open = false; }
    $effect(() => () => observer.disconnect());
  </script>
  <button class="open" onclick={() => open=true}>Open</button>
  <button class="late" onclick={outsideClick}>Outside again</button>
  <Layer id="test-menu" enabled={open} {ref} onInteractOutside={dismiss}>
    {#snippet children({props})}
      {#if open}<div bind:this={node} role="menu" data-starting-style="" {...props}>Actions</div>{/if}
    {/snippet}
  </Layer>
  <p>open={String(open)} dismissals={dismissals} early={early}</p>`;
  return map;
}
function apply(state, diff) {
  const dir = mkdtempSync(join(tmpdir(),'inkling-bits-patch-'));
  try {
    const out = join(dir,stateFile); mkdirSync(dirname(out),{recursive:true});writeFileSync(out,state);
    const p = spawnSync('git',['apply'],{cwd:dir,input:diff,encoding:'utf8'});
    if (p.status !== 0) throw Error('referenceDiff does not apply: '+p.stderr);
    return readFileSync(out,'utf8');
  } finally { rmSync(dir,{recursive:true,force:true}); }
}
const issue = JSON.parse(readFileSync(issuePath,'utf8'));
const diff = issue.referenceDiff;
const beforeState = read(stateFile), afterState = apply(beforeState,diff);
const options = { actions: [{ click: '.open' }, { wait: 60 }, { click: '.late' }, { wait: 40 }] };
const before = await mountRun(runtime(beforeState),'Harness.svelte',options);
const after = await mountRun(runtime(afterState),'Harness.svelte',options);
const traced = await mountRun(runtime(beforeState,true),'Harness.svelte',options);
if (!before.texts[2].includes('open=true dismissals=0 early=1')) throw Error('Original early outside click did not reproduce: '+JSON.stringify(before));
if (!before.texts.at(-1).includes('open=false dismissals=1 early=1')) throw Error('The identical later event sequence did not dismiss baseline: '+JSON.stringify(before));
if (!after.texts[2].includes('open=false dismissals=1 early=1')) throw Error('Exact upstream patch did not close on the same early event: '+JSON.stringify(after));
if (JSON.stringify(traced.texts) !== JSON.stringify(before.texts)) throw Error('Instrumentation changed the reproduced behavior');
const calls = traced.logs.split('\n').filter(l=>l.startsWith('PATH ')).map(l=>l.slice(5));
const trace = issue.goldTrace;
if (!isSubsequence(trace,calls)) throw Error('Gold steps do not follow observed original source order: '+calls.join(' -> '));
console.log('PASS: original mounted layer misses the early outside click; the identical later click dismisses it.');
console.log('PASS: applying only referenceDiff closes the same mounted layer on the early click.');
console.log('BEFORE '+JSON.stringify(before.texts));console.log('AFTER '+JSON.stringify(after.texts));
console.log('TRACE '+calls.join(' -> '));
