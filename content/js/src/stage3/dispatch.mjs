const fence=(s)=>`\`\`\`js\n${s}\n\`\`\``;
const D=(driver,output)=>({driver,output});
const rub=[{id:'entry',point:'Explains how the entry module supplies the repository to the queue and waits for reports.',weight:2},{id:'load',point:'Explains missing jobs reject during the load step before a report is formatted.',weight:2},{id:'transform',point:'Explains payload length determines the outcome attached to a job.',weight:2},{id:'order',point:'Explains Promise.all returns reports in the input ID order even if work resolves at different times.',weight:3}];
const q6rub=[{id:'entry',point:'Explains how the entry module supplies the repository to the queue and waits for reports.',weight:1},{id:'load',point:'Explains that the queue path rejects for a missing job during the load step (RangeError), so Promise.all rejects the whole run and no partial report is formatted.',weight:3},{id:'preview',point:'Explains that preview fetches each id itself, filters out missing jobs and formats the rest without calling executeJob, so a missing id is dropped and the outcomes in its reports are undefined.',weight:3},{id:'transform',point:'Explains payload length determines the outcome attached to a job on the queue path.',weight:1},{id:'order',point:'Explains Promise.all returns reports in the input ID order even if work resolves at different times.',weight:2}];
export default {id:'js-s3-dispatch',stage:3,sizeTier:'small',
  briefing: {
    "about": "A job dispatcher spread over five modules. `store.js` holds two sample jobs in a `Map`, and `fetchJob` returns one as a promise, which holds `undefined` for an id it does not know. `jobs.js` loads a job, deciding what to do when it is missing, and gives each job an outcome from the length of its payload. `queue.js` builds a queue whose `run` method loads, executes and formats a list of jobs together with `Promise.all`. `report.js` turns jobs into report strings. `index.js` is the entry point: `main` runs the queue and prints the reports, and `preview` reaches formatted reports by a separate path.",
    "files": [
      {
        "path": "src/index.js",
        "role": "Entry point: `main` runs the queue and prints; `preview` formats jobs its own way."
      },
      {
        "path": "src/jobs.js",
        "role": "Loads a job from a repository, picks its outcome, and small job helpers."
      },
      {
        "path": "src/queue.js",
        "role": "`createQueue`: its `run` method takes ids through load, execute and format."
      },
      {
        "path": "src/report.js",
        "role": "Formats jobs as `id=outcome` strings and counts reviews."
      },
      {
        "path": "src/store.js",
        "role": "The sample jobs in a `Map`, with async lookup and a way to save a result."
      }
    ],
    "lessons": [
      "js-modules",
      "js-promises",
      "js-async",
      "js-errors",
      "js-collections",
      "js-strings",
      "js-closures",
      "js-arrows",
      "js-arrays",
      "js-functions",
      "js-conditionals",
      "js-bug-patterns"
    ],
    "lookFor": [
      "Trace one id from `main` to the printed line. Note each module you cross and what is handed over at each step.",
      "`main` and `preview` in `index.js` both turn ids into reports. For each, read how it looks up an id and what it does between the lookup and the formatting.",
      "In `queue.js`, `run` gives `Promise.all` one async callback per id. Follow one id through the callback, then follow the results back out.",
      "Read `loadJob` and `executeJob` in `jobs.js` line by line, including each comparison and the value it compares with.",
      "`{ run, size }` and `createQueue({ fetchJob })` use property shorthand (the key is the variable's name); `async (id) => ...` is an arrow function that returns a promise."
    ]
  },summaryRubric:rub,questions:[
{key:'q1',type:'ordered_trace',concepts:['js-modules','js-promises','js-async'],file:'src/index.js',prompt:'Start at the entry point, where requested job ids go in, and end where the reports are printed. Counting rule: list every function this repo defines that runs on the path, once each, in the order it starts running. A factory such as `createX` and the lookups it calls count; built-ins do not.',answerKey:{steps:[{file:'src/index.js',name:'main'},{file:'src/queue.js',name:'createQueue'},{file:'src/queue.js',name:'run'},{file:'src/jobs.js',name:'loadJob'},{file:'src/store.js',name:'fetchJob'},{file:'src/jobs.js',name:'executeJob'},{file:'src/report.js',name:'formatReport'}]},hints:[],difficulty:3,verify:{driver:`import { main } from './src/index.js'; await main();`}},
{key:'q2',type:'click_line',concepts:['js-strings'],file:'src/jobs.js',prompt:'A six-character payload is being flagged for manual review, although the service policy sends only longer payloads there. In jobs.js, click the line that assigns this outcome.',answerKey:{file:'src/jobs.js',range:[8,8]},hints:[],difficulty:3,verify:{fix:{line:8,text:'  const outcome = job.payload.length > 6 ? "review" : "ready";'},check:{driver:`import { executeJob } from './src/jobs.js'; console.log(executeJob({id:1,payload:'123456'}).outcome);`,'output':'ready'} }},
{key:'q3',type:'predict_output',concepts:['js-promises','js-errors','js-async','js-collections','js-strings'],file:'src/index.js',prompt:'Preview IDs 2, 99, and 1, then ask the queue for IDs 2 and 1. What strings does each path produce?\n\n'+fence(`import { preview } from './src/index.js';\nimport { createQueue } from './src/queue.js';\nimport { fetchJob } from './src/store.js';\nconsole.log((await preview([2,99,1])).join('|')); console.log((await createQueue({fetchJob}).run([2,1])).join('|'));`),answerKey:null,hints:[],difficulty:3,verify:{output:'2=undefined|1=undefined\n2=review|1=ready'}},
{key:'q4',type:'multi_select',concepts:['js-promises','js-errors','js-async','js-collections'],file:'src/index.js',prompt:'For a request containing one missing ID, which statements are true? Select all that apply.',choices:['The load step rejects with a RangeError.','The queue silently omits the missing job.','Promise.all rejects the run rather than returning a partial report array.','The preview path filters out missing jobs before formatting.'],answerKey:{correct:[0,2,3]},hints:['Compare the queue’s loader path with the entry module’s preview path.'],difficulty:4,verify:{checks:[D(`import { createQueue } from './src/queue.js'; import { fetchJob } from './src/store.js'; import { preview } from './src/index.js';\nlet name; try { await createQueue({fetchJob}).run([99]); } catch(e) { name=e.name; } console.log(name); console.log((await preview([99])).length);`, 'RangeError\n0')]}},
{key:'q5',type:'short_answer',concepts:['js-promises','js-collections','js-strings'],file:'src/index.js',prompt:'Using `fetchJob` from store.js, first call `saveResult(1, "done")`. Then print these three values, in order, each on its own line: `(await createQueue({ fetchJob }).run([1])).join("|")`, `(await preview([1])).join("|")` and `executeJob(await fetchJob(1)).outcome`. What exact three lines appear?',answerKey:{accept:['1=ready\n1=undefined\nready'],match:'exact'},hints:[],difficulty:4,verify:{checks:[D(`import { saveResult, fetchJob } from './src/store.js'; import { createQueue } from './src/queue.js'; import { preview } from './src/index.js'; import { executeJob } from './src/jobs.js'; saveResult(1,'done'); console.log((await createQueue({fetchJob}).run([1])).join('|')); console.log((await preview([1])).join('|')); console.log(executeJob(await fetchJob(1)).outcome);`,'1=ready\n1=undefined\nready')]}},
{key:'q6',type:'free_text',concepts:['js-promises','js-async'],file:'src/index.js',prompt:'Trace the data flow from a requested ID through lookup, outcome selection, and report formatting. Explain how a missing ID is treated by the queue path and by the preview path, and in what order the queue returns its reports.',task:'data-flow',graderContext:[{file:'src/index.js',name:'main'},{file:'src/queue.js',name:'run'},{file:'src/jobs.js',name:'loadJob'},{file:'src/jobs.js',name:'executeJob'},{file:'src/report.js',name:'formatReport'},{file:'src/index.js',name:'preview'}],rubric:q6rub,hints:[],difficulty:5,verify:{evidence:{entry:'src/index.js:5-10 — main injects fetchJob into a queue, awaits IDs 1 and 2, and prints reports.',load:'src/jobs.js:1-5 — missing lookup throws RangeError.',transform:'src/jobs.js:7-10 — outcome is chosen by payload length.',order:'src/queue.js:5-12 — Promise.all maps input IDs and preserves result ordering.',preview:'src/index.js:12-16 — preview fetches each id itself, drops missing jobs with filter(Boolean) and formats them without calling executeJob.'}}}
]};
