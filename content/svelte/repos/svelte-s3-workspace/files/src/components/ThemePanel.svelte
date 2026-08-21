<script>
  import { getContext } from "svelte";
  import ThemeToggle from "./ThemeToggle.svelte";
  const workspace = getContext("workspace");
</script>
<div data-mode={workspace.mode}>
  <p>The current theme is {workspace.mode}.</p>
  <ThemeToggle />
</div>
<style>div { padding: 0.5rem; } [data-mode="night"] { background: #222; color: white; }</style>
