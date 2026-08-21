<script>
  import TicketRow from "./TicketRow.svelte";
  let { items = [], onremove } = $props();
</script>
{#if items.length === 0}
  <p>No tickets match this filter.</p>
{:else}
  <ul aria-label="Tickets">
    {#each items as ticket (ticket.id)}
      <TicketRow ticket={ticket} onremove={onremove} />
    {/each}
  </ul>
{/if}
<style>ul { list-style: none; padding: 0; } li { border-bottom: 1px solid #ddd; }</style>
