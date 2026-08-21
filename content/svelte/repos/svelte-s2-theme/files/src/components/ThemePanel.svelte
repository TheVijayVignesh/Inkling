<script>
  import { getContext } from "svelte";
  const theme = getContext("workspace-theme");
  let { title = "Workspace" } = $props();
</script>

<section class="panel" data-theme={theme.name}>
  <header>
    <h2>{title}</h2>
    <span>{theme.label}</span>
  </header>
  <div class="content">
    <slot />
  </div>
  <footer>Theme supplied by an ancestor</footer>
</section>

<style>
  .panel { color: var(--theme-ink); background: var(--theme-paper); }
  header { display: flex; justify-content: space-between; }
  .content { padding: 1rem; }
  footer { border-top: 1px solid currentColor; }
  h2 { margin: 0; }
  span { text-transform: uppercase; }
  section[data-theme="night"] { --theme-ink: white; --theme-paper: #222; }
  section[data-theme="day"] { --theme-ink: #222; --theme-paper: white; }
  button:focus-visible { outline: 2px solid currentColor; }
  button:disabled { cursor: not-allowed; }
  button:not(:disabled) { transition: opacity 120ms ease; }
  h2 { line-height: 1.3; }
  p { line-height: 1.5; }
  small { font-size: 0.875rem; }
  [aria-label] { box-sizing: border-box; }
  li { align-items: center; }
  section { box-sizing: border-box; }
  header { align-items: baseline; }
  footer { padding-block: 0.5rem; }
  input:focus-visible { outline: 2px solid currentColor; }
  dd { font-variant-numeric: tabular-nums; }
  strong { padding-block-start: 0.5rem; }
  .focus:focus-visible { outline-offset: 2px; }
  [role="status"] { padding: 0.5rem; }
</style>
