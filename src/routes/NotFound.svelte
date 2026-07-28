<script lang="ts">
  import { PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  let { path }: { path: string } = $props();
</script>

<TopBar />
<main>
  <PaperPanel title="Page not found" level={1}>
    <p class="prose">No page at <code>{path}</code>. <a href="#/">Go to the start page</a>.</p>
  </PaperPanel>
</main>

<style>
  main {
    max-width: 640px;
    margin: 32px auto;
    padding: 0 16px;
  }
  a {
    color: var(--ink);
  }
</style>
