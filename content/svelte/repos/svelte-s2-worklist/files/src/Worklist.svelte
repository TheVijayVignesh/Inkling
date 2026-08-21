<script>
  let { rows = [], onassign = () => {} } = $props();
  let query = $state("");
  let priority = $state("all");
  let showClosed = $state(false);
  let visible = $derived.by(() => {
    const needle = query.toLowerCase();
    return rows
      .filter((row) => showClosed || row.status !== "closed")
      .filter((row) => priority === "all" || row.priority === priority)
      .filter((row) => !needle || row.title.toLowerCase().includes(needle))
      .toSorted((a, b) => a.title.localeCompare(b.title));
  });
  let countLabel = $derived(`${visible.length} visible`);

  function assign(row) {
    onassign(row.title);
  }
</script>

<section aria-label="Work queue">
  <h1>Work queue</h1>
  <p>Use the filters to focus the team's next action.</p>
  <label>Search <input aria-label="Search" bind:value={query} /></label>
  <label>Priority
    <select aria-label="Priority" bind:value={priority}>
      <option value="all">All</option><option value="high">High</option><option value="normal">Normal</option>
    </select>
  </label>
  <label><input aria-label="Show closed" type="checkbox" bind:checked={showClosed} /> Show closed</label>
  <p>{countLabel}</p>
  {#if visible.length}
    <ul>
      {#each visible as row (row.id)}
        <li data-row={row.id}>
          <strong>{row.title}</strong><span>{row.priority}</span><span>{row.status}</span>
          <button aria-label="Assign {row.title}" onclick={() => assign(row)}>Assign</button>
        </li>
      {/each}
    </ul>
  {:else}
    <p>No matching work.</p>
  {/if}
</section>

<style>
  section { max-width: 48rem; margin: auto; }
  h1 { margin-bottom: .25rem; }
  p { color: #444; }
  input, select { padding: .3rem; }
  li span { align-self: center; }
  label { margin-right: 1rem; }
  ul { padding: 0; }
  li { display: grid; grid-template-columns: 2fr 1fr 1fr auto; padding: .5rem; border-bottom: 1px solid #ddd; }
  strong { font-weight: 600; }
  button { justify-self: end; }
  select, input { margin: .25rem; }

  @media (max-width: 44rem) {
    li { grid-template-columns: 1fr auto; }
    li span:nth-of-type(2) { grid-column: 1; }
  }
</style>
