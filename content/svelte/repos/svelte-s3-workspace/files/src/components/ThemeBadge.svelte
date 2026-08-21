<script>
  import { getContext } from "svelte";
  const workspace = getContext("workspace");
  const initialMode = workspace.mode;
</script>
<div>Loaded mode: {initialMode}</div>
<span aria-label="Current theme" class:night={workspace.mode === "night"}>{workspace.mode}</span>
<style>.night { color: #526; } span { text-transform: uppercase; }</style>
