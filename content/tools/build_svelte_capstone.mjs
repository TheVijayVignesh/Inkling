import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const packFile=new URL('../svelte/pack.json',import.meta.url);const pack=JSON.parse(readFileSync(packFile,'utf8'));
const repo={id:'svelte-s3-studio',language:'svelte',sizeTier:'medium',entry:'src/App.svelte',concept:'svelte-composition',files:{
'src/App.svelte':`<script>
  import AppShell from "./components/AppShell.svelte";
  import Toast from "./components/Toast.svelte";
  let projects = $state([
    { id: "p1", name: "Atlas", owner: "Mina", tasks: [{ id: "t1", title: "Review copy", state: "open" }, { id: "t2", title: "Ship notes", state: "done" }] },
    { id: "p2", name: "Cedar", owner: "Ari", tasks: [{ id: "t3", title: "Check links", state: "open" }] }
  ]);
  let query = $state("");
  let activeId = $state("p1");
  let notice = $state("");
  let visible = $derived(projects.filter((project) => project.name.toLowerCase().includes(query.toLowerCase())));
  let active = $derived(projects.find((project) => project.id === activeId));
  function selectProject(id) { activeId = id; notice = "Project selected"; }
  function announce(message) { notice = message; }
</script>
<AppShell bind:query projects={visible} {active} onselect={selectProject} onannounce={announce} />
<Toast message={notice} />
<style> :global(body) { font-family: system-ui; margin: 0; } </style>`,
'src/components/AppShell.svelte':`<script>
  import SearchBox from "./SearchBox.svelte";
  import Sidebar from "./Sidebar.svelte";
  import ProjectPanel from "./ProjectPanel.svelte";
  let { query = $bindable(""), projects = [], active, onselect, onannounce } = $props();
</script>
<div class="shell">
  <header><h1>Project studio</h1><SearchBox bind:value={query} /></header>
  <div class="columns">
    <Sidebar {projects} selectedId={active?.id} onselect={onselect} />
    <ProjectPanel project={active} onannounce={onannounce} />
  </div>
</div>
<style>.shell { padding: 1rem; } header,.columns { display: flex; gap: 1rem; } header { justify-content: space-between; } h1 { font-size: 1.4rem; }</style>`,
'src/components/SearchBox.svelte':`<script>
  let { value = $bindable("") } = $props();
</script>
<label>Find project <input bind:value placeholder="Name" /></label>
<style>label { display: flex; gap: 0.5rem; align-items: center; } input { padding: 0.4rem; }</style>`,
'src/components/Sidebar.svelte':`<script>
  import ProjectGroup from "./ProjectGroup.svelte";
  let { projects = [], selectedId, onselect } = $props();
</script>
<aside aria-label="Projects">
  <h2>Projects</h2>
  <ProjectGroup {projects} {selectedId} {onselect} />
</aside>
<style>aside { width: 16rem; border-right: 1px solid #ddd; padding-right: 1rem; } h2 { font-size: 1rem; }</style>`,
'src/components/ProjectGroup.svelte':`<script>
  import ProjectLink from "./ProjectLink.svelte";
  let { projects = [], selectedId, onselect } = $props();
</script>
<ul>
  {#each projects as project (project.id)}
    <ProjectLink {project} selected={selectedId === project.id} onselect={onselect} />
  {/each}
</ul>
<style>ul { list-style: none; padding: 0; } li { margin-block: 0.4rem; }</style>`,
'src/components/ProjectLink.svelte':`<script>
  let { project, selected = false, onselect } = $props();
</script>
<li>
  <button class:selected onclick={() => onselect(project.id)}>
    <strong>{project.name}</strong><small>{project.owner}</small>
  </button>
</li>
<style>button { display: flex; width: 100%; justify-content: space-between; } .selected { outline: 2px solid #579; }</style>`,
'src/components/ProjectPanel.svelte':`<script>
  import ProjectHeader from "./ProjectHeader.svelte";
  import ProjectOverview from "./ProjectOverview.svelte";
  import TaskBoard from "./TaskBoard.svelte";
  import ActivityFeed from "./ActivityFeed.svelte";
  import EmptyState from "./EmptyState.svelte";
  import ProjectFooter from "./ProjectFooter.svelte";
  let { project, onannounce } = $props();
</script>
<main>
  {#if project}
    <ProjectHeader {project} />
    <ProjectOverview {project} />
    <TaskBoard tasks={project.tasks} onannounce={onannounce} />
    <ActivityFeed {project} />
    <ProjectFooter {project} />
  {:else}
    <EmptyState />
  {/if}
</main>
<style>main { flex: 1; min-width: 0; } </style>`,
'src/components/ProjectHeader.svelte':`<script>let { project } = $props();</script>
<header><h2>{project.name}</h2><span>Owner: {project.owner}</span></header>
<style>header { display: flex; justify-content: space-between; align-items: baseline; } h2 { margin-block: 0.5rem; }</style>`,
'src/components/ProjectOverview.svelte':`<script>
  let { project } = $props();
  let openCount = $derived(project.tasks.filter((task) => task.state === "open").length);
</script>
<section aria-label="Overview">
  <p>{project.tasks.length} tasks</p>
  <p>{openCount} still open</p>
</section>
<style>section { display: flex; gap: 1rem; color: #444; } p { margin-block: 0.5rem; }</style>`,
'src/components/TaskBoard.svelte':`<script>
  import TaskColumn from "./TaskColumn.svelte";
  let { tasks = [], onannounce } = $props();
  let openTasks = $derived(tasks.filter((task) => task.state === "open"));
  let doneTasks = $derived(tasks.filter((task) => task.state === "done"));
</script>
<section aria-label="Task board">
  <TaskColumn title="Open" tasks={openTasks} onannounce={onannounce} />
  <TaskColumn title="Done" tasks={doneTasks} onannounce={onannounce} />
</section>
<style>section { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }</style>`,
'src/components/TaskColumn.svelte':`<script>
  import TaskCard from "./TaskCard.svelte";
  let { title, tasks = [], onannounce } = $props();
</script>
<section>
  <h3>{title} <small>{tasks.length}</small></h3>
  {#each tasks as task (task.id)}
    <TaskCard {task} {onannounce} />
  {/each}
</section>
<style>section { background: #f6f6f6; padding: 0.75rem; } h3 { margin-top: 0; } small { color: #555; }</style>`,
'src/components/TaskCard.svelte':`<script>
  let { task, onannounce } = $props();
  function openTask() { onannounce?.(task.title); }
</script>
<article>
  <span>{task.title}</span>
  <button onclick={openTask}>Details</button>
</article>
<style>article { background: white; border: 1px solid #ddd; padding: 0.5rem; margin-block: 0.5rem; } button { float: right; }</style>`,
'src/components/ActivityFeed.svelte':`<script>
  let { project } = $props();
  let events = $derived(project.tasks.map((task) => task.title + ": " + task.state));
</script>
<section aria-label="Recent activity">
  <h3>Recent activity</h3>
  {#each events as event (event)}<p>{event}</p>{/each}
</section>
<style>section { border-top: 1px solid #ddd; margin-top: 1rem; } p { font-size: 0.9rem; }</style>`,
'src/components/Toast.svelte':`<script>let { message = "" } = $props();</script>
{#if message}<p role="status">{message}</p>{/if}
<style>[role="status"] { position: fixed; inset-inline-end: 1rem; inset-block-end: 1rem; }</style>`,
'src/components/EmptyState.svelte':`<h2>No project selected</h2>
<p>Choose a project from the sidebar to see its work.</p>
<style>h2 { font-size: 1.1rem; } p { color: #555; }</style>`,
'src/components/ProjectFooter.svelte':`<script>let { project } = $props();</script>
<footer>Project key: {project.id}</footer>
<style>footer { color: #666; border-top: 1px solid #ddd; padding-block: 0.75rem; }</style>`
}};

