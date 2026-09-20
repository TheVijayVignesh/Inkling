const fence=(s)=>`\`\`\`js\n${s}\n\`\`\``; const D=(driver,output)=>({driver,output});
const rub=[{id:'instant',point:'Explains timestamp parsing validates epoch values and day conversion uses UTC.',weight:3},{id:'group',point:'Explains event instants are grouped by their UTC day before daily sums are made.',weight:3},{id:'filter',point:'Explains the report keeps only UTC days in the selected month and sorts by day.',weight:2},{id:'totals',point:'Explains the entry module returns both monthly and all-event totals.',weight:2}];
export default {id:'js-s3-monthly',stage:3,sizeTier:'small',
  briefing: {
    "about": "A report of event amounts per day for one month. `events.js` supplies three sample events, each with an id, a timestamp string and an amount; one timestamp carries a `-04:00` offset. `clock.js` parses timestamps, throwing on a bad one, and derives other values from them. `group.js` buckets events by day in a `Map` and totals each bucket. `report.js` keeps the rows for February 2024, sorts them and formats them as text. `index.js` ties it together: `main` prints the report and returns its total next to the total of all events.",
    "files": [
      {
        "path": "src/clock.js",
        "role": "Timestamp helpers: parsing, day keys and comparing instants."
      },
      {
        "path": "src/events.js",
        "role": "Three sample events, and helpers to count them and total their amounts."
      },
      {
        "path": "src/group.js",
        "role": "Buckets events by day in a `Map` and totals each bucket."
      },
      {
        "path": "src/index.js",
        "role": "Entry point: `main` prints the report and returns two totals; `reportFor` formats any events."
      },
      {
        "path": "src/report.js",
        "role": "Keeps one month's rows, sorts them by day and formats them as text."
      }
    ],
    "lessons": [
      "js-dates",
      "js-collections",
      "js-arrays",
      "js-modules",
      "js-errors",
      "js-strings",
      "js-destructuring",
      "js-numbers",
      "js-bug-patterns"
    ],
    "lookFor": [
      "Follow one event's `at` string through `utcDay` in `clock.js`. Write down the value after `parseInstant`, after `toISOString` and after `slice`.",
      "Grouping, filtering and sorting happen in `group.js` and `report.js`. Follow one row through them and note its shape at every step.",
      "`main` returns `monthTotal` and `allEvents`. Find where each is computed and which events each one adds up.",
      "Find where `parseInstant` can throw, and list the functions waiting on it when it does. `reportFor` takes any events; `main` reads the sample ones.",
      "`startsWith(prefix)` tests how a string begins, `a.localeCompare(b)` orders two texts, and `slice(0, 10)` keeps the first ten characters (`substring(0, 10)` does the same). Find where each is used."
    ]
  },summaryRubric:rub,questions:[
{key:'q1',type:'ordered_trace',concepts:['js-modules','js-dates','js-collections'],file:'src/index.js',prompt:'Start at the entry point, where the monthly report is requested, and end at its formatted text. Counting rule: list every function this repo defines that runs on the path, once each, in the order it starts running. A factory such as `createX` and the lookups it calls count; built-ins do not.',answerKey:{steps:[{file:'src/index.js',name:'main'},{file:'src/events.js',name:'readEvents'},{file:'src/report.js',name:'monthlyReport'},{file:'src/group.js',name:'totalsByDay'},{file:'src/group.js',name:'byUtcDay'},{file:'src/clock.js',name:'utcDay'},{file:'src/clock.js',name:'parseInstant'},{file:'src/report.js',name:'formatMonthly'}]},hints:[],difficulty:3,verify:{driver:`import { main } from './src/index.js'; main();`}},
{key:'q2',type:'click_line',concepts:['js-dates'],file:'src/clock.js',prompt:'An event recorded before midnight locally appears under the next day’s column in the monthly report. In clock.js, click the line that turns an event’s timestamp into the day it is filed under.',answerKey:{file:'src/clock.js',range:[8,8]},hints:['Follow the day label used as the Map key back to where it is computed.'],difficulty:3,verify:{mutation:{line:8,text:'  return String(parseInstant(value).getTime());'},check:{driver:`import { utcDay } from './src/clock.js'; console.log(utcDay('2024-03-01T23:30:00-05:00'));`,output:'2024-03-02'}}},
{key:'q3',type:'predict_output',concepts:['js-dates','js-collections'],file:'src/index.js',prompt:'Report these three events by UTC day and total amount. What is printed?\n\n'+fence(`import { reportFor } from './src/index.js';\nconst rows=[{id:1,at:'2024-01-31T20:00:00-04:00',amount:5},{id:2,at:'2024-02-01T01:00:00Z',amount:7},{id:3,at:'2024-02-01T09:00:00Z',amount:3}]; console.log(reportFor(rows));`),answerKey:null,hints:['Trace each parsed instant into the grouping key, then total amounts that share a bucket.'],difficulty:3,verify:{output:'2024-02-01=15'}},
{key:'q4',type:'multi_select',concepts:['js-dates','js-collections'],file:'src/index.js',prompt:'Which statements about grouping and reporting are true? Select all that apply.',choices:['Different timestamp strings can identify the same instant.','Events added to one UTC-day bucket retain their arrival order.','Events on the same UTC day share one Map bucket.','The monthly report filters using the original local-date substring.'],answerKey:{correct:[0,1,2]},hints:['Follow the timestamp conversion into the Map key, then note how rows are appended.'],difficulty:4,verify:{checks:[D(`import { sameInstant } from './src/clock.js'; import { byUtcDay } from './src/group.js'; import { monthlyReport } from './src/report.js'; const rows=[{id:'first',at:'2024-01-31T20:00:00-04:00',amount:1},{id:'second',at:'2024-02-01T00:00:00Z',amount:2}]; const g=byUtcDay(rows); console.log(sameInstant(rows[0].at,rows[1].at), g.size, [...g.values()][0].map(x=>x.id).join(',')); console.log(monthlyReport(rows).map(x=>x.day).join(','));`,'true 1 first,second\n2024-02-01')]}},
{key:'q5',type:'short_answer',concepts:['js-dates','js-errors'],file:'src/index.js',prompt:'What is the error class name thrown when `reportFor([{at:"not-a-date",amount:1}])` runs?',answerKey:{accept:['RangeError'],match:'exact'},hints:[],difficulty:4,verify:{checks:[D(`import { reportFor } from './src/index.js'; let name; try { reportFor([{at:'not-a-date',amount:1}]); } catch(e) { name=e.name; } console.log(name);`,'RangeError')]}},
{key:'q6',type:'free_text',concepts:['js-dates','js-collections'],file:'src/index.js',prompt:'Explain how a timestamp becomes a monthly report row. Include parsing, UTC grouping, daily aggregation, filtering, sorting, and the difference between monthly and all-event totals.',task:'data-flow',graderContext:[{file:'src/index.js',name:'main'},{file:'src/clock.js',name:'utcDay'},{file:'src/group.js',name:'byUtcDay'},{file:'src/group.js',name:'totalsByDay'},{file:'src/report.js',name:'monthlyReport'}],rubric:rub,hints:[],difficulty:5,verify:{evidence:{instant:'src/clock.js:1-9 — parseInstant validates and utcDay derives the ISO date.',group:'src/group.js:3-19 — Map groups by UTC day and totals each row group.',filter:'src/report.js:3-7 — month-prefix filtering and ascending day sort.',totals:'src/index.js:4-10, src/events.js:13-15 — monthly rows and all event amounts are computed separately.'}}}
]};
