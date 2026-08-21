<script>
  let { ticket, onremove } = $props();
</script>
<li>
  <strong>{ticket.subject}</strong>
  <span>{ticket.priority}</span>
  <button aria-label="Close {ticket.subject}" onclick={() => onremove(ticket.id)}>Close</button>
</li>
<style>li { display: flex; gap: 1rem; padding: 0.5rem; } button { margin-left: auto; }</style>
