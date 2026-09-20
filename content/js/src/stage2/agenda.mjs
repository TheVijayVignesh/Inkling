const fence = (s) => `\`\`\`js\n${s}\n\`\`\``;
const d = (s, output) => ({ driver:s, output });
export default {
  id:'js-s2-agenda', stage:2, sizeTier:'file',
  briefing: {
    "about": "Helpers for a booking calendar. Each appointment, or slot, is an object with an `id` and `start` and `end` timestamps written as ISO 8601 text: some end in `Z` (UTC), some carry an offset such as `+02:00`. `parseSlot` turns that text into `Date` values and throws a `RangeError` on a bad timestamp. The other helpers build on it: they measure a slot in minutes, decide whether a slot is still ahead of a given moment, put slots in order, group them by day for an agenda view, and check whether two slots clash.",
    "files": [
      {
        "path": "src/index.js",
        "role": "Every helper: parsing, duration, availability, ordering, grouping by day and clash checks."
      }
    ],
    "lessons": [
      "js-dates",
      "js-arrays",
      "js-collections",
      "js-values-copy",
      "js-strings",
      "js-destructuring",
      "js-conditionals"
    ],
    "lookFor": [
      "Find each helper that turns a timestamp string into a `Date` or an instant, and each one that compares or slices the original string instead.",
      "Read the comparison operators in `isAvailable`, `overlaps` and `sortSlots`. For two times that are exactly equal, write down what each one returns.",
      "In `dayGroups`, follow one slot that has an offset from `slot.start` through `new Date`, `toISOString` and `slice` to its `Map` key.",
      "`a.localeCompare(b)` compares two texts character by character and returns a negative number, zero or a positive number. Find where `sortSlots` uses it and what it is given.",
      "For `sortSlots`, `dayGroups` and `firstOpenAfter`, note whether the result is a new array or object, or something that was passed in."
    ]
  }, questions:[
    {key:'q1',type:'predict_output',concepts:['js-dates','js-arrays'],file:'src/index.js',prompt:'Pass these two appointments to the current `sortSlots` and `agendaSummary` implementations. What lines do the calls print, in order?\n\n'+fence(`import { sortSlots, agendaSummary } from './src/index.js';\nconst rows=[{id:'later',start:'2025-02-28T23:30:00Z',end:'2025-03-01T00:00:00Z'},{id:'earlier',start:'2025-03-01T01:00:00+02:00',end:'2025-03-01T02:00:00+02:00'}];\nconsole.log(sortSlots(rows).map(x=>x.id).join(',')); console.log(agendaSummary(rows).map(x=>x.day+':'+x.count).join('|'));`),answerKey:null,hints:['Track which helper reads source strings and which helper derives a day key.'],difficulty:3,verify:{output:'later,earlier\n2025-02-28:2'}},
    {key:'q2',type:'short_answer',concepts:['js-dates'],file:'src/index.js',prompt:'For a slot whose `start` is `2025-01-01T10:15:00+02:00` and whose `end` is `2025-01-01T09:45:00Z`, what number does `durationMinutes` return?',answerKey:{accept:['90'],match:'number'},hints:[],difficulty:2,verify:{checks:[d(`import { durationMinutes } from './src/index.js'; console.log(durationMinutes({start:'2025-01-01T10:15:00+02:00',end:'2025-01-01T09:45:00Z'}));`,'90')]}},
    {key:'q3',type:'multi_select',concepts:['js-dates','js-arrays'],file:'src/index.js',prompt:'Which statements match the scheduling helpers? Select all that apply.',choices:['Sorting returns a new array and leaves the input order intact.','A slot is available when its start is equal to now.','Two intervals that only touch at an endpoint do not overlap.','Grouping uses the UTC calendar day of the start instant.'],answerKey:{correct:[0,2,3]},hints:['Use an equality boundary for availability, an endpoint-touching pair for overlap, and compare the input with the returned array.'],difficulty:3,verify:{checks:[d(`import { sortSlots, isAvailable, overlaps, dayGroups } from './src/index.js';\nconst a={start:'2024-01-01T10:00:00Z',end:'2024-01-01T11:00:00Z'}; const b={start:'2024-01-01T11:00:00Z',end:'2024-01-01T12:00:00Z'}; const list=[b,a]; const sorted=sortSlots(list); console.log(list[0]===b, sorted[0]===a, isAvailable(a,a.start), overlaps(a,b), [...dayGroups([a]).keys()][0]);`,'true true false false 2024-01-01')]}},
    {key:'q4',type:'click_line',concepts:['js-dates','js-arrays'],file:'src/index.js',prompt:'Two calendar appointments are displayed in an order that disagrees with their chronological start times when one timestamp has an offset. While reviewing index.js, click the line that decides the displayed order.',answerKey:{file:'src/index.js',range:[21,21]},hints:[],difficulty:3,verify:{fix:{line:21,text:'  return [...slots].sort((left, right) => new Date(left.start) - new Date(right.start));'},check:{driver:`import { sortSlots } from './src/index.js'; const rows=[{id:'later',start:'2025-02-28T23:30:00Z'},{id:'earlier',start:'2025-03-01T01:00:00+02:00'}]; console.log(sortSlots(rows).map(x=>x.id).join(','));`,output:'earlier,later'}}},
    {key:'q5',type:'free_text',concepts:['js-dates','js-arrays'],file:'src/index.js',prompt:'Explain how a slot is validated and how the agenda is ordered and grouped, and how availability and clash checks treat two times that are exactly equal. Describe the current comparator accurately, including how it differs from chronological ordering for offset-bearing timestamps.',task:'explain-file',rubric:[{id:'parse',point:'Explains parseSlot constructs Dates and rejects invalid endpoints.',weight:2},{id:'order',point:'Explains sortSlots sorts a copy by string comparison (`localeCompare`) of the original start strings, which can disagree with instant order.',weight:2},{id:'groups',point:'Explains dayGroups converts starts to ISO UTC day keys and collects rows in a Map.',weight:3},{id:'boundary',point:'Explains availability and overlap use strict comparisons at time boundaries.',weight:2}],hints:[],difficulty:5,verify:{evidence:{parse:'src/index.js:2-7 — Date parsing and invalid timestamp guard.',order:'src/index.js:20-21 — copy plus lexical comparison of original start strings.',groups:'src/index.js:24-32 — ISO UTC day key and Map buckets.',boundary:'src/index.js:14-17, 44-48 — strict interval comparisons.'}}},
  ]
};
