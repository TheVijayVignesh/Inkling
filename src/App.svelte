<script lang="ts">
  import { router } from './lib/router.svelte';
  import { settingsDialog } from './lib/settings.svelte';
  import SettingsDialog from './lib/ui/SettingsDialog.svelte';
  import HomePage from './routes/HomePage.svelte';
  import GalleryPage from './routes/GalleryPage.svelte';
  import DevM1 from './routes/DevM1.svelte';
  import NotFound from './routes/NotFound.svelte';

  // The Study pulls in CodeMirror (~145 kB gzip); load it only when visited.
  const loadStudy = () => import('./routes/IdePage.svelte');
</script>

{#if router.path === '/'}
  <HomePage />
{:else if router.path === '/ide'}
  {#await loadStudy()}
    <p class="route-loading">Loading The Study…</p>
  {:then { default: IdePage }}
    <IdePage />
  {:catch e}
    <p class="route-loading" role="alert">Could not load The Study: {e.message}</p>
  {/await}
{:else if router.path === '/gallery'}
  <GalleryPage />
{:else if router.path === '/dev/m1'}
  <DevM1 />
{:else}
  <NotFound path={router.path} />
{/if}

<SettingsDialog bind:open={settingsDialog.open} />

<style>
  .route-loading {
    margin: 16px;
    padding: 8px 12px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    display: inline-block;
  }
</style>
