const fence=(s)=>`\`\`\`js\n${s}\n\`\`\``; const D=(driver,output)=>({driver,output});
const rub=[{id:'entry',point:'Explains that main passes its entries to a shift and formats the returned history.',weight:2},{id:'policy',point:'Explains copied numeric normalization and filtering of nonfinite and zero amounts.',weight:2},{id:'state',point:'Explains the closure cursor consumes each queued entry at most once.',weight:3},{id:'ledger',point:'Explains the ledger accumulates balances and returns copied history records.',weight:3}];
export default {id:'js-s3-shift',stage:3,sizeTier:'small',
  briefing: {
    "about": "A shift's ledger: a list of money entries is worked through one at a time, and each step updates a running balance. `index.js` holds three sample entries, each a label and an amount, and `main` runs a whole shift over them and prints its history. `shift.js` creates a shift: it normalises the entries, keeps the usable ones in a queue, and steps through them with `advance` or all at once with `run`. Each step goes to a ledger from `ledger.js`, which keeps the balance and a history of `{ label, balance }` records. `policy.js` holds the rules for entries, and `format.js` turns a history into text.",
    "files": [
      {
        "path": "src/format.js",
        "role": "Turns a history into `label=balance` text and summarises it."
      },
      {
        "path": "src/index.js",
        "role": "The sample entries; `main` runs a full shift and prints it; `preview` takes one step."
      },
      {
        "path": "src/ledger.js",
        "role": "`createLedger`: a private balance and history, with record, current and snapshot."
      },
      {
        "path": "src/policy.js",
        "role": "Rules for entries: normalising amounts, deciding which are usable, small totals."
      },
      {
        "path": "src/shift.js",
        "role": "`createShift`: the queue of usable entries, a position in it, and the ledger."
      }
    ],
    "lessons": [
      "js-closures",
      "js-arrays",
      "js-values-copy",
      "js-immutability",
      "js-modules",
      "js-numbers"
    ],
    "lookFor": [
      "A shift and a ledger each keep private state in a closure. List the variables each owns and which functions can change them.",
      "Some data is copied on the way in and some on the way out. Work out which objects a caller could still change afterwards.",
      "Read the entry rules before you count steps: which entries reach the queue at all?",
      "`advance` and `run` share one position. Think about what a later call sees after an earlier one."
    ]
  },summaryRubric:rub,questions:[
{key:'q1',type:'ordered_trace',concepts:['js-arrays','js-closures','js-immutability'],file:'src/index.js',prompt:'Start at the entry point and end at the formatted history of one full shift. Add each function on the way, in the order it runs.',answerKey:{steps:[{file:'src/index.js',name:'main'},{file:'src/shift.js',name:'createShift'},{file:'src/policy.js',name:'normalizeEntries'},{file:'src/policy.js',name:'isUsable'},{file:'src/shift.js',name:'run'},{file:'src/shift.js',name:'advance'},{file:'src/ledger.js',name:'record'},{file:'src/ledger.js',name:'snapshot'},{file:'src/format.js',name:'formatHistory'}]},hints:['The shift builds a filtered queue before its first ledger update.'],difficulty:3,verify:{driver:`import { main } from './src/index.js'; main();`}},
{key:'q2',type:'click_line',concepts:['js-closures'],file:'src/index.js',prompt:'Within one shift instance, repeated advances continue from the next entry even though the caller never passes an offset. While reviewing index.js, click the line that keeps this progress between calls.',answerKey:{file:'src/shift.js',range:[7,7]},hints:[],difficulty:3,verify:{mutation:{line:7,text:'  const cursor = { valueOf: () => 0 };'},check:{driver:`import { createShift } from './src/shift.js'; const s=createShift([{label:'a',amount:1},{label:'b',amount:2}]); s.advance(); console.log(s.remaining());`,output:'1'}}},
{key:'q3',type:'predict_output',concepts:['js-arrays','js-closures','js-immutability'],file:'src/index.js',prompt:'Advance through the input and inspect the original value after normalization. What is printed?\n\n'+fence(`import { preview } from './src/index.js';\nconst rows=[{label:'cash',amount:'5'},{label:'void',amount:0},{label:'fee',amount:'-2'}];\nconsole.log(await preview(rows)); console.log(rows[0].amount, typeof rows[0].amount);`),answerKey:null,hints:['Compare the value returned by the preview with the value still stored in the first input object.'],difficulty:3,verify:{output:'5\n5 string'}},
{key:'q4',type:'multi_select',concepts:['js-arrays','js-immutability'],file:'src/index.js',prompt:'Which statements are true after constructing and running a shift? Select all that apply.',choices:['Changing an input amount string into a number also changes the caller’s object.','The history snapshot contains separate row objects from the ledger’s private history.','Zero amounts are removed before the cursor is initialized.','Formatting a history snapshot changes the shift’s remaining queue.'],answerKey:{correct:[1,2]},hints:['Follow each map and snapshot operation to see which objects are reused.'],difficulty:4,verify:{checks:[D(`import { createShift } from './src/shift.js'; import { formatHistory } from './src/format.js'; const input=[{label:'a',amount:'3'},{label:'z',amount:0},{label:'b',amount:2}]; const s=createShift(input); const first=s.advance(); const before=s.remaining(); formatHistory(s.ledger.snapshot()); const unchanged=before===s.remaining(); const h=s.run(); h[0].balance=99; console.log(first, typeof input[0].amount, h.length, unchanged, s.remaining(), s.ledger.snapshot()[0].balance);`, '3 string 2 true 0 3')]}},
{key:'q5',type:'short_answer',concepts:['js-closures','js-arrays'],file:'src/index.js',prompt:'For `s=createShift([{label:"a",amount:1}])`, call `advance()` once and then print `String(s.advance())`. What string appears?',answerKey:{accept:['undefined'],match:'exact'},hints:[],difficulty:4,verify:{checks:[D(`import { createShift } from './src/shift.js'; const s=createShift([{label:'a',amount:1}]); s.advance(); console.log(String(s.advance()));`,'undefined')]}},
{key:'q6',type:'free_text',concepts:['js-arrays','js-closures'],file:'src/index.js',prompt:'Explain how input entries become a sequence of ledger records, including the role of the queue, cursor, captured balance, and snapshots.',task:'data-flow',graderContext:[{file:'src/index.js',name:'main'},{file:'src/shift.js',name:'createShift'},{file:'src/policy.js',name:'normalizeEntries'},{file:'src/ledger.js',name:'createLedger'},{file:'src/format.js',name:'formatHistory'}],rubric:rub,hints:[],difficulty:5,verify:{evidence:{entry:'src/index.js:10-16 — main creates the shift, runs it, and formats the history.',policy:'src/policy.js:1-7 — entries are copied, converted, and filtered.',state:'src/shift.js:4-26 — queue and cursor live in the factory closure and advance consumes rows.',ledger:'src/ledger.js:1-20 — balance accumulates and snapshot clones each history row.'}}}
]};
