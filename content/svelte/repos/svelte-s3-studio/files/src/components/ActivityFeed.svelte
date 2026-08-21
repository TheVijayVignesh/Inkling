<script>
  let { project } = $props();
  let events = $derived(project.tasks.map((task) => task.title + ": " + task.state));
</script>
<section aria-label="Recent activity">
  <h3>Recent activity</h3>
  {#each events as event (event)}<p>{event}</p>{/each}
</section>
<style>section { border-top: 1px solid #ddd; margin-top: 1rem; } p { font-size: 0.9rem; }</style>
