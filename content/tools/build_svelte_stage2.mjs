import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const root = new URL('../svelte/', import.meta.url);
const packFile = new URL('../svelte/pack.json', import.meta.url);
const pack = JSON.parse(readFileSync(packFile, 'utf8'));
const details = {
  'svelte-s2-invoices':{fact:'The default currency is used when the parent omits the currency prop.',wrong:'The callback prop is called automatically while the row renders.',t:['The invoice value is received as a prop.','The currency prop defaults to USD when omitted.'],f:['onopen is a Svelte-created DOM event.','label is a rune that recomputes from every invoice change.'],fillPrompt:'Complete the optional callback call: `onopen___(invoice.id);`',fill:['?.'],line:[14,17],rubric:['Reads customer, reference, state, and amounts from the invoice prop.','Uses the USD default only when the currency prop is omitted.','Calls onopen with invoice.id in response to the button action.']},
  'svelte-s2-summary':{fact:'The subtotal is calculated by summing each line’s unit cents times its quantity.',wrong:'The total is a fixed number unrelated to the provided lines.',t:['The block derivation accumulates line amounts.','The fee is rounded from subtotal multiplied by feeRate.'],f:['The fee rate is multiplied by each label string.','The total is updated by an effect that assigns state.'],fillPrompt:'Complete the reactive fee calculation: `let fee = $derived(Math.round(subtotal * ___));`',fill:['feeRate'],line:[3,8],rubric:['Accumulates unitCents multiplied by quantity for each line.','Rounds subtotal multiplied by feeRate to produce fee.','Combines subtotal and fee for the displayed total.']},
  'svelte-s2-quantity':{fact:'The parent may bind to value because the component marks that prop with $bindable.',wrong:'The parent can only read value and cannot receive its updates.',t:['The input value is bound to the component value.','The element reference is used to focus the input.'],f:['The input reference is available as a server DOM node.','The max prop is changed by the input binding.'],fillPrompt:'Complete the binding that exposes the input element: `bind:___={field}`',fill:['this'],line:[13,15],rubric:['Marks value as bindable so a parent may synchronize it with this component.','Uses canDecrease and canIncrease to disable the boundary buttons.','Uses bind:this so focusField can focus the rendered input.']},
  'svelte-s2-queue':{fact:'Each ticket row is keyed by its stable ticket id.',wrong:'The queue renders tickets even when the busy branch is active.',t:['The empty message appears when tickets has no items and busy is false.','The selected class reflects the selected ticket id.'],f:['Each row uses its array position as its key.','The assign callback runs when the component is created.'],fillPrompt:'Complete the keyed each block: `{#each tickets as ticket (ticket.___)}`',fill:['id'],line:[17,19],rubric:['Shows the loading message before checking whether the ticket list is empty.','Keys each ticket row with ticket.id and displays its subject and priority.','Assigning updates selected and calls onassign with the ticket id.']},
  'svelte-s2-theme':{fact:'The theme object comes from the nearest ancestor that provides workspace-theme context.',wrong:'The theme object is a browser global shared by unrelated app trees.',t:['The component reads context during initialization.','The data-theme attribute is set from theme.name.'],f:['The context key is inferred from the component filename.','The title is stored inside the context instead of a prop.'],fillPrompt:'Complete the context read: `const theme = getContext("___");`',fill:['workspace-theme'],line:[2,3],rubric:['Reads the theme from the workspace-theme context key.','Sets the panel data-theme attribute from theme.name and renders theme.label.','Uses the title prop with Workspace as its default and renders child content.']},
  'svelte-s2-notice':{fact:'Dismiss removes the matching notice by publishing a filtered array through update.',wrong:'Dismiss changes a local array without notifying store subscribers.',t:['The component reads the current store value through $notices.','The list key is the notice id.'],f:['Calling update mutates the component heading prop.','The empty message is shown whenever there are more than zero notices.'],fillPrompt:'Complete the store update call: `notices.___((items) => items.filter(...));`',fill:['update'],line:[5,6],rubric:['Creates a writable notices store and reads it with the $notices subscription syntax.','Dismiss uses update and filters out the notice whose id matches.','Shows the empty state only when the store has no notices; otherwise renders keyed rows.']},
};
const repos = [
  { id:'svelte-s2-invoices', concept:'svelte-props', title:'Invoice row props', file:'src/components/InvoiceRow.svelte', src:`<script>
  let { invoice, currency = "USD", onopen } = $props();
  const label = invoice.customer;
  function openInvoice() {
    onopen?.(invoice.id);
  }
</script>

<article class="invoice" data-state={invoice.state}>
  <header>
    <h2>{label}</h2>
    <span>{invoice.reference}</span>
  </header>
  <dl>
    <div><dt>Subtotal</dt><dd>{currency} {invoice.subtotal}</dd></div>
    <div><dt>Tax</dt><dd>{currency} {invoice.tax}</dd></div>
    <div><dt>Total</dt><dd>{currency} {invoice.total}</dd></div>
  </dl>
  <p class:overdue={invoice.state === "overdue"}>
    {invoice.stateLabel}
  </p>
  <button type="button" onclick={openInvoice}>Open invoice</button>
</article>

<style>
  .invoice { border: 1px solid #bbb; padding: 1rem; }
  header { display: flex; justify-content: space-between; }
  dl { margin: 1rem 0; }
  dl div { display: flex; justify-content: space-between; }
  dt { color: #555; }
  dd { margin: 0; }
  .overdue { color: #a22; }
  button { cursor: pointer; }
</style>
` },
  { id:'svelte-s2-summary', concept:'svelte-derived', title:'Order summary', file:'src/components/OrderSummary.svelte', src:`<script>
  let { lines = [], feeRate = 0.08 } = $props();
  let subtotal = $derived.by(() => {
    let cents = 0;
    for (const line of lines) cents += line.unitCents * line.quantity;
    return cents;
  });
  let fee = $derived(Math.round(subtotal * feeRate));
  let total = $derived(subtotal + fee);
</script>

<section aria-label="Order summary">
  <h2>Summary</h2>
  <ul>
    {#each lines as line (line.sku)}
      <li>{line.label}: {line.quantity} × {line.unitCents}</li>
    {/each}
  </ul>
  <p>Subtotal: {subtotal}</p>
  <p>Service fee: {fee}</p>
  <strong>Total: {total}</strong>
</section>

<style>
  section { max-width: 32rem; }
  ul { padding-left: 1.25rem; }
  li { margin: 0.25rem 0; }
  p { display: flex; justify-content: space-between; }
  strong { display: block; border-top: 1px solid; }
  h2 { font-size: 1.2rem; }
  section[aria-label] { padding: 1rem; }
</style>
` },
  { id:'svelte-s2-quantity', concept:'svelte-bindings', title:'Quantity picker', file:'src/components/QuantityPicker.svelte', src:`<script>
  let { value = $bindable(1), max = 8 } = $props();
  let field = $state();
  let canDecrease = $derived(value > 1);
  let canIncrease = $derived(value < max);
  function focusField() { field?.focus(); }
</script>

<div class="quantity">
  <label for="quantity">Quantity</label>
  <button disabled={!canDecrease} onclick={() => value -= 1}>−</button>
  <input id="quantity" bind:this={field} bind:value type="number" min="1" max={max} />
  <button disabled={!canIncrease} onclick={() => value += 1}>+</button>
  <button class="focus" onclick={focusField}>Edit quantity</button>
</div>
<p>Choose from one to {max} items.</p>

<style>
  .quantity { display: flex; align-items: center; gap: 0.5rem; }
  input { width: 4rem; text-align: center; }
  button { min-width: 2rem; }
  button:disabled { opacity: 0.5; }
  .focus { margin-left: auto; }
  label { font-weight: 600; }
  p { color: #555; }
</style>
` },
  { id:'svelte-s2-queue', concept:'svelte-control', title:'Support queue', file:'src/components/SupportQueue.svelte', src:`<script>
  let { tickets = [], busy = false, onassign } = $props();
  let selected = $state(null);
  function assign(ticket) {
    selected = ticket.id;
    onassign?.(ticket.id);
  }
</script>

{#if busy}
  <p role="status">Loading queue…</p>
{:else if tickets.length === 0}
  <p>No tickets need attention.</p>
{:else}
  <ul aria-label="Open tickets">
    {#each tickets as ticket (ticket.id)}
      <li class:chosen={selected === ticket.id}>
        <span>{ticket.subject}</span>
        <small>{ticket.priority}</small>
        <button onclick={() => assign(ticket)}>Assign</button>
      </li>
    {/each}
  </ul>
{/if}
<p>{tickets.length} tickets</p>

<style>
  ul { list-style: none; padding: 0; }
  li { display: flex; gap: 1rem; padding: 0.5rem; }
  .chosen { background: #eef; }
  small { color: #555; }
  button { margin-left: auto; }
  [role="status"] { font-style: italic; }
  p { margin-block: 0.75rem; }
</style>
` },
  { id:'svelte-s2-theme', concept:'svelte-context', title:'Theme panel', file:'src/components/ThemePanel.svelte', src:`<script>
  import { getContext } from "svelte";
  const theme = getContext("workspace-theme");
  let { title = "Workspace" } = $props();
</script>

<section class="panel" data-theme={theme.name}>
  <header>
    <h2>{title}</h2>
    <span>{theme.label}</span>
  </header>
  <div class="content">
    <slot />
  </div>
  <footer>Theme supplied by an ancestor</footer>
</section>

<style>
  .panel { color: var(--theme-ink); background: var(--theme-paper); }
  header { display: flex; justify-content: space-between; }
  .content { padding: 1rem; }
  footer { border-top: 1px solid currentColor; }
  h2 { margin: 0; }
  span { text-transform: uppercase; }
  section[data-theme="night"] { --theme-ink: white; --theme-paper: #222; }
  section[data-theme="day"] { --theme-ink: #222; --theme-paper: white; }
</style>
` },
  { id:'svelte-s2-notice', concept:'svelte-stores', title:'Notice center', file:'src/components/NoticeCenter.svelte', src:`<script>
  import { writable } from "svelte/store";
  const notices = writable([]);
  let { heading = "Notices" } = $props();
  function dismiss(id) {
    notices.update((items) => items.filter((item) => item.id !== id));
  }
</script>

<section aria-label={heading}>
  <h2>{heading}</h2>
  {#if $notices.length === 0}
    <p>No new notices.</p>
  {:else}
    <ul>
      {#each $notices as notice (notice.id)}
        <li>
          <span>{notice.message}</span>
          <button onclick={() => dismiss(notice.id)}>Dismiss</button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  section { border-inline-start: 0.25rem solid #568; padding: 1rem; }
  ul { list-style: none; padding: 0; }
  li { display: flex; gap: 0.75rem; }
  button { margin-inline-start: auto; }
  h2 { margin-block-start: 0; }
  p { color: #555; }
  span { overflow-wrap: anywhere; }
</style>
` },
];

