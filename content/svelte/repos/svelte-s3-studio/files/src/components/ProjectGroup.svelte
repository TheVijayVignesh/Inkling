<script>
  import ProjectLink from "./ProjectLink.svelte";
  let { projects = [], selectedId, onselect } = $props();
</script>
<ul>
  {#each projects as project (project.id)}
    <ProjectLink {project} selected={selectedId === project.id} onselect={onselect} />
  {/each}
</ul>
<style>ul { list-style: none; padding: 0; } li { margin-block: 0.4rem; }</style>
