<script>
  let { project, selected = false, onselect } = $props();
</script>
<li>
  <button aria-label="Open {project.name}" class:selected onclick={() => onselect(project.name)}>
    <strong>{project.name}</strong><small>{project.owner}</small>
  </button>
</li>
<style>button { display: flex; width: 100%; justify-content: space-between; } .selected { outline: 2px solid #579; }</style>
