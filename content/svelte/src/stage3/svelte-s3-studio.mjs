
const q = (key,type,concepts,prompt,file,difficulty,answerKey,verify,extra={}) => ({key,type,concepts,prompt,file,difficulty,answerKey,verify,hints:[],...extra});
export default { id:'svelte-s3-studio', stage:3, sizeTier:'medium',
  briefing: {
    "about": "A project studio: a sidebar of projects, a search box, and a panel for the project you pick. `App.svelte` owns all the state (the projects with their tasks, the search text, the active project's id and a status notice) and derives the projects that match the search and the active project. Everything else is presentation, nested several levels deep. `AppShell` lays out `SearchBox`, `Sidebar` and `ProjectPanel`. The sidebar goes through `ProjectGroup` to one `ProjectLink` per project. The panel shows a header, an overview, a task board, an activity feed and a footer, or an empty state. `Toast` shows the notice.",
    "files": [
      {
        "path": "src/App.svelte",
        "role": "Owns projects, search, active id and notice; derives the visible and active projects."
      },
      {
        "path": "src/components/ActivityFeed.svelte",
        "role": "Lists each task of a project as `title: state`."
      },
      {
        "path": "src/components/AppShell.svelte",
        "role": "Layout: a header with search, then sidebar and panel. Passes props and callbacks on."
      },
      {
        "path": "src/components/EmptyState.svelte",
        "role": "The message shown when no project is active."
      },
      {
        "path": "src/components/ProjectFooter.svelte",
        "role": "Shows the project's key."
      },
      {
        "path": "src/components/ProjectGroup.svelte",
        "role": "A `ProjectLink` for each project, marking the selected one."
      },
      {
        "path": "src/components/ProjectHeader.svelte",
        "role": "The project's name and owner."
      },
      {
        "path": "src/components/ProjectLink.svelte",
        "role": "One project button that calls `onselect` when clicked."
      },
      {
        "path": "src/components/ProjectOverview.svelte",
        "role": "Counts the project's tasks and how many are still open."
      },
      {
        "path": "src/components/ProjectPanel.svelte",
        "role": "Shows the active project's parts, or the empty state."
      },
      {
        "path": "src/components/SearchBox.svelte",
        "role": "The search input, bound to a bindable `value` prop."
      },
      {
        "path": "src/components/Sidebar.svelte",
        "role": "The projects sidebar around `ProjectGroup`."
      },
      {
        "path": "src/components/TaskBoard.svelte",
        "role": "Splits tasks into Open and Done columns."
      },
      {
        "path": "src/components/TaskCard.svelte",
        "role": "One task with a Details button that announces it."
      },
      {
        "path": "src/components/TaskColumn.svelte",
        "role": "A titled column with a count and a card per task."
      },
      {
        "path": "src/components/Toast.svelte",
        "role": "Shows the status message when there is one."
      }
    ],
    "lessons": [
      "svelte-components",
      "svelte-props",
      "svelte-bindable",
      "svelte-events",
      "svelte-composition",
      "svelte-state",
      "svelte-derived",
      "svelte-control",
      "svelte-bindings",
      "svelte-attributes"
    ],
    "lookFor": [
      "`App.svelte` is the root. Read its state and derived values, then the `AppShell` tag: which of them goes into which prop?",
      "Follow `onselect` from `App` down to the button in `ProjectLink`, and `onannounce` down to the button in `TaskCard`. At each file, note whether it uses the callback or only passes it on, and what the call sends.",
      "The search text travels from `App` through `AppShell` to `SearchBox` with `bind:`. Find each component that declares it bindable and the one that writes it.",
      "In `ProjectOverview` and `ActivityFeed`, find what each derived value reads, and which component in `ProjectPanel` hands it over.",
      "For a trace, list the file whose handler runs, the state owner, then the files that render the outcome; components that only pass props along are not steps. For prose, name each hop."
    ]
  }, questions:[
 q('q1','ordered_trace',["svelte-events","svelte-state","svelte-composition"],"A learner clicks Cedar in the sidebar. Start at the code the click runs and end with the status message. Add the file whose handler runs, the file that owns the state, then each file that renders the outcome (what the panel shows, and the notice). Components that only pass props or callbacks along, or only change which link is highlighted, do not count.","src/components/Sidebar.svelte",4,{"steps":[{"file":"src/components/ProjectLink.svelte"},{"file":"src/App.svelte"},{"file":"src/components/ProjectPanel.svelte"},{"file":"src/components/EmptyState.svelte"},{"file":"src/components/Toast.svelte"}]},{"trace":{"entry":"src/App.svelte","actions":[{"click":"[aria-label=\"Open Cedar\"]"}],"probes":[{"file":"src/components/ProjectLink.svelte","from":"onclick={() => onselect(project.name)}","to":"onclick={() => { console.log(\"@@trace src/components/ProjectLink.svelte\"); onselect(project.name); }}"},{"file":"src/App.svelte","from":"function selectProject(id) {","to":"function selectProject(id) { console.log(\"@@trace src/App.svelte\");"},{"file":"src/components/ProjectPanel.svelte","from":"let { project, onannounce } = $props();","to":"let { project, onannounce } = $props(); $effect.pre(() => { project; console.log(\"@@trace src/components/ProjectPanel.svelte\"); });"},{"file":"src/components/EmptyState.svelte","from":"<h2>No project selected</h2>","to":"<script>console.log(\"@@trace src/components/EmptyState.svelte\");</script>\n<h2>No project selected</h2>"},{"file":"src/components/Toast.svelte","from":"let { message = \"\" } = $props();","to":"let { message = \"\" } = $props(); $effect.pre(() => { message; console.log(\"@@trace src/components/Toast.svelte\"); });"}]}}),
 q('q2','click_line',['svelte-events','svelte-props','svelte-composition'],'A learner clicks Cedar in the sidebar, but the panel switches to the empty state. In the project link component, click the line that sends the selection value upward.','src/components/Sidebar.svelte',4,{file:'src/components/ProjectLink.svelte',range:[5,5]},{fix:{line:5,text:'  <button aria-label="Open {project.name}" class:selected onclick={() => onselect(project.id)}>'},check:{entry:'src/App.svelte',actions:[{click:'[aria-label="Open Cedar"]'}],texts:['Project studioFind project Projects AtlasMinaCedarAri AtlasOwner: Mina 2 tasks 1 still open Open 1 Review copy Details Done 1 Ship notes Details Recent activity Review copy: openShip notes: done Project key: p1','Project studioFind project Projects AtlasMinaCedarAri CedarOwner: Ari 1 tasks 1 still open Open 1 Check links Details Done 0 Recent activity Check links: open Project key: p2 Project selected']}}),
 q('q3','multi_select',['svelte-props','svelte-derived','svelte-control','svelte-bindings','svelte-composition','svelte-bindable'],'A learner searches for `cedar`. Which statements describe the sidebar and active panel before selecting a different project?','src/components/AppShell.svelte',4,{correct:[2,3]},{checks:[{entry:'src/App.svelte',actions:[{input:'input',value:'cedar'}],texts:['Project studioFind project Projects AtlasMinaCedarAri AtlasOwner: Mina 2 tasks 1 still open Open 1 Review copy Details Done 1 Ship notes Details Recent activity Review copy: openShip notes: done Project key: p1','Project studioFind project Projects CedarAri AtlasOwner: Mina 2 tasks 1 still open Open 1 Review copy Details Done 1 Ship notes Details Recent activity Review copy: openShip notes: done Project key: p1']}],reasoning:'The query derives the sidebar projects passed to AppShell, but active is found from the full projects array using activeId. Searching hides Atlas from the sidebar without clearing the active Atlas panel.'},{choices:["The active panel automatically switches to Cedar.","Search deletes Atlas from the projects state.","Cedar remains in the filtered sidebar.","The Atlas panel remains active even though Atlas is hidden from the sidebar."]}),
 q('q4','mcq',['svelte-derived','svelte-control','svelte-props','svelte-composition'],'Before any interaction, what does the Atlas overview report, and which set of components supplies that result?','src/components/ProjectPanel.svelte',4,{correct:1},{checks:[{entry:'src/App.svelte',texts:['Project studioFind project Projects AtlasMinaCedarAri AtlasOwner: Mina 2 tasks 1 still open Open 1 Review copy Details Done 1 Ship notes Details Recent activity Review copy: openShip notes: done Project key: p1']}],reasoning:'App derives active from projects and activeId, then passes that project to ProjectPanel. ProjectOverview derives openCount from its tasks while the full task count is rendered from project.tasks.length.'},{choices:["Atlas: one task, two open; App and ActivityFeed.","Atlas: two tasks, one open; App, ProjectPanel, and ProjectOverview.","No overview is shown until a project is clicked.","Cedar: one task, one open; Sidebar and Toast."]}),
 q('q5','short_answer',['svelte-state','svelte-events','svelte-composition'],'After clicking Details on Atlas’s “Review copy” card, what message is rendered in the status toast?','src/components/TaskColumn.svelte',4,{accept:['Review copy'],'match':'text'},{checks:[{entry:'src/App.svelte',actions:[{click:'button:not([aria-label])'}],texts:['Project studioFind project Projects AtlasMinaCedarAri AtlasOwner: Mina 2 tasks 1 still open Open 1 Review copy Details Done 1 Ship notes Details Recent activity Review copy: openShip notes: done Project key: p1','Project studioFind project Projects AtlasMinaCedarAri AtlasOwner: Mina 2 tasks 1 still open Open 1 Review copy Details Done 1 Ship notes Details Recent activity Review copy: openShip notes: done Project key: p1 Review copy']}]}),
{key:'q6',type:'free_text',concepts:['svelte-state','svelte-derived','svelte-composition','svelte-bindable'],prompt:'Explain the studio data flow across search, selection, and the active panel. Include why selecting Cedar currently reaches the empty state, and describe how a valid active project would pass its tasks to the overview and activity feed.',file:'src/App.svelte',difficulty:5,answerKey:null,hints:[],task:'data-flow',graderContext:[{file:'src/App.svelte'},{file:'src/components/AppShell.svelte'},{file:'src/components/SearchBox.svelte'},{file:'src/components/Sidebar.svelte'},{file:'src/components/ProjectLink.svelte'},{file:'src/components/ProjectPanel.svelte'},{file:'src/components/ProjectOverview.svelte'},{file:'src/components/ActivityFeed.svelte'}],rubric:[{id:'search',point:'Explains that AppShell binds query through SearchBox and App derives visible projects from query.',weight:2},{id:'active',point:'Explains that ProjectLink passes project.name, App stores that string in activeId, and active searches by project.id, so Cedar produces undefined and ProjectPanel renders EmptyState.',weight:2},{id:'panel',point:'Explains that when active is defined ProjectPanel passes the project to ProjectOverview and ActivityFeed, and their task-based output; distinguish this valid-project path from the current Cedar selection outcome.',weight:2}],verify:{evidence:{search:'src/App.svelte:11-12 and src/components/AppShell.svelte:5-9 — query is bound to SearchBox and filters the projects passed to Sidebar.',active:'src/App.svelte:12-14, src/components/ProjectLink.svelte:5, and src/components/ProjectPanel.svelte:11-18 — ProjectLink sends project.name, App stores it as activeId, the id lookup returns undefined, and the panel renders EmptyState.',panel:'src/components/ProjectPanel.svelte:10-14, src/components/ProjectOverview.svelte:2-4, src/components/ActivityFeed.svelte:2-4 — project tasks flow into derived counts and event labels.'}}}
]};
