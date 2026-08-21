<script>
  let { shift, onremove } = $props();
</script>
<li>
  <time>{shift.day}</time><span>{shift.person}</span><strong>{shift.hours} h</strong>
  <button aria-label="Remove {shift.person}" onclick={() => onremove(shift.id)}>Remove</button>
</li>
<style>li { display: grid; grid-template-columns: 5rem 1fr auto auto; gap: 1rem; padding: 0.5rem; }</style>
