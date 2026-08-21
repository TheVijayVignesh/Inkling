<script>
  import { getContext } from "svelte";
  const workspace = getContext("workspace");
</script>
<span class:night={workspace.mode === "night"}>{workspace.mode}</span>
<style>.night { color: #526; } span { text-transform: uppercase; }</style>
