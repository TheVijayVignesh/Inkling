<script>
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
  button:focus-visible { outline: 2px solid currentColor; }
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
  [role="status"] { padding: 0.5rem; }
</style>
