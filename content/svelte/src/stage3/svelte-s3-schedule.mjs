
const q = (key,type,concepts,prompt,file,difficulty,answerKey,verify,extra={}) => ({key,type,concepts,prompt,file,difficulty,answerKey,verify,hints:[],...extra});
export default { id:'svelte-s3-schedule', stage:3, sizeTier:'small',
  briefing: {
    "about": "A weekly shift schedule, built from five components. `App.svelte` owns the shifts (each with a day, a person and hours), the chosen day and the search text, and derives the shifts to show. `DayFilter` offers day buttons that report a choice through a callback, and a search box shared with `App` through a bindable prop. `ShiftList` renders a `ShiftRow` for each shown shift, and each row's Remove button calls a callback that `App` passed down. `ShiftTotals` adds up shifts and hours for the footer.",
    "files": [
      {
        "path": "src/App.svelte",
        "role": "Owns the shifts, day and search; derives the shown list; wires the children together."
      },
      {
        "path": "src/components/DayFilter.svelte",
        "role": "Day buttons that call back to the parent, and a bindable search field."
      },
      {
        "path": "src/components/ShiftList.svelte",
        "role": "The list of shifts, or a message when none match."
      },
      {
        "path": "src/components/ShiftRow.svelte",
        "role": "One shift with its Remove button."
      },
      {
        "path": "src/components/ShiftTotals.svelte",
        "role": "Footer with the number of shifts and the total hours."
      }
    ],
    "lessons": [
      "svelte-components",
      "svelte-props",
      "svelte-bindable",
      "svelte-events",
      "svelte-state",
      "svelte-derived",
      "svelte-derived-by",
      "svelte-composition",
      "svelte-control",
      "svelte-bindings",
      "svelte-attributes"
    ],
    "lookFor": [
      "Start in `App.svelte`: list its state and `shown`, then read the child tags at the bottom of the markup. For each child, note which array or callback it receives.",
      "Trace Remove from `ShiftRow` through `ShiftList` to `removeShift` in `App`. At each hop, write down what is passed on, and what `removeShift` does to `shifts`.",
      "Trace the search text from the input in `DayFilter` through the bindable `query` into `shown`, and write down each change made to it on the way.",
      "`find(fn)` returns the first item for which `fn` is true, or `undefined` when none is. Read `removeShift` with that in mind.",
      "For a trace, list the file whose handler runs, the state owner, then each file that re-renders with new data; a file that only forwards a callback is not a step. For prose, name each hop."
    ]
  }, questions:[
 q('q1','ordered_trace',["svelte-bindings","svelte-derived","svelte-state","svelte-bindable"],"A planner types a name into the search box. Start at the component that owns the box and end where the shift rows receive the narrowed list. Add the file whose code holds the box, the file that owns the state, then each file that re-renders with the changed data. A file whose props did not change does not count.","src/components/ShiftList.svelte",3,{"steps":[{"file":"src/components/DayFilter.svelte"},{"file":"src/App.svelte"},{"file":"src/components/ShiftList.svelte"}]},{"trace":{"entry":"src/App.svelte","actions":[{"input":"[aria-label=\"Search person\"]","value":"Mina"}],"probes":[{"file":"src/components/DayFilter.svelte","from":"let { current, onchange, query = $bindable(\"\") } = $props();","to":"let { current, onchange, query = $bindable(\"\") } = $props(); $effect.pre(() => { query; console.log(\"@@trace src/components/DayFilter.svelte\"); });"},{"file":"src/App.svelte","from":"let shown = $derived.by(() => {","to":"let shown = $derived.by(() => { console.log(\"@@trace src/App.svelte\");"},{"file":"src/components/ShiftList.svelte","from":"let { shifts = [], onremove } = $props();","to":"let { shifts = [], onremove } = $props(); $effect.pre(() => { shifts; console.log(\"@@trace src/components/ShiftList.svelte\"); });"},{"file":"src/components/ShiftTotals.svelte","from":"let { shifts = [] } = $props();","to":"let { shifts = [] } = $props(); $effect.pre(() => { shifts; console.log(\"@@trace src/components/ShiftTotals.svelte\"); });"}]}}),
 q('q2','click_line',['svelte-state','svelte-events','svelte-composition'],'A supervisor removes Dev’s Monday shift, but both Monday rows disappear. In the schedule state owner, click the line that removes the whole day.','src/components/ShiftRow.svelte',3,{file:'src/App.svelte',range:[22,22]},{fix:{line:22,text:'    shifts = shifts.filter((shift) => shift.id !== id);'},check:{entry:'src/App.svelte',actions:[{click:'[aria-label="Remove Dev"]'}],texts:['Weekly schedule Assigned coverage by day allMonTue Find person MonAri4 h RemoveMonDev2 h RemoveTueMina6 h Remove 3 shifts · 12 hours total','Weekly schedule Assigned coverage by day allMonTue Find person MonAri4 h RemoveTueMina6 h Remove 2 shifts · 10 hours total']}}),
 q('q3','multi_select',['svelte-props','svelte-derived','svelte-control','svelte-composition'],'After selecting Tue, which statements describe the relationship between the visible list and the totals?','src/App.svelte',3,{correct:[1,3]},{checks:[{entry:'src/App.svelte',actions:[{click:'nav button:nth-child(3)'}],texts:['Weekly schedule Assigned coverage by day allMonTue Find person MonAri4 h RemoveMonDev2 h RemoveTueMina6 h Remove 3 shifts · 12 hours total','Weekly schedule Assigned coverage by day allMonTue Find person TueMina6 h Remove 3 shifts · 12 hours total']}],reasoning:'App passes the derived shown array to ShiftList and the full shifts array to ShiftTotals. Choosing Tue therefore narrows rows while totals remain 3 shifts and 12 hours.'},{choices:["The totals shrink to 1 shift and 6 hours.","The list shows Mina’s Tuesday shift.","The day filter deletes the Monday entries.","The totals remain 3 shifts and 12 hours."]}),
 q('q4','mcq',['svelte-props','svelte-derived','svelte-bindings','svelte-bindable'],'A planner searches for ` Mina ` with spaces around the name. Which row remains after the derived search term is normalized?','src/App.svelte',4,{correct:3},{checks:[{entry:'src/App.svelte',actions:[{input:'[aria-label="Search person"]',value:' Mina '}],texts:['Weekly schedule Assigned coverage by day allMonTue Find person MonAri4 h RemoveMonDev2 h RemoveTueMina6 h Remove 3 shifts · 12 hours total','Weekly schedule Assigned coverage by day allMonTue Find person TueMina6 h Remove 3 shifts · 12 hours total']}],reasoning:'DayFilter binds its query prop back to App. App trims and lowercases the search term before matching people, so only Mina’s shift remains.'},{choices:["Ari only","No shifts","Ari and Dev","Mina only"]}),
q('q5','short_answer',['svelte-state','svelte-derived','svelte-events','svelte-composition'],'Select Mon, search for Ari, then remove Ari. With the code as written, how many hours does the totals footer report?','src/components/DayFilter.svelte',5,{accept:['6'],'match':'number'},{checks:[{entry:'src/App.svelte',actions:[{click:'nav button:nth-child(2)'},{input:'[aria-label="Search person"]',value:' Ari '},{click:'[aria-label="Remove Ari"]'}],texts:['Weekly schedule Assigned coverage by day allMonTue Find person MonAri4 h RemoveMonDev2 h RemoveTueMina6 h Remove 3 shifts · 12 hours total','Weekly schedule Assigned coverage by day allMonTue Find person MonAri4 h RemoveMonDev2 h Remove 3 shifts · 12 hours total','Weekly schedule Assigned coverage by day allMonTue Find person MonAri4 h Remove 3 shifts · 12 hours total','Weekly schedule Assigned coverage by day allMonTue Find person No shifts for this day. 1 shifts · 6 hours total']}]}),
{key:'q6',type:'free_text',concepts:['svelte-state','svelte-derived','svelte-composition'],prompt:'Explain how a day selection changes the schedule rows and why the totals footer can still describe shifts outside the selected day. Include the callback path and the two different arrays passed from the root.',file:'src/App.svelte',difficulty:5,answerKey:null,hints:[],task:'data-flow',graderContext:[{file:'src/App.svelte'},{file:'src/components/DayFilter.svelte'},{file:'src/components/ShiftList.svelte'},{file:'src/components/ShiftTotals.svelte'}],rubric:[{id:'event',point:'Explains that DayFilter calls onchange with a day and App updates its day state.',weight:2},{id:'filter',point:'Explains that shown derives a subset of shifts and is passed into ShiftList.',weight:2},{id:'totals',point:'Explains that ShiftTotals gets the full shifts array and therefore computes unfiltered totals.',weight:2}],verify:{evidence:{event:'src/components/DayFilter.svelte:5-8 and src/App.svelte:17-19, 28 — the option callback reaches chooseDay.',filter:'src/App.svelte:10-14, 28-29 — shown filters by day and is supplied to ShiftList.',totals:'src/App.svelte:29-30 — ShiftTotals receives shifts rather than shown.'}}}
]};