pack.questions=pack.questions.filter((q)=>!(q.stage===3&&q.codeRef?.repoId===repo.id));
const rid=repo.id.slice('svelte-s3-'.length);const entry=repo.entry;
function add(i,type,prompt,key,extra={}){pack.questions.push({id:`svelte-s3-${rid}-q${String(i+1).padStart(2,'0')}`,conceptIds:[repo.concept],stage:3,type,prompt,answerKey:key,codeRef:{repoId:repo.id,file:entry},hints:['Follow the selected project and task values across components.','Check each prop boundary and derived expression.'],difficulty:Math.min(5,3+Math.floor(i/3)),...extra});}
const points=(id,arr)=>arr.map((point,i)=>({id:`${id}-r${i+1}`,point,weight:2}));
const questions=[
 ['mcq','Which value controls the projects shown in the sidebar?',0,['The visible derived list based on query.','The active project only.','The toast message.','The task count from the overview.']],
 ['multi_select','Which statements accurately describe this data flow?',[0,1],['SearchBox binding updates query in App.svelte.','App passes the filtered project list through AppShell to Sidebar.','Sidebar writes directly into the projects state.','TaskBoard receives every project in the application.']],
 ['mcq','What keeps the details panel tied to the chosen sidebar entry?',1,['The query text itself.','activeId and the derived active project.','A CSS selected class.','The toast message.']],
 ['multi_select','Which statements about task rendering are true?',[0,1],['TaskBoard separates open and done tasks with derived values.','TaskColumn keys each card by task.id.','ActivityFeed is the owner of task state.','TaskCard changes the parent task state when opened.']],
 ['short_answer','Which identifier stores the selected project id?',{accept:['activeId'],match:'exact'}],
 ['short_answer','Which state value is edited by SearchBox through the binding?',{accept:['query'],match:'exact'}],
 ['click_line','Locate the derived expression that filters projects by the search text.',{file:'src/App.svelte',range:[10,10]}],
 ['click_line','Locate the expression that divides tasks into open and done groups.',{file:'src/components/TaskBoard.svelte',range:[4,5]}],
 ['ordered_trace','Trace a search string from the input to the project links that remain visible.',{steps:[{file:'src/components/SearchBox.svelte'},{file:'src/components/AppShell.svelte'},{file:'src/App.svelte'},{file:'src/components/Sidebar.svelte'},{file:'src/components/ProjectGroup.svelte'},{file:'src/components/ProjectLink.svelte'}]}],
 ['ordered_trace','Trace a selected task card action to the message shown by the toast.',{steps:[{file:'src/components/TaskCard.svelte'},{file:'src/components/TaskColumn.svelte'},{file:'src/components/TaskBoard.svelte'},{file:'src/components/ProjectPanel.svelte'},{file:'src/components/AppShell.svelte'},{file:'src/App.svelte'},{file:'src/components/Toast.svelte'}]}],
 ['free_text','Summarize how search, selection, and the project detail panel are divided among the components.',null,{task:'codebase-summary',rubric:points('studio-summary',['Identifies App.svelte as owner of projects, query, activeId, and notice state.','Explains how SearchBox binding updates query and how visible is passed to Sidebar.','Explains how activeId selects the project passed through AppShell into ProjectPanel.']),graderContext:Object.keys(repo.files).map((file)=>({file}))}],
 ['free_text','Trace the selected task action through the component tree and explain why the toast changes without TaskCard owning the notice state.',null,{task:'data-flow',rubric:points('studio-flow',['Names the task callback path from TaskCard through its parent components to App.','Explains that App.announce updates the notice rune owned by App.svelte.','Connects the updated message prop to the conditional status paragraph in Toast.svelte.']),graderContext:Object.keys(repo.files).map((file)=>({file}))}],
];
for(let i=0;i<questions.length;i++){const [type,prompt,key,extra]=questions[i];if(type==='mcq'||type==='multi_select'){add(i,type,prompt,{correct:key},{choices:extra});}else add(i,type,prompt,key,extra??{});}
const dir=new URL(`../svelte/repos/${repo.id}/`,import.meta.url);for(const [path,source] of Object.entries(repo.files)){const target=new URL(`files/${path}`,dir);mkdirSync(dirname(fileURLToPath(target)),{recursive:true});writeFileSync(target,source+'\n');}
writeFileSync(new URL('repo.json',dir),JSON.stringify({id:repo.id,language:repo.language,sizeTier:repo.sizeTier,symbols:[]},null,2)+'\n');if(!pack.repoIds.includes(repo.id))pack.repoIds.push(repo.id);
writeFileSync(packFile,JSON.stringify(pack,null,2)+'\n');
writeFileSync(new URL('../svelte/CAPSTONE.md',import.meta.url),`# Svelte Studio capstone\n\nThe medium repository has ${Object.keys(repo.files).length} interconnected Svelte components. Its data flow starts with query and project state in the entry component, passes search and selection through the shell/sidebar, and composes project task views from board, column, card, activity, and summary components. Twelve Stage 3 questions cover the concept gate, including two file-level traces and two rubric-graded explanations.\n`);
const rows=pack.concepts.map((c)=>{const at=(stage)=>pack.questions.filter((q)=>q.stage===stage&&q.conceptIds.includes(c.id));const a=at(1),b=at(2),d=at(3);const r=a.filter((q)=>!['click_line','click_function','ordered_trace','free_text'].includes(q.type)).length;return `| ${c.title} | ${c.prerequisites.join(', ')||'—'} | ${a.length} | ${[...new Set(a.map((q)=>q.type))].join(', ')} | ${r} | ${b.length} / ${new Set(b.map((q)=>q.type)).size} | ${d.length} / ${new Set(d.map((q)=>q.type)).size} |`;});
const stages=[1,2,3,4].map((s)=>`${s}: ${pack.questions.filter((q)=>q.stage===s).length}`).join(', ');const tiers={file:0,small:0,medium:0};for(const id of pack.repoIds){const r=JSON.parse(readFileSync(new URL(`../svelte/repos/${id}/repo.json`,import.meta.url),'utf8'));tiers[r.sizeTier]++;}
writeFileSync(new URL('../svelte/MANIFEST.md',import.meta.url),`# Svelte 5 curriculum manifest\n\n## Status\n\nThe pack has ${pack.concepts.length} concepts, ${pack.lessons.length} lessons, and ${pack.questions.length} questions (${stages}). Repo tiers: file ${tiers.file}, small ${tiers.small}, medium ${tiers.medium}. The three real-issue Stage 4 bosses are not authored; this track is incomplete.\n\n## Concept order and stage evidence\n\n| Concept | Prerequisites | Stage 1 questions | Stage 1 types | Review-ready | Stage 2 questions / types | Stage 3 questions / types |\n|---|---|---:|---|---:|---:|---:|\n${rows.join('\n')}\n\nThe sequence moves from component boundaries and props to rune state and derived values, then effects and DOM behavior, composition, and the SvelteKit request lifecycle. Every concept introduced at Stage 1 has six questions and at least three editor-free deterministic review questions. Stage 2 concepts receive six questions and Stage 3 concepts receive at least ten questions with multiple deterministic types.\n\nStage 2 repo purposes and Stage 3 cross-file projects are described in STAGE3.md; the medium studio capstone is described in CAPSTONE.md.\n`);
