const fence = (s) => `\`\`\`js\n${s}\n\`\`\``;
const d = (s, output) => ({ driver:s, output });
export default {
  id:'js-s2-tasks', stage:2, sizeTier:'file',
  briefing: {
    "about": "A small job runner. `runOne` takes a task and a set of handlers: it awaits `execute`, logs the task as done or failed, calls an optional `onError` on failure, and runs an optional `close` clean-up in a `finally` block. `runBatch` loops over a list of tasks with `runOne` and collects each result and a shared log. `runConcurrent`, `retry` and `mapSettled` run the same kind of work in other ways. The remaining helpers read the results: counting failures, listing successful ids, formatting each result as text and turning the log into a `Map` of states by id.",
    "files": [
      {
        "path": "src/index.js",
        "role": "The runners (one task, a batch, concurrent, retry, settled) and the result helpers."
      }
    ],
    "lessons": [
      "js-promises",
      "js-async",
      "js-errors",
      "js-collections",
      "js-arrays",
      "js-functions",
      "js-prototypes",
      "js-modules"
    ],
    "lookFor": [
      "In `runOne`, list what the `try`, `catch` and `finally` blocks each do, in the order they run, for a task that succeeds and for one that rejects. Note which of them can reach the caller.",
      "In `runBatch`, `runConcurrent` and `retry`, find each call to `execute` and the line that decides whether the next call waits for it.",
      "Result objects are told apart with `'error' in result`, which asks whether that key exists. Find every helper that relies on it and what each does with the answer.",
      "`auditStates` is a `reduce` that starts from a `new Map()`, and `set` returns that Map. Write down what the Map holds after each log entry, for a log you choose."
    ]
  }, questions:[
    {key:'q1',type:'predict_output',concepts:['js-promises','js-async'],file:'src/index.js',prompt:'Run two tasks in sequence, one successful and one rejected. What are the formatted outcomes, audit states, and close count?\n\n'+fence(`import { runBatch, countFailures, auditStates, createHandlers, formatResult } from './src/index.js';\nconst h=createHandlers(async t=>{if(t.id===2) throw new Error('offline'); return t.id*10});\nconst r=await runBatch([{id:1},{id:2}],h); console.log(r.results.map(formatResult).join('|')); console.log(countFailures(r.results), h.closed(), [...auditStates(r.log)].map(x=>x.join(':')).join(','));`),answerKey:null,hints:['Track each task result and audit entry as separate outputs.'],difficulty:3,verify:{output:'1:10|2:error\n1 2 1:done,2:failed'}},
    {key:'q2',type:'short_answer',concepts:['js-promises','js-async','js-errors'],file:'src/index.js',prompt:'Call `runOne` for `{id:"x"}` with an empty `log` array as the third argument, an `execute` that rejects with `Error("no")`, and a `close` that sets a variable `closed` to `true`. Then run `console.log(r.id, r.error, log[0].state, closed)`, where `r` is the returned result. What exact four values appear? Write them separated by single spaces.',answerKey:{accept:['x no failed true'],match:'exact'},hints:[],difficulty:2,verify:{checks:[d(`import { runOne } from './src/index.js';\nconst log=[]; let closed=false; const r=await runOne({id:'x'},{execute:async()=>{throw new Error('no')},close:async()=>{closed=true}},log); console.log(r.id, r.error, log[0].state, closed);`,'x no failed true'),d(`import { runOne } from './src/index.js'; const log=[]; let result; try { await runOne({id:'x'},{execute:async()=>42,close:async()=>{throw Error('cleanup')}},log); } catch(e) { result=e.message; } console.log(result,log[0].state);`,'cleanup done')]}},
    {key:'q3',type:'multi_select',concepts:['js-promises','js-async','js-errors'],file:'src/index.js',prompt:'Which statements about this file are true? Select all that apply.',choices:['runBatch preserves task order and completes one task before starting the next.','runConcurrent starts both task callbacks before either callback resolves.','runOne skips close when execute rejects.','retry throws the last observed failure after its attempts are exhausted.'],answerKey:{correct:[0,1,3]},hints:['Use deferred promises to distinguish start order from completion order.'],difficulty:3,verify:{checks:[d(`import { runOne, runBatch, runConcurrent, retry } from './src/index.js';\nconst order=[]; const tasks=[{id:1},{id:2}]; await runBatch(tasks,{execute:async t=>{order.push('s'+t.id);return t.id},close:async t=>order.push('c'+t.id)}); console.log(order.join(',')); let started=[]; let release; const gate=new Promise(resolve=>release=resolve); const pending=runConcurrent(tasks,async t=>{started.push(t.id); await gate; return t.id}); console.log(started.join(',')); release(); console.log((await pending).length); let closed=false; const failed=await runOne({id:'bad'},{execute:async()=>{throw Error('x')},close:async()=>{closed=true}}); console.log(failed.error, closed); try{await retry({},async()=>{throw new Error('last')},2)}catch(e){console.log(e.message)}`,'s1,c1,s2,c2\n1,2\n2\nx true\nlast')]}},
    {key:'q4',type:'click_line',concepts:['js-errors'],file:'src/index.js',prompt:'A task execution succeeds, but its cleanup hook rejects and the whole batch rejects instead of returning the task result. While reviewing index.js, click the line that lets that rejection escape.',answerKey:{file:'src/index.js',range:[13,13]},hints:['Follow the awaited cleanup after the catch branch has finished.'],difficulty:4,verify:{fix:{line:13,text:'    if (handlers.close) await handlers.close(task).catch(() => {});'},check:{driver:`import { runBatch } from './src/index.js'; let out; try { const b=await runBatch([{id:'a'}],{execute:async()=>1,close:async()=>{throw new Error('cleanup')}}); out=b.results.map(r=>r.id+'='+r.result).join(','); } catch(e) { out='rejected'; } console.log(out);`,output:'a=1'}}},
    {key:'q5',type:'short_answer',concepts:['js-collections'],file:'src/index.js',prompt:'Run `runBatch` on two tasks with id `x`; the first execution resolves and the second rejects. Let its result be `r`. What single state does `auditStates(r.log).get("x")` return?',answerKey:{accept:['failed'],match:'exact'},hints:[],difficulty:3,verify:{checks:[d(`import { runBatch, auditStates } from './src/index.js'; let calls=0; const r=await runBatch([{id:'x'},{id:'x'}],{execute:async()=>{if(++calls===2) throw new Error('late'); return 1;}}); console.log(auditStates(r.log).get('x'));`,'failed')] }},
  ]
};
