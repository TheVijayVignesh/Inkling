import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const packFile=new URL('../svelte/pack.json',import.meta.url);const pack=JSON.parse(readFileSync(packFile,'utf8'));
const repos=[
 {id:'svelte-s3-intake',tier:'small',concept:'svelte-composition',entry:'src/App.svelte',files:{
 'src/App.svelte':`<script>
  import QueueToolbar from "./components/QueueToolbar.svelte";
  import TicketList from "./components/TicketList.svelte";
  import QueueSummary from "./components/QueueSummary.svelte";
  let tickets = $state([{ id: 1, subject: "Reset access", priority: "high" }, { id: 2, subject: "Update address", priority: "normal" }]);
  let filter = $state("all");
  let visible = $derived(filter === "all" ? tickets : tickets.filter((ticket) => ticket.priority === filter));
  function removeTicket(id) { tickets = tickets.filter((ticket) => ticket.id !== id); }
  function chooseFilter(value) { filter = value; }
</script>
<main>
  <h1>Intake desk</h1>
  <QueueToolbar current={filter} onchange={chooseFilter} />
  <TicketList items={visible} onremove={removeTicket} />
  <QueueSummary items={tickets} />
</main>
<style>main { max-width: 48rem; margin: auto; } h1 { font-size: 1.5rem; }</style>`,
 'src/components/QueueToolbar.svelte':`<script>
  let { current, onchange } = $props();
  const options = ["all", "high", "normal"];
</script>
<nav aria-label="Priority filter">
  {#each options as option (option)}
    <button aria-pressed={current === option} onclick={() => onchange(option)}>{option}</button>
  {/each}
</nav>
<p>Choose a priority to narrow the queue.</p>
<style>nav { display: flex; gap: 0.5rem; } button[aria-pressed="true"] { font-weight: 700; }</style>`,
 'src/components/TicketList.svelte':`<script>
  import TicketRow from "./TicketRow.svelte";
  let { items = [], onremove } = $props();
</script>
{#if items.length === 0}
  <p>No tickets match this filter.</p>
{:else}
  <ul>
    {#each items as ticket (ticket.id)}
      <TicketRow ticket={ticket} onremove={onremove} />
    {/each}
  </ul>
{/if}
<style>ul { list-style: none; padding: 0; } li { border-bottom: 1px solid #ddd; }</style>`,
 'src/components/TicketRow.svelte':`<script>
  let { ticket, onremove } = $props();
</script>
<li>
  <strong>{ticket.subject}</strong>
  <span>{ticket.priority}</span>
  <button onclick={() => onremove(ticket.id)}>Close</button>
</li>
<style>li { display: flex; gap: 1rem; padding: 0.5rem; } button { margin-left: auto; }</style>`,
 'src/components/QueueSummary.svelte':`<script>
  let { items = [] } = $props();
  let highCount = $derived(items.filter((item) => item.priority === "high").length);
</script>
<footer>
  <span>{items.length} open</span>
  <span>{highCount} high priority</span>
</footer>
<style>footer { display: flex; justify-content: space-between; border-top: 1px solid; padding: 0.75rem; }</style>`
 },questions:[
  ['mcq','What causes the visible list to change when the priority filter changes?',0,['The derived value reads filter and tickets.','TicketRow owns the filter state.','CSS hides rows based on a database query.','The list is refreshed by a timer.']],
  ['multi_select','Which statements describe the flow through the intake desk?', [0,1],['App passes visible tickets to TicketList.','TicketList passes each ticket to TicketRow.','TicketRow replaces the parent tickets array directly.','QueueToolbar stores the shared ticket list.']],
  ['mcq','Which value does QueueToolbar send to its parent when an option is chosen?',1,['The entire ticket array.','The selected option string.','The current number of high-priority tickets.','A browser event object only.']],
  ['multi_select','Which changes can affect the footer summary?', [0,1],['Removing a ticket changes items.length.','Removing a high-priority ticket changes highCount.','Changing the filter deletes nonmatching tickets.','The toolbar updates summary state directly.']],
  ['short_answer','Which function in App.svelte receives the selected filter option?',{accept:['chooseFilter'],match:'exact'},null],
  ['fill_blank','Complete the derived filter expression: `tickets.filter((ticket) => ticket.priority === ___)`',{blanks:[['filter']]},null],
  ['click_line','Locate the statement that computes the subset shown by the list.',{file:'src/App.svelte',range:[7,7]},null],
  ['ordered_trace','Trace the selected priority from the toolbar click to the rows that are rendered.',{steps:[{file:'src/components/QueueToolbar.svelte'},{file:'src/App.svelte'},{file:'src/components/TicketList.svelte'},{file:'src/components/TicketRow.svelte'}]},null],
  ['free_text','Summarize how filtering and closing a ticket travel through this component tree.',null,null],
  ['free_text','Trace how a ticket priority affects the displayed list and the footer count.',null,null],
 ]},
 {id:'svelte-s3-workspace',tier:'small',concept:'svelte-context',entry:'src/App.svelte',files:{
 'src/App.svelte':`<script>
  import { setContext } from "svelte";
  import WorkspaceFrame from "./components/WorkspaceFrame.svelte";
  let mode = $state("day");
  setContext("workspace", { get mode() { return mode; }, toggle: () => mode = mode === "day" ? "night" : "day" });
</script>
<main>
  <h1>Workspace settings</h1>
  <WorkspaceFrame />
</main>
<style>main { padding: 1rem; }</style>`,
 'src/components/WorkspaceFrame.svelte':`<script>
  import ThemeBadge from "./ThemeBadge.svelte";
  import ThemePanel from "./ThemePanel.svelte";
</script>
<section>
  <header><h2>Appearance</h2><ThemeBadge /></header>
  <ThemePanel />
</section>
<style>section { border: 1px solid #999; padding: 1rem; } header { display: flex; justify-content: space-between; }</style>`,
 'src/components/ThemeBadge.svelte':`<script>
  import { getContext } from "svelte";
  const workspace = getContext("workspace");
</script>
<span class:night={workspace.mode === "night"}>{workspace.mode}</span>
<style>.night { color: #526; } span { text-transform: uppercase; }</style>`,
 'src/components/ThemePanel.svelte':`<script>
  import { getContext } from "svelte";
  import ThemeToggle from "./ThemeToggle.svelte";
  const workspace = getContext("workspace");
</script>
<div data-mode={workspace.mode}>
  <p>The current theme is {workspace.mode}.</p>
  <ThemeToggle />
</div>
<style>div { padding: 0.5rem; } [data-mode="night"] { background: #222; color: white; }</style>`,
 'src/components/ThemeToggle.svelte':`<script>
  import { getContext } from "svelte";
  const workspace = getContext("workspace");
</script>
<button onclick={workspace.toggle}>Switch theme</button>
<p>The action updates the ancestor-owned state.</p>
<style>button { padding: 0.5rem 0.75rem; } p { color: #555; }</style>`
 },questions:[
  ['mcq','Where is the current theme mode owned?',0,['In App.svelte as rune state.','In each ThemeBadge instance independently.','In a browser global.','In a CSS custom property only.']],
  ['multi_select','Which statements are true about context in this workspace?', [0,1],['App provides the workspace context.','Descendants retrieve the same context key.','ThemeToggle creates a separate provider for its siblings.','WorkspaceFrame copies mode into local state.']],
  ['mcq','What does ThemeToggle call when the button is pressed?',1,['setContext with a new key.','The toggle callback from workspace context.','A route invalidation API.','A store unsubscribe function.']],
  ['multi_select','Which component reads workspace context directly?', [0,1],['ThemeBadge.','ThemePanel.','WorkspaceFrame.','The stylesheet.']],
  ['short_answer','Which context key is used by both the provider and consumers?',{accept:['workspace'],match:'exact'},null],
  ['fill_blank','Complete the consumer lookup: `getContext("___")`',{blanks:[['workspace']]},null],
  ['click_line','Locate the provider that makes workspace state available to descendants.',{file:'src/App.svelte',range:[5,5]},null],
  ['ordered_trace','Trace a button click through the shared context value to the rendered theme label.',{steps:[{file:'src/components/ThemeToggle.svelte'},{file:'src/App.svelte'},{file:'src/components/ThemeBadge.svelte'}]},null],
  ['free_text','Summarize how the shared mode reaches the badge and panel without being passed through each intermediate component.',null,null],
  ['free_text','Trace what changes after the theme button is clicked and explain which component owns that state.',null,null],
 ]},
 {id:'svelte-s3-schedule',tier:'small',concept:'svelte-control',entry:'src/App.svelte',files:{
 'src/App.svelte':`<script>
  import DayFilter from "./components/DayFilter.svelte";
  import ShiftList from "./components/ShiftList.svelte";
  import ShiftTotals from "./components/ShiftTotals.svelte";
  let shifts = $state([{id:1,day:"Mon",person:"Ari",hours:4},{id:2,day:"Tue",person:"Mina",hours:6}]);
  let day = $state("all");
  let shown = $derived(day === "all" ? shifts : shifts.filter((shift) => shift.day === day));
  function chooseDay(value) { day = value; }
</script>
<main>
  <h1>Weekly schedule</h1>
  <DayFilter current={day} onchange={chooseDay} />
  <ShiftList shifts={shown} />
  <ShiftTotals shifts={shifts} />
</main>`,
 'src/components/DayFilter.svelte':`<script>
  let { current, onchange } = $props();
  const days = ["all", "Mon", "Tue"];
</script>
<nav>
  {#each days as option (option)}
    <button class:selected={current === option} onclick={() => onchange(option)}>{option}</button>
  {/each}
</nav>
<style>nav { display: flex; gap: 0.5rem; } .selected { font-weight: bold; }</style>`,
 'src/components/ShiftList.svelte':`<script>
  import ShiftRow from "./ShiftRow.svelte";
  let { shifts = [] } = $props();
</script>
{#if shifts.length}
  <ul>{#each shifts as shift (shift.id)}<ShiftRow shift={shift} />{/each}</ul>
{:else}
  <p>No shifts for this day.</p>
{/if}
<style>ul { list-style: none; padding: 0; }</style>`,
 'src/components/ShiftRow.svelte':`<script>
  let { shift } = $props();
</script>
<li><time>{shift.day}</time><span>{shift.person}</span><strong>{shift.hours} h</strong></li>
<style>li { display: grid; grid-template-columns: 5rem 1fr auto; gap: 1rem; padding: 0.5rem; }</style>`,
 'src/components/ShiftTotals.svelte':`<script>
  let { shifts = [] } = $props();
  let hours = $derived(shifts.reduce((sum, shift) => sum + shift.hours, 0));
</script>
<footer>{shifts.length} shifts · {hours} hours total</footer>
<style>footer { border-top: 1px solid; padding: 0.75rem; font-weight: 600; }</style>`
 },questions:[
  ['mcq','Which list is passed to ShiftList after a day is selected?',0,['The derived shown array.','The complete shifts array regardless of day.','The list of day labels.','A copied value held inside DayFilter.']],
  ['multi_select','Which statements match the schedule flow?', [0,1],['DayFilter calls onchange with the chosen day.','App updates day and recomputes shown.','ShiftTotals receives only the filtered shifts.','ShiftRow owns the complete schedule.']],
  ['mcq','How are individual schedule rows tracked in the each block?',1,['By the current day string only.','By shift.id.','By the ShiftRow component filename.','They are not tracked.']],
  ['multi_select','Which values contribute to the footer?', [0,1],['The number of shifts passed to ShiftTotals.','The sum of each shift.hours.','The selected filter label.','The number of rendered buttons.']],
  ['short_answer','Which function in App.svelte handles a selected day?',{accept:['chooseDay'],match:'exact'},null],
  ['fill_blank','Complete the sum expression: `sum + shift.___`',{blanks:[['hours']]},null],
  ['click_line','Locate the expression that narrows the schedule to the selected day.',{file:'src/App.svelte',range:[7,7]},null],
  ['ordered_trace','Trace the chosen day from the filter into the displayed shift row.',{steps:[{file:'src/components/DayFilter.svelte'},{file:'src/App.svelte'},{file:'src/components/ShiftList.svelte'},{file:'src/components/ShiftRow.svelte'}]},null],
  ['free_text','Summarize how the filter changes the visible list while the footer still reflects the full schedule.',null,null],
  ['free_text','Trace a selected day value to the row markup and explain how the each block preserves row identity.',null,null],
 ]},
];

