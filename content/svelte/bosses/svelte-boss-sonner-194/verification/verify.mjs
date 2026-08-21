import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { dirname, join, relative, resolve, posix } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import ts from 'typescript';
import { mountRun, runModule } from '../../../../tools/svelterun.mjs';
import { isSubsequence } from '../../../../tools/jsindex.mjs';
const here = dirname(fileURLToPath(import.meta.url));
const id = here.split('/').at(-2), repo = resolve(here, '../../../repos', id, 'files');
const issue = JSON.parse(readFileSync(resolve(here, '../../../src/bosses', id+'.json'),'utf8'));
const walk = p => readdirSync(p).flatMap(n=>{const f=join(p,n);return statSync(f).isDirectory()?walk(f):[f]});
const original = Object.fromEntries(walk(repo).map(f=>[relative(repo,f),readFileSync(f,'utf8')]));
const transpile = (s,file) => ts.transpileModule(s,{fileName:file,compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
function patched() {
  const dir = mkdtempSync(join(tmpdir(),'inkling-sonner-patch-'));
  try {
    for(const [f,s]of Object.entries(original)){const out=join(dir,f);mkdirSync(dirname(out),{recursive:true});writeFileSync(out,s);}
    const r=spawnSync('git',['apply'],{cwd:dir,input:issue.referenceDiff,encoding:'utf8'});if(r.status)throw Error(r.stderr);
    return Object.fromEntries(walk(dir).map(f=>[relative(dir,f),readFileSync(f,'utf8')]));
  } finally { rmSync(dir,{recursive:true,force:true}); }
}
function mark(text,file) {
  const sf=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS), edits=[];
  const wanted=['toastFunction','create','addToast','updateToast','setHeight','#findToastIdx'];
  function visit(n) {
    const name=n.name?.getText(sf);let fn;
    if(ts.isFunctionDeclaration(n))fn=n;
    else if(ts.isPropertyDeclaration(n)&&n.initializer&&(ts.isArrowFunction(n.initializer)||ts.isFunctionExpression(n.initializer)))fn=n.initializer;
    if(fn&&wanted.includes(name)&&fn.body){const tag=JSON.stringify('PATH '+file+':'+name);if(ts.isBlock(fn.body))edits.push({at:fn.body.getStart(sf)+1,text:`console.log(${tag});`});else{edits.push({at:fn.body.getStart(sf),text:`(console.log(${tag}), (`});edits.push({at:fn.body.end,text:'))'});}}
    ts.forEachChild(n,visit);
  }
  visit(sf);edits.sort((a,b)=>b.at-a.at);for(const e of edits)text=text.slice(0,e.at)+e.text+text.slice(e.at);return text;
}
function runtime(source,harness,traced=false) {
  const files={};
  for(const [f,s]of Object.entries(source)) {
    if(!f.startsWith('src/lib/')||! /\.(svelte|ts|js)$/.test(f)||f==='src/lib/index.ts'||f==='src/lib/internal/index.ts')continue;
    const out=f.replace(/\.ts$/,'.js');let text=s;
    if(traced&&f==='src/lib/toast-state.svelte.ts')text=mark(text,f);
    if(traced&&f==='src/lib/Toast.svelte')text=text.replace('$effect(() => {\n\t\tif (toast.updated)',`$effect(() => {\n\t\tconsole.log('PATH src/lib/Toast.svelte:$effect');\n\t\tif (toast.updated)`)
      .replace('$effect(() => {\n\t\ttoastTitle;',`$effect(() => {\n\t\tconsole.log('PATH src/lib/Toast.svelte:measurement');\n\t\ttoastTitle;`)
      .replace('function startTimer() {',`function startTimer() { console.log('PATH src/lib/Toast.svelte:startTimer');`);
    if(f.endsWith('.ts'))text=transpile(text,f);
    text=text.replace(/(['"])\$lib\/([^'"]+)\1/g,(_,q,p)=>{let r=posix.relative(posix.dirname(out),'src/lib/'+p);return q+(r.startsWith('.')?r:'./'+r)+q;})
      .replace(/(['"])\.\/toast-state\.svelte\1/g,"$1./toast-state.svelte.js$1")
      .replace(/(['"])runed\1/g,(_,q)=>{let r=posix.relative(posix.dirname(out),'vendor/context.js');return q+(r.startsWith('.')?r:'./'+r)+q;});
    files[out]=text;
  }
  files['vendor/context.js']=readFileSync(join(tmpdir(),'inkling-m8-sonner-deps/node_modules/runed/dist/utilities/context/context.js'),'utf8');
  files['Harness.svelte']=harness;
  return files;
}
const callsOf = r => r.logs.split('\n').filter(l=>l.startsWith('PATH ')).map(l=>l.slice(5));

const harness = `<script>
 import Toaster from './src/lib/Toaster.svelte';
 import { toast, toastState } from './src/lib/toast-state.svelte.js';
 globalThis.HTMLMediaElement = window.HTMLMediaElement;
 globalThis.SVGElement = window.SVGElement;
 window.matchMedia ??= q => ({ media:q, matches:false, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){} });
</script>
<button class="a" onclick={() => toast('Alpha',{id:'a',duration:Infinity})}>A</button>
<button class="b" onclick={() => toast('Bravo',{id:'b',duration:Infinity})}>B</button>
<button class="c" onclick={() => toast('Charlie',{id:'c',duration:Infinity})}>C</button>
<button class="dismiss" onclick={() => { toast.dismiss('b'); toast.dismiss('c'); }}>Dismiss B+C</button>
<button class="update" onclick={() => toast('Alpha updated',{id:'a',duration:Infinity})}>Update</button>
<Toaster />
<p>measurements={toastState.heights.length} dense={String(Array.from(toastState.heights).every(Boolean))}</p>`;
const actions=[{click:'.a'},{wait:5},{click:'.b'},{wait:5},{click:'.c'},{wait:5},{click:'.dismiss'},{wait:5},{click:'.update'},{wait:30}];
// The crash depends on measurement timing that jsdom doesn't reproduce in a mounted Toaster (each Toast's
// measurement effect rewrites its own height entry right after removeHeight). So the state class is driven with the
// exact calls the components make: Toast's measurement effect calls setHeight after each add (an add moves every
// toast's index), deleteToast() calls removeHeight for each exiting toast while it is still in `toasts` for
// TIME_BEFORE_UNMOUNT, and the remaining toast re-measures after its update. Toast.svelte's heightIndex derived then
// runs heights.findIndex(...), which is the crashing lookup.
const scenario = `
import { toastState } from './src/lib/toast-state.svelte.js';
const ids = [];
for (const id of ['a', 'b', 'c']) {
  toastState.addToast({ id, title: id });
  ids.unshift(id);
  for (const t of ids) toastState.setHeight({ toastId: t, height: 50 });
}
toastState.removeHeight('b');
toastState.removeHeight('c');
toastState.setHeight({ toastId: 'a', height: 64 });
const h = toastState.heights;
console.log('toasts ' + toastState.toasts.map((t) => t.id).join(' '));
console.log('heights ' + Array.from({ length: h.length }, (_, i) => (i in h && h[i] ? h[i].toastId : 'hole')).join(' '));
// every Toast still mounted (including the two exiting ones) derives heightIndex with this lookup
try { for (const t of toastState.toasts) h.findIndex((x) => x.toastId === t.id); console.log('lookup ok'); } catch (e) { console.log('lookup ' + e.name + ': ' + e.message); }
`;
const before = await runModule(scenario, runtime(original, harness));
const error = (before.match(/lookup (TypeError.*)/) ?? [])[1];
if (!/heights a hole a/.test(before) || !error || !/toastId/.test(error)) throw Error('Expected the original state to leave a hole and crash the lookup; got ' + before);
const fixed = await runModule(scenario, runtime(patched(), harness));
if (!/heights a\n/.test(fixed + '\n') || !/lookup ok/.test(fixed)) throw Error('Patched state is not dense: ' + fixed);
console.log('ORIGINAL ' + before.replace(/\n/g, ' | '));
console.log('PATCHED  ' + fixed.replace(/\n/g, ' | '));
const after=await mountRun(runtime(patched(),harness),'Harness.svelte',{actions});
if(!after.texts.at(-1).includes('Alpha updated')||!/dense=true/.test(after.texts.at(-1)))throw Error('Patched measured stack is not dense and updated: '+JSON.stringify(after));
const traced=await mountRun(runtime(original,harness,true),'Harness.svelte',{actions:actions.slice(0,2)});
const calls=callsOf(traced);
console.log('PASS: with two toasts exiting (heights removed, still in toasts) a re-measure of the remaining toast leaves a hole in heights and the lookup crashes ('+error+').');
console.log('PASS: with referenceDiff applied the same calls keep heights dense, and the mounted stack (add three, dismiss two, update) renders the update with dense heights.');
console.log('AFTER '+JSON.stringify(after.texts));console.log('TRACE '+calls.join(' -> '));
