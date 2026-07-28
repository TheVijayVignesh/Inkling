<script lang="ts">
  import { PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
</script>

<TopBar />
<main>
  <PaperPanel title="Learning" level={1}>
    <p class="prose">Temporary index until the homepage dashboard is built (next, after M2).</p>
    <ul>
      <li><a href="#/ide">IDE shell</a></li>
      <li><a href="#/gallery">Component gallery</a></li>
      <li><a href="#/dev/m1">M1 harness (dev)</a></li>
    </ul>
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
  li {
    margin: 6px 0;
  }
</style>
