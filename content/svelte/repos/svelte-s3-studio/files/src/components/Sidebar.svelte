<script>
  import ProjectGroup from "./ProjectGroup.svelte";
  let { projects = [], selectedId, onselect } = $props();
</script>
<aside aria-label="Projects">
  <h2>Projects</h2>
  <ProjectGroup {projects} {selectedId} {onselect} />
</aside>
<style>aside { width: 16rem; border-right: 1px solid #ddd; padding-right: 1rem; } h2 { font-size: 1rem; }</style>
