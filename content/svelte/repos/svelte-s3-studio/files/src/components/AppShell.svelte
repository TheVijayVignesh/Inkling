<script>
  import SearchBox from "./SearchBox.svelte";
  import Sidebar from "./Sidebar.svelte";
  import ProjectPanel from "./ProjectPanel.svelte";
  let { query = $bindable(""), projects = [], active, onselect, onannounce } = $props();
</script>
<div class="shell">
  <header><h1>Project studio</h1><SearchBox bind:value={query} /></header>
  <div class="columns">
    <Sidebar {projects} selectedId={active?.id} onselect={onselect} />
    <ProjectPanel project={active} onannounce={onannounce} />
  </div>
</div>
<style>.shell { padding: 1rem; } header,.columns { display: flex; gap: 1rem; } header { justify-content: space-between; } h1 { font-size: 1.4rem; }</style>
