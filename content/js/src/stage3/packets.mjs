const fence=(s)=>`\`\`\`js\n${s}\n\`\`\``; const D=(driver,output)=>({driver,output});
const rub=[{id:'source',point:'Explains how source packet records are copied into the working collection.',weight:2},{id:'selection',point:'Explains readiness filtering happens before weight totals and ranking.',weight:3},{id:'ranking',point:'Explains ranking uses a copied array with a descending numeric comparator.',weight:3},{id:'format',point:'Explains the formatted report combines ranked codes and total ready weight.',weight:2}];
export default {id:'js-s3-packets',stage:3,sizeTier:'small',
  briefing: {
    "about": "A shipping report for a batch of packets. `source.js` returns three sample packets, each with a `code`, a `weight` and a `ready` flag, and can copy a list of them. `select.js` filters packets and adds up weights. `rank.js` orders packets by weight. `report.js` builds a report object (the ranked codes, the total weight and a count) and formats it as one line of text. `index.js` runs the whole path from the sample packets to a printed line.",
    "files": [
      {
        "path": "src/index.js",
        "role": "Entry point: `main` builds and prints the report; two small helpers read the source."
      },
      {
        "path": "src/rank.js",
        "role": "Orders packets by weight and picks codes, the top packet or the weakest."
      },
      {
        "path": "src/report.js",
        "role": "Builds the report object from ready packets and formats it as text."
      },
      {
        "path": "src/select.js",
        "role": "Filters packets (ready, heavy) and totals their weight."
      },
      {
        "path": "src/source.js",
        "role": "The three sample packets, and helpers to count, find and copy them."
      }
    ],
    "lessons": [
      "js-arrays",
      "js-values-copy",
      "js-immutability",
      "js-modules",
      "js-strings",
      "js-arrows",
      "js-bug-patterns"
    ],
    "lookFor": [
      "Find each place a new array or object is made and each place one is passed on as it is: start with `main`, `copyPackets`, `buildReport` and `rankPackets`.",
      "Find every call to `sort` and name the array it is called on and where that array came from.",
      "Read the comparator in `rank.js` for two weights you choose, including two equal ones: what does it return, and which packet comes first?",
      "In `buildReport`, note which list each of `rankCodes`, `totalWeight` and `ready.length` is given.",
      "`at(-1)` is the last item of an array; `find(fn)` returns the first item for which `fn` is true, or `undefined`. Find where `rank.js` and `source.js` use them."
    ]
  },summaryRubric:rub,questions:[
{key:'q1',type:'ordered_trace',concepts:['js-modules','js-arrays','js-immutability'],file:'src/index.js',prompt:'Start at the entry point, where the report is requested, and end at the returned text. Counting rule: list every function this repo defines that runs on the path, once each, in the order it starts running. A factory such as `createX` and the lookups it calls count; built-ins do not.',answerKey:{steps:[{file:'src/index.js',name:'main'},{file:'src/source.js',name:'readPackets'},{file:'src/source.js',name:'copyPackets'},{file:'src/report.js',name:'buildReport'},{file:'src/select.js',name:'readyPackets'},{file:'src/rank.js',name:'rankCodes'},{file:'src/rank.js',name:'rankPackets'},{file:'src/select.js',name:'totalWeight'},{file:'src/report.js',name:'formatReport'}]},hints:['Selection happens before ranking and summing.'],difficulty:3,verify:{driver:`import { main } from './src/index.js'; main();`}},
{key:'q2',type:'click_line',concepts:['js-arrays'],file:'src/rank.js',prompt:'The intake screen still shows packets in arrival order after a report is generated, while the printed report is ordered by weight. In rank.js, click the line that determines the report ordering.',answerKey:{file:'src/rank.js',range:[2,2]},hints:[],difficulty:3,verify:{mutation:{file:'src/rank.js',line:2,text:'  return [...packets];'},check:{driver:`import { rankCodes } from './src/rank.js'; console.log(rankCodes([{code:'a',weight:1},{code:'b',weight:5},{code:'c',weight:3}]).join(','));`,output:'b,c,a'}}},
{key:'q3',type:'predict_output',concepts:['js-arrays','js-immutability'],file:'src/index.js',prompt:'Build a report from the provided rows and compare the original order afterwards. What is printed?\n\n'+fence(`import { buildReport, formatReport } from './src/report.js';\nconst rows=[{code:'K',weight:4,ready:true},{code:'P',weight:9,ready:false},{code:'M',weight:7,ready:true}];\nconsole.log(formatReport(buildReport(rows))); console.log(rows.map(x=>x.code).join(','));`),answerKey:null,hints:['Separate which rows are selected from how the selected rows are ordered.'],difficulty:3,verify:{output:'M,K:11\nK,P,M'}},
{key:'q4',type:'multi_select',concepts:['js-arrays','js-immutability'],file:'src/index.js',prompt:'Which statements follow from the source, selection, and ranking helpers? Select all that apply.',choices:['In the report built by buildReport, a non-ready packet adds to readyWeight.','Equal weights compare as zero, so their relative order is not explicitly changed by the comparator.','copyPackets creates a new packet object for each item.','rankPackets mutates the input array.'],answerKey:{correct:[1,2]},hints:['Follow the filter boundary and the spread used before sort.'],difficulty:4,verify:{checks:[D(`import { copyPackets, readPackets } from './src/source.js'; import { rankPackets } from './src/rank.js'; import { buildReport } from './src/report.js';\nconst a=readPackets(); const c=copyPackets(a); const tied=[{code:'x',weight:1,ready:true},{code:'y',weight:1,ready:true}]; const b=[{code:'x',weight:1,ready:true},{code:'y',weight:3,ready:true}]; const before=b.slice(); console.log(c[0]!==a[0]); console.log(rankPackets(tied)[0].code); console.log(rankPackets(b)[0].code, b[0]===before[0]); console.log(buildReport([{code:'n',weight:30,ready:false}]).readyWeight);`,'true\nx\ny true\n0')]}},
{key:'q5',type:'short_answer',concepts:['js-arrays'],file:'src/index.js',prompt:'For a report built from one non-ready packet `{code:"A4",weight:7,ready:false}`, print `formatReport` and `summary` on separate lines. What exact text appears?',answerKey:{accept:[':0\n0 ready'],match:'exact'},hints:[],difficulty:4,verify:{checks:[D(`import { buildReport, formatReport, summary } from './src/report.js'; const r=buildReport([{code:'A4',weight:7,ready:false}]); console.log(formatReport(r)); console.log(summary(r));` ,':0\n0 ready')]}},
{key:'q6',type:'free_text',concepts:['js-arrays','js-immutability'],file:'src/index.js',prompt:'Explain how source records become a ranked ready-packet report, and point out where array and object copies are made.',task:'data-flow',graderContext:[{file:'src/index.js',name:'main'},{file:'src/source.js',name:'copyPackets'},{file:'src/report.js',name:'buildReport'},{file:'src/select.js',name:'readyPackets'},{file:'src/rank.js',name:'rankPackets'}],rubric:rub,hints:[],difficulty:5,verify:{evidence:{source:'src/index.js:4-8, src/source.js:17-19 — main reads source packets then copies each outer record.',selection:'src/report.js:4-11, src/select.js:1-3 — report selects ready rows before deriving codes and weight.',ranking:'src/rank.js:1-3 — spread-copy is sorted by descending weight.',format:'src/report.js:13-15, src/index.js:8-11 — codes and weight are formatted and returned.'}}}
]};
