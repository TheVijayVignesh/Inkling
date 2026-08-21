<script>
  import { getContext } from "svelte";
  const workspace = getContext("workspace");
</script>
<button onclick={workspace.toggle}>Switch theme</button>
<p>The action updates the ancestor-owned state.</p>
<style>button { padding: 0.5rem 0.75rem; } p { color: #555; }</style>
