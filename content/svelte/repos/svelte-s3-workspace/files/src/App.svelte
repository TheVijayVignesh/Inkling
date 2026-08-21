<script>
  import { setContext } from "svelte";
  import WorkspaceFrame from "./components/WorkspaceFrame.svelte";
  let mode = $state("day");
  setContext("workspace", { get mode() { return mode; }, toggle: () => mode = mode === "day" ? "night" : "day" });
</script>
<main>
  <h1>Workspace settings</h1>
  <WorkspaceFrame />
</main>
<style>main { padding: 1rem; }</style>
