<script>
  let { project } = $props();
  let openCount = $derived(project.tasks.filter((task) => task.state === "open").length);
</script>
<section aria-label="Overview">
  <p>{project.tasks.length} tasks</p>
  <p>{openCount} still open</p>
</section>
<style>section { display: flex; gap: 1rem; color: #444; } p { margin-block: 0.5rem; }</style>