function rubric(id,points){return points.map((point,i)=>({id:`${id}-r${i+1}`,point,weight:2}));}
for(const repo of repos){
 const dir=new URL(`../svelte/repos/${repo.id}/`,import.meta.url);for(const [file,src]of Object.entries(repo.files)){const target=new URL(`files/${file}`,dir);mkdirSync(dirname(fileURLToPath(target)),{recursive:true});writeFileSync(target,src+'\n');}
 writeFileSync(new URL('repo.json',dir),JSON.stringify({id:repo.id,language:'svelte',sizeTier:repo.tier,symbols:[]},null,2)+'\n');if(!pack.repoIds.includes(repo.id))pack.repoIds.push(repo.id);
 const qid=repo.id.slice('svelte-s3-'.length);const entry=repo.entry;const allPaths=Object.keys(repo.files);
 const make=(i,type,prompt,key,extra={})=>({id:`svelte-s3-${qid}-q${String(i+1).padStart(2,'0')}`,conceptIds:[repo.concept],stage:3,type,prompt,answerKey:key,codeRef:{repoId:repo.id,file:entry},hints:['Follow the component data from the entry point.','Use the imports and props to check the path.'],difficulty:Math.min(5,2+Math.floor(i/2)),...extra});
 const qs=[];
 for(let i=0;i<repo.questions.length;i++){
  const [type,prompt,key,choices]=repo.questions[i];
  if(type==='mcq'||type==='multi_select')qs.push(make(i,type,prompt, type==='mcq'?{correct:key}:{correct:key},{choices}));
  else if(type==='short_answer'||type==='fill_blank')qs.push(make(i,type,prompt,key));
  else if(type==='click_line')qs.push(make(i,type,prompt,key));
  else if(type==='ordered_trace')qs.push(make(i,type,prompt,key));
  else {
   const isFirst=repo.questions.slice(0,i).filter((q)=>q[0]==='free_text').length===0;
   const task=isFirst?'codebase-summary':'data-flow';
   const points=isFirst?['Identifies the entry component and the responsibilities delegated to child components.','Explains the state/data owner and the prop path to the rendered output.','Describes the key Svelte feature that coordinates the multi-file behavior.']:['Names the files on the relevant value path in their correct order.','Explains how the value changes or is selected between the entry and rendering component.','Connects the final rendered result to the source value or callback.'];
   qs.push(make(i,'free_text',prompt,null,{task,rubric:rubric(`${qid}-q${String(i+1).padStart(2,'0')}`,points),graderContext:allPaths.map((file)=>({file}))}));
  }
 }
 pack.questions=pack.questions.filter((q)=>!(q.stage===3&&q.codeRef?.repoId===repo.id));pack.questions.push(...qs);
}

