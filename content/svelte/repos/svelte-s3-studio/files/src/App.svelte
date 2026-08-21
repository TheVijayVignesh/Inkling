<script>
  import AppShell from "./components/AppShell.svelte";
  import Toast from "./components/Toast.svelte";
  let projects = $state([
    { id: "p1", name: "Atlas", owner: "Mina", tasks: [{ id: "t1", title: "Review copy", state: "open" }, { id: "t2", title: "Ship notes", state: "done" }] },
    { id: "p2", name: "Cedar", owner: "Ari", tasks: [{ id: "t3", title: "Check links", state: "open" }] }
  ]);
  let query = $state("");
  let activeId = $state("p1");
  let notice = $state("");
  let visible = $derived(projects.filter((project) => project.name.toLowerCase().includes(query.toLowerCase())));
  let active = $derived(projects.find((project) => project.id === activeId));
  function selectProject(id) { activeId = id; notice = "Project selected"; }
  function announce(message) { notice = message; }
</script>
<AppShell bind:query projects={visible} {active} onselect={selectProject} onannounce={announce} />
<Toast message={notice} />
<style> :global(body) { font-family: system-ui; margin: 0; } </style>
