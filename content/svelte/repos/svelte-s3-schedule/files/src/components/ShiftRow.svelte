<script>
  let { shift } = $props();
</script>
<li><time>{shift.day}</time><span>{shift.person}</span><strong>{shift.hours} h</strong></li>
<style>li { display: grid; grid-template-columns: 5rem 1fr auto; gap: 1rem; padding: 0.5rem; }</style>
