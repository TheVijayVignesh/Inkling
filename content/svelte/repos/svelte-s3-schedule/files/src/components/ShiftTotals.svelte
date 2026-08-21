<script>
  let { shifts = [] } = $props();
  let hours = $derived(shifts.reduce((sum, shift) => sum + shift.hours, 0));
</script>
<footer aria-label="Schedule totals">{shifts.length} shifts · {hours} hours total</footer>
<style>footer { border-top: 1px solid; padding: 0.75rem; font-weight: 600; }</style>
