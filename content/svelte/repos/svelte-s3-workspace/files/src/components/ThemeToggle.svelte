<script>
  import { getContext } from "svelte";
  const workspace = getContext("workspace");
</script>
<div class="actions">
  <button aria-label="Switch theme" onclick={workspace.toggle}>Switch theme</button>
  <button aria-label="Set night" onclick={() => workspace.setMode("night")}>Set night</button>
  <button aria-label="Set day" onclick={() => workspace.setMode("day")}>Set day</button>
</div>
<p>The action updates the ancestor-owned state.</p>
<style>button { padding: 0.5rem 0.75rem; } p { color: #555; }</style>