pack.questions = pack.questions.filter((q) => !(q.stage === 2 && Object.hasOwn(details, q.codeRef?.repoId)));
const accessibleFinishingStyles = `  button:focus-visible { outline: 2px solid currentColor; }
  button:disabled { cursor: not-allowed; }
  button:not(:disabled) { transition: opacity 120ms ease; }
  h2 { line-height: 1.3; }
  p { line-height: 1.5; }
  small { font-size: 0.875rem; }
  [aria-label] { box-sizing: border-box; }
  li { align-items: center; }
  section { box-sizing: border-box; }
  header { align-items: baseline; }
  footer { padding-block: 0.5rem; }
  input:focus-visible { outline: 2px solid currentColor; }
  dd { font-variant-numeric: tabular-nums; }
  strong { padding-block-start: 0.5rem; }
  .focus:focus-visible { outline-offset: 2px; }
  [role="status"] { padding: 0.5rem; }`;
const addQuestion = (repo, q) => pack.questions.push({ ...q, codeRef:{repoId:repo.id,file:repo.file}, hints:q.hints ?? ['Follow the values through this component.','Check the markup and script together.'] });
for (const repo of repos) {
  repo.src=repo.src.replace('</style>',`${accessibleFinishingStyles}\n</style>`);
  const repoDir = new URL(`../svelte/repos/${repo.id}/`, import.meta.url);
  mkdirSync(new URL('files/', repoDir), { recursive:true });
  const fileUrl = new URL(`files/${repo.file}`, repoDir); mkdirSync(dirname(fileURLToPath(fileUrl)),{recursive:true}); writeFileSync(fileUrl, repo.src);
  writeFileSync(new URL('repo.json', repoDir),JSON.stringify({id:repo.id,language:'svelte',sizeTier:'file',symbols:[]},null,2)+'\n');
  if(!pack.repoIds.includes(repo.id)) pack.repoIds.push(repo.id);
  const id=repo.id.slice('svelte-s2-'.length); const concept=repo.concept; const d=details[repo.id];
  const questions=[
    {type:'mcq',prompt:`Which statement best describes the behavior of this component?`,choices:[d.fact,d.wrong,'Its output is selected by a global browser locale.','Its styles create a database result set.'],answerKey:{correct:0},difficulty:1},
    {type:'multi_select',prompt:`Which statements match this component?`,choices:[...d.t,...d.f],answerKey:{correct:[0,1]},difficulty:2},
    {type:'short_answer',prompt:`What Svelte component file extension is used for this exercise?`,answerKey:{accept:['.svelte'],match:'exact'},difficulty:2},
    {type:'fill_blank',prompt:d.fillPrompt,answerKey:{blanks:[d.fill]},difficulty:2},
    {type:'click_line',prompt:`Locate the lines that implement the main behavior described in the component.`,answerKey:{file:repo.file,range:d.line},difficulty:3},
    {type:'free_text',prompt:`Explain how this component's script and markup work together, including one value path and the role of the component's main Svelte feature.`,answerKey:null,task:'explain-file',rubric:d.rubric.map((point,index)=>({id:`${id}-r${index+1}`,point,weight:2})),graderContext:[{file:repo.file}],difficulty:4},
  ];
  questions.forEach((q,index)=>addQuestion(repo,{id:`svelte-s2-${id}-q${String(index+1).padStart(2,'0')}`,conceptIds:[concept],stage:2,...q}));
}
pack.questions=pack.questions.filter((q,index,all)=>all.findIndex((other)=>other.id===q.id)===index);
let mcqIndex=0;
for(const q of pack.questions.filter((item)=>item.stage===2&&item.type==='mcq')){const desired=mcqIndex++%q.choices.length;const shift=(desired-q.answerKey.correct+q.choices.length)%q.choices.length;if(shift)q.choices=[...q.choices.slice(-shift),...q.choices.slice(0,-shift)];q.answerKey.correct=desired;}
writeFileSync(packFile,JSON.stringify(pack,null,2)+'\n');
