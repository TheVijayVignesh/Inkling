
const q = (key,type,concepts,prompt,file,difficulty,answerKey,verify,extra={}) => ({key,type,concepts,prompt,file,difficulty,answerKey,verify,hints:[],...extra});
export default { id:'svelte-s3-intake', stage:3, sizeTier:'small',
  briefing: {
    "about": "An intake desk for support tickets, built from five components. `App.svelte` owns the state: the tickets, the chosen priority filter and the search text. It derives the visible tickets from those and passes data down as props. `QueueToolbar` shows the priority buttons and a search box: the buttons report a choice back through a callback, and the search text is shared with `App` through a bindable prop. `TicketList` renders a `TicketRow` for each visible ticket, and each row's Close button calls a remove callback that starts in `App`. `QueueSummary` shows counts for the queue.",
    "files": [
      {
        "path": "src/App.svelte",
        "role": "Owns the tickets, filter and search; derives the visible list; wires the children together."
      },
      {
        "path": "src/components/QueueSummary.svelte",
        "role": "Footer with counts: open, high priority and shown."
      },
      {
        "path": "src/components/QueueToolbar.svelte",
        "role": "Priority buttons that call back to the parent, and a bindable search field."
      },
      {
        "path": "src/components/TicketList.svelte",
        "role": "The ticket list, or a message when nothing matches."
      },
      {
        "path": "src/components/TicketRow.svelte",
        "role": "One ticket with its Close button."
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
      "Start in `App.svelte`: list its state and derived values, then read the three child tags at the bottom of the markup. For each child, note what it receives and what it can ask the parent to do.",
      "Trace the Close button from `TicketRow` through `TicketList` to `removeTicket` in `App`. At each hop, write down what is passed on and where it ends up.",
      "Find the array that `App` gives to `TicketList` and the array it gives to `QueueSummary`, and the state or derived value each one comes from.",
      "`QueueToolbar` takes `current` and `onchange` as plain props and `query` as a bindable prop. Find the line in `App` that connects each one, and how a change travels back.",
      "For a trace, list the file whose handler runs, the state owner, then each file that re-renders with new data; a file that only forwards a callback is not a step. For prose, name each hop."
    ]
  }, questions:[
 q('q1','ordered_trace',["svelte-events","svelte-state","svelte-composition"],"A teammate clicks Close on a ticket. Start at the code the click runs and end where the queue summary receives the shorter queue. Add the file whose handler runs, the file that owns the state, then each file that re-renders with the changed data. A file that only passes a callback along does not count where it passes it.","src/components/TicketList.svelte",3,{"steps":[{"file":"src/components/TicketRow.svelte"},{"file":"src/App.svelte"},{"file":"src/components/TicketList.svelte"},{"file":"src/components/QueueSummary.svelte"}]},{"trace":{"entry":"src/App.svelte","actions":[{"click":"[aria-label=\"Close Update address\"]"}],"probes":[{"file":"src/components/TicketRow.svelte","from":"onclick={() => onremove(ticket.id)}","to":"onclick={() => { console.log(\"@@trace src/components/TicketRow.svelte\"); onremove(ticket.id); }}"},{"file":"src/App.svelte","from":"function removeTicket(id) {","to":"function removeTicket(id) { console.log(\"@@trace src/App.svelte\");"},{"file":"src/components/TicketList.svelte","from":"let { items = [], onremove } = $props();","to":"let { items = [], onremove } = $props(); $effect.pre(() => { items; console.log(\"@@trace src/components/TicketList.svelte\"); });"},{"file":"src/components/QueueSummary.svelte","from":"let { items = [], visibleCount = 0 } = $props();","to":"let { items = [], visibleCount = 0 } = $props(); $effect.pre(() => { items; console.log(\"@@trace src/components/QueueSummary.svelte\"); });"}]}}),
 q('q2','click_line',['svelte-state','svelte-events','svelte-composition'],'A teammate closes “Update address”, but “Reset access” disappears instead. In the desk’s state owner, click the line that makes the wrong row get removed.','src/components/TicketRow.svelte',3,{file:'src/App.svelte',range:[18,18]},{fix:{line:18,text:'    tickets = tickets.filter((ticket) => ticket.id !== id);'},check:{entry:'src/App.svelte',actions:[{click:'[aria-label="Close Update address"]'}],texts:['Intake deskOpen requests awaiting an owner. allhighnormal Search tickets Selected priority: all Choose a priority or search a subject to narrow the queue. Reset access high CloseUpdate address normal CloseReview export high Close 3 open 2 high priority 3 shown','Intake deskOpen requests awaiting an owner. allhighnormal Search tickets Selected priority: all Choose a priority or search a subject to narrow the queue. Reset access high CloseReview export high Close 2 open 2 high priority 2 shown']}}),
 q('q3','multi_select',['svelte-props','svelte-derived','svelte-control','svelte-composition'],'After choosing High in the toolbar, which statements describe the list and summary together?','src/App.svelte',3,{correct:[1,2]},{checks:[{entry:'src/App.svelte',actions:[{click:'nav button:nth-child(2)'}],texts:['Intake deskOpen requests awaiting an owner. allhighnormal Search tickets Selected priority: all Choose a priority or search a subject to narrow the queue. Reset access high CloseUpdate address normal CloseReview export high Close 3 open 2 high priority 3 shown','Intake deskOpen requests awaiting an owner. allhighnormal Search tickets Selected priority: high Choose a priority or search a subject to narrow the queue. Reset access high CloseReview export high Close 3 open 2 high priority 2 shown']}],reasoning:'The toolbar callback changes filter in App, so visible contains only high-priority tickets. QueueSummary receives tickets rather than visible, so its overall count remains 3 open and 2 high priority.'},{choices:["The summary changes to 2 open because it counts visible rows.","The summary still reports 3 open and 2 high priority.","Only the two high-priority tickets remain in the list.","The parent ticket array is replaced by the filtered list."]}),
 q('q4','mcq',['svelte-props','svelte-state','svelte-events','svelte-composition'],'After choosing High and then Normal, what priority label does the toolbar report?','src/components/QueueToolbar.svelte',4,{correct:3},{checks:[{entry:'src/App.svelte',actions:[{click:'nav button:nth-child(2)'},{click:'nav button:nth-child(3)'}],texts:['Intake deskOpen requests awaiting an owner. allhighnormal Search tickets Selected priority: all Choose a priority or search a subject to narrow the queue. Reset access high CloseUpdate address normal CloseReview export high Close 3 open 2 high priority 3 shown','Intake deskOpen requests awaiting an owner. allhighnormal Search tickets Selected priority: high Choose a priority or search a subject to narrow the queue. Reset access high CloseReview export high Close 3 open 2 high priority 2 shown','Intake deskOpen requests awaiting an owner. allhighnormal Search tickets Selected priority: normal Choose a priority or search a subject to narrow the queue. Update address normal Close 3 open 2 high priority 1 shown']}],reasoning:'Each button calls the toolbar callback; App updates filter and passes it back as current. The toolbar renders that current prop in its status line, so the two clicks finish on Normal.'},{choices:["Selected priority: reset","Selected priority: all","Selected priority: high","Selected priority: normal"]}),
q('q5','short_answer',['svelte-state','svelte-derived','svelte-events','svelte-bindings','svelte-bindable'],'After choosing High and entering `export` in the toolbar’s bindable search field, what does the queue summary’s “shown” figure read?' ,'src/components/QueueToolbar.svelte',4,{accept:['1 shown','1'],'match':'text'},{checks:[{entry:'src/App.svelte',actions:[{click:'nav button:nth-child(2)'},{input:'[aria-label="Search tickets"]',value:'export'}],texts:['Intake deskOpen requests awaiting an owner. allhighnormal Search tickets Selected priority: all Choose a priority or search a subject to narrow the queue. Reset access high CloseUpdate address normal CloseReview export high Close 3 open 2 high priority 3 shown','Intake deskOpen requests awaiting an owner. allhighnormal Search tickets Selected priority: high Choose a priority or search a subject to narrow the queue. Reset access high CloseReview export high Close 3 open 2 high priority 2 shown','Intake deskOpen requests awaiting an owner. allhighnormal Search tickets Selected priority: high Choose a priority or search a subject to narrow the queue. Review export high Close 3 open 2 high priority 1 shown']}]}),
{key:'q6',type:'free_text',concepts:['svelte-state','svelte-derived','svelte-composition','svelte-bindable'],prompt:'Describe the intake desk’s data flow from the priority buttons to the visible rows and queue summary. Explain why filtering changes the list without changing the summary’s source collection.',file:'src/App.svelte',difficulty:5,answerKey:null,hints:[],task:'data-flow',graderContext:[{file:'src/App.svelte'},{file:'src/components/QueueToolbar.svelte'},{file:'src/components/TicketList.svelte'},{file:'src/components/QueueSummary.svelte'}],rubric:[{id:'callback',point:'Explains that QueueToolbar invokes onchange with an option and App stores it in filter.',weight:2},{id:'visible',point:'Explains that visible derives from tickets and the chosen priority, then TicketList receives visible.',weight:2},{id:'summary',point:'Explains that QueueSummary receives tickets directly and therefore counts the full queue.',weight:2}],verify:{evidence:{callback:'src/components/QueueToolbar.svelte:5-6 and src/App.svelte:21-23, 28 — each option button calls onchange(option), and App supplies chooseFilter as that callback.',visible:'src/App.svelte:10-14, 28-30 — filter changes visible while TicketList receives visible.',summary:'src/App.svelte:29-30 — TicketList gets visible and QueueSummary gets the full tickets array.'}}}
]};
