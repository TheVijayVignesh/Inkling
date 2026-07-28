<script lang="ts">
  import { router } from './lib/router.svelte';
  import { settingsDialog } from './lib/settings.svelte';
  import SettingsDialog from './lib/ui/SettingsDialog.svelte';
  import HomePage from './routes/HomePage.svelte';
  import IdePage from './routes/IdePage.svelte';
  import GalleryPage from './routes/GalleryPage.svelte';
  import DevM1 from './routes/DevM1.svelte';
  import NotFound from './routes/NotFound.svelte';
</script>

{#if router.path === '/'}
  <HomePage />
{:else if router.path === '/ide'}
  <IdePage />
{:else if router.path === '/gallery'}
  <GalleryPage />
{:else if router.path === '/dev/m1'}
  <DevM1 />
{:else}
  <NotFound path={router.path} />
{/if}

<SettingsDialog bind:open={settingsDialog.open} />
