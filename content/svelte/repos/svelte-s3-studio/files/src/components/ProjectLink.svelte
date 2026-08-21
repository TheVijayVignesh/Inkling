<script>
  let { project, selected = false, onselect } = $props();
</script>
<li>
  <button class:selected onclick={() => onselect(project.id)}>
    <strong>{project.name}</strong><small>{project.owner}</small>
  </button>
</li>
<style>button { display: flex; width: 100%; justify-content: space-between; } .selected { outline: 2px solid #579; }</style>
