import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { dirname, join, relative, resolve, posix } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import ts from 'typescript';
import { mountRun } from '../../../../tools/svelterun.mjs';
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
 import { toast } from './src/lib/toast-state.svelte.js';
 globalThis.HTMLMediaElement = window.HTMLMediaElement;
 globalThis.SVGElement = window.SVGElement;
 window.matchMedia ??= q => ({ media:q, matches:false, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){} });
</script>
<button class="add" onclick={() => toast('Persistent initial',{id:'keep',duration:Infinity})}>Add</button>
<button class="update" onclick={() => toast('Persistent updated',{id:'keep',duration:Infinity})}>Update</button>
<button class="finite" onclick={() => toast('Finite control',{id:'finite',duration:20})}>Finite</button>
<Toaster />`;
const actions=[{click:'.add'},{wait:40},{click:'.update'},{wait:320},{click:'.finite'},{wait:320}];
const before=await mountRun(runtime(original,harness),'Harness.svelte',{actions});
const after=await mountRun(runtime(patched(),harness),'Harness.svelte',{actions});
if(!before.texts[2].includes('Persistent initial'))throw Error('Initial infinite toast did not stay mounted');
if(before.texts[4].includes('Persistent updated'))throw Error('Original update did not reproduce premature removal: '+JSON.stringify(before));
if(!after.texts[4].includes('Persistent updated'))throw Error('Exact patch did not keep the updated infinite toast: '+JSON.stringify(after));
if(after.texts.at(-1).includes('Finite control'))throw Error('Finite-duration dismissal regressed');
const traced=await mountRun(runtime(original,harness,true),'Harness.svelte',{actions:actions.slice(0,4)});
const calls=callsOf(traced);
console.log('PASS: original infinite toast survives until update, then disappears; referenceDiff preserves it.');
console.log('PASS: a finite-duration control still dismisses after applying the fix.');
console.log('BEFORE '+JSON.stringify(before.texts));console.log('AFTER '+JSON.stringify(after.texts));console.log('TRACE '+calls.join(' -> '));
