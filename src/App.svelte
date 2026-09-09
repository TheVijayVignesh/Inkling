<script lang="ts">
  import { router } from './lib/router.svelte';
  import { settingsDialog } from './lib/settings.svelte';
  import SettingsDialog from './lib/ui/SettingsDialog.svelte';
  import HomePage from './routes/HomePage.svelte';
  import GalleryPage from './routes/GalleryPage.svelte';
  import BossGalleryPage from './routes/BossGalleryPage.svelte';
  import AvatarGalleryPage from './routes/AvatarGalleryPage.svelte';
  import DevM1 from './routes/DevM1.svelte';
  import NotFound from './routes/NotFound.svelte';
  import SkillsPage from './routes/SkillsPage.svelte';
  import StagePage from './routes/StagePage.svelte';
  import WardrobePage from './routes/WardrobePage.svelte';
  import Toasts from './lib/progress/Toasts.svelte';
  import { pendingGrades } from './lib/grading/llm/pending.svelte';

  // The Study and lessons pull in CodeMirror (~145 kB gzip); load them only when visited.
  // Answers saved as "pending grading" are graded in the background once a provider is available.
  pendingGrades.start();
  const loadStudy = () => import('./routes/IdePage.svelte');
  const loadLesson = () => import('./routes/LessonPage.svelte');
  const loadPrimer = () => import('./routes/PrimerPage.svelte');
  const loadReview = () => import('./routes/ReviewPage.svelte');
  const loadDaily = () => import('./routes/DailyPage.svelte');
  const loadCheckpoint = () => import('./routes/CheckpointPage.svelte');
  const loadBoss = () => import('./routes/BossPage.svelte');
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
{:else if router.path === '/lesson'}
  {#await loadLesson()}
    <p class="route-loading">Loading the lesson…</p>
  {:then { default: LessonPage }}
    {#key router.query.id}<LessonPage />{/key}
  {:catch e}
    <p class="route-loading" role="alert">Could not load the lesson: {e.message}</p>
  {/await}
{:else if router.path === '/primer'}
  {#await loadPrimer()}
    <p class="route-loading">Loading the primer…</p>
  {:then { default: PrimerPage }}
    {#key router.query.track}<PrimerPage />{/key}
  {:catch e}
    <p class="route-loading" role="alert">Could not load the primer: {e.message}</p>
  {/await}
{:else if router.path === '/review'}
  {#await loadReview()}
    <p class="route-loading">Loading the review…</p>
  {:then { default: ReviewPage }}
    <ReviewPage />
  {:catch e}
    <p class="route-loading" role="alert">Could not load the review: {e.message}</p>
  {/await}
{:else if router.path === '/daily'}
  {#await loadDaily()}
    <p class="route-loading">Loading the daily challenge…</p>
  {:then { default: DailyPage }}
    <DailyPage />
  {:catch e}
    <p class="route-loading" role="alert">Could not load the daily challenge: {e.message}</p>
  {/await}
{:else if router.path === '/checkpoint'}
  {#await loadCheckpoint()}
    <p class="route-loading">Loading the checkpoint…</p>
  {:then { default: CheckpointPage }}
    {#key router.query.ch}<CheckpointPage />{/key}
  {:catch e}
    <p class="route-loading" role="alert">Could not load the checkpoint: {e.message}</p>
  {/await}
{:else if router.path === '/boss'}
  {#await loadBoss()}
    <p class="route-loading">Loading the boss…</p>
  {:then { default: BossPage }}
    {#key router.query.id}<BossPage />{/key}
  {:catch e}
    <p class="route-loading" role="alert">Could not load the boss: {e.message}</p>
  {/await}
{:else if router.path === '/stage'}
  {#key router.query.n}<StagePage />{/key}
{:else if router.path === '/wardrobe'}
  <WardrobePage />
{:else if router.path === '/skills'}
  <SkillsPage />
{:else if router.path === '/gallery/avatar'}
  <AvatarGalleryPage />
{:else if router.path === '/gallery/bosses'}
  <BossGalleryPage />
{:else if router.path === '/gallery'}
  <GalleryPage />
{:else if router.path === '/dev/m1'}
  <DevM1 />
{:else}
  <NotFound path={router.path} />
{/if}

<SettingsDialog bind:open={settingsDialog.open} />
<Toasts />

<style>
  .route-loading {
    margin: 16px;
    padding: 8px 12px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    display: inline-block;
  }
</style>