const manifestRows=repos.map((r)=>`| ${r.id} | ${Object.keys(r.files).length} | ${r.questions.length} | 2–5 | ${r.concept} |`).join('\n');
writeFileSync(packFile,JSON.stringify(pack,null,2)+'\n');
writeFileSync(new URL('../svelte/STAGE3.md',import.meta.url),`# Svelte Stage 3 repositories\n\n| Repo | Files | Questions | Difficulty | Stage-gated concept |\n|---|---:|---:|---:|---|\n${manifestRows}\n\nAll trace questions use file-level steps because the app does not index Svelte component symbols (G4). The workspaces are original component trees; no external source code is copied.\n`);
const conceptRows=pack.concepts.map((c)=>{const evidence=(stage)=>pack.questions.filter((q)=>q.stage===stage&&q.conceptIds.includes(c.id));const s1=evidence(1),s2=evidence(2),s3=evidence(3);const review=s1.filter((q)=>!['click_line','click_function','ordered_trace','free_text'].includes(q.type)).length;return `| ${c.title} | ${c.prerequisites.join(', ')||'—'} | ${s1.length} | ${[...new Set(s1.map((q)=>q.type))].join(', ')} | ${review} | ${s2.length} / ${new Set(s2.map((q)=>q.type)).size} | ${s3.length} / ${new Set(s3.map((q)=>q.type)).size} |`;});
const stageCounts=[1,2,3,4].map((stage)=>`${stage}: ${pack.questions.filter((q)=>q.stage===stage).length}`).join(', ');
const tiers={file:0,small:0,medium:0};for(const id of pack.repoIds){const repo=JSON.parse(readFileSync(new URL(`../svelte/repos/${id}/repo.json`,import.meta.url),'utf8'));tiers[repo.sizeTier]++;}
writeFileSync(new URL('../svelte/MANIFEST.md',import.meta.url),`# Svelte 5 curriculum manifest\n\n## Status\n\nThe pack has ${pack.concepts.length} concepts, ${pack.lessons.length} lessons, and ${pack.questions.length} questions (${stageCounts}). Repo tiers: file ${tiers.file}, small ${tiers.small}, medium ${tiers.medium}. The three real-issue Stage 4 bosses are not authored; this track is incomplete.\n\n## Concept order and stage evidence\n\n| Concept | Prerequisites | Stage 1 questions | Stage 1 types | Review-ready | Stage 2 questions / types | Stage 3 questions / types |\n|---|---|---:|---|---:|---:|---:|\n${conceptRows.join('\n')}\n\nThe sequence moves from component boundaries and props to rune state and derived values, then effects and DOM behavior, composition, and the SvelteKit request lifecycle. Every concept introduced at Stage 1 has six questions and at least three editor-free deterministic review questions. Stage 2 concepts receive six questions and Stage 3 concepts receive at least ten questions with multiple deterministic types.\n\nStage 2 repo purposes and Stage 3 cross-file projects are described in STAGE3.md; the medium 16-file studio capstone is described in CAPSTONE.md.\n`);
