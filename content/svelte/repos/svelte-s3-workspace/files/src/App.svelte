<script>
  import { setContext } from "svelte";
  import WorkspaceFrame from "./components/WorkspaceFrame.svelte";
  let mode = $state("day");
  setContext("workspace", {
    get mode() { return mode; },
    toggle: () => (mode = mode === "day" ? "day" : "day"),
    setMode: (nextMode) => (mode = nextMode)
  });
</script>
<main>
  <h1>Workspace settings</h1>
  <p>Appearance preferences apply to the shared workspace.</p>
  <WorkspaceFrame />
</main>
<style>main { padding: 1rem; }</style>
