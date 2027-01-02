<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { router, focusPageStart } from './lib/router.svelte';
  import { settingsDialog } from './lib/settings.svelte';
  import SettingsDialog from './lib/ui/SettingsDialog.svelte';
  import { InkButton, PaperPanel } from './lib/ui';
  import TopBar from './lib/ui/TopBar.svelte';
  import HeaderProgress from './lib/progress/HeaderProgress.svelte';
  import HomePage from './routes/HomePage.svelte';
  import WorldMapPage from './routes/WorldMapPage.svelte';
  import { trackFromQuery, track } from './lib/track.svelte';
  import GalleryPage from './routes/GalleryPage.svelte';
  import BossGalleryPage from './routes/BossGalleryPage.svelte';
  import AvatarGalleryPage from './routes/AvatarGalleryPage.svelte';
  import DevM1 from './routes/DevM1.svelte';
  import NotFound from './routes/NotFound.svelte';
  import SkillsPage from './routes/SkillsPage.svelte';
  import WardrobePage from './routes/WardrobePage.svelte';
  import Toasts from './lib/progress/Toasts.svelte';
  import DoorTransition from './lib/home/world/DoorTransition.svelte';
  import { doorway } from './lib/home/world/doorway.svelte';
  import { pendingGrades } from './lib/grading/llm/pending.svelte';
  import { byok } from './lib/grading/llm/byok.svelte';
  import TourLayer from './lib/tour/TourLayer.svelte';
  import { tour } from './lib/tour/tour.svelte';

  // The Study and lessons pull in CodeMirror (~145 kB gzip); load them only when visited.
  // Answers saved as "pending grading" are graded in the background once a provider (local proxy or BYOK) is active.
  if (byok.isAvailable) pendingGrades.start();
  byok.onChange(() => {
    if (byok.isAvailable) {
      pendingGrades.start();
      void pendingGrades.run();
    }
  });
  // Complete OpenRouter OAuth PKCE callback if returning from openrouter.ai/auth.
  if (typeof window !== 'undefined') {
    void byok.completeOpenRouterCallback().then((res) => {
      if (res.handled) settingsDialog.openTo('ai');
    });
  }
  const loadStudy = () => import('./routes/IdePage.svelte');
  const loadLesson = () => import('./routes/LessonPage.svelte');
  const loadPrimer = () => import('./routes/PrimerPage.svelte');
  const loadReview = () => import('./routes/ReviewPage.svelte');
  const loadDaily = () => import('./routes/DailyPage.svelte');
  const loadCheckpoint = () => import('./routes/CheckpointPage.svelte');
  const loadBoss = () => import('./routes/BossPage.svelte');
  // The new home map's preview (dev builds only: the import is dropped from production builds).
  const loadDevMap = import.meta.env.DEV ? () => import('./routes/DevMapPage.svelte') : null;

  // A failed import is logged in full; the page shows a plain sentence and a Retry that runs the import again.
  let attempt = $state(0);
  const retry = () => attempt++;
  const load = <T,>(fn: () => Promise<T>, what: string) =>
    fn().catch((e: unknown) => {
      console.error(`Could not load ${what}`, e);
      throw e;
    });

  // Route changes: title, scroll to the top, close the Settings dialog, then focus the new page's heading. The Study
  // keeps its place when only the open file or question changes (its query), so it counts by path alone.
  const TITLES: Record<string, string> = {
    '/': 'Inkling',
    '/track': 'Today',
    '/ide': 'The Study',
    '/lesson': 'Lesson',
    '/primer': 'Primer',
    '/review': 'Review',
    '/daily': 'Daily challenge',
    '/checkpoint': 'Checkpoint',
    '/boss': 'Boss fight',
    '/stage': 'Today',
    '/wardrobe': 'Wardrobe',
    '/market': 'Market',
    '/skills': 'Skill map',
    '/gallery': 'Gallery',
    '/gallery/avatar': 'Avatar gallery',
    '/gallery/bosses': 'Boss gallery',
    '/dev/m1': 'Dev',
    '/dev/map': 'Map preview',
  };
  // Pages whose own heading (the lesson's or boss's name) makes a better title than the generic one.
  const HEADING_TITLES = new Set(['/lesson', '/primer', '/checkpoint', '/boss', '/stage', '/track']);

  // Pages about one track (its Today page, stages, skill map, review, checkpoints) take `?track=<id>`, so links from the
  // world map and old deep links both land in the right track. Without it they show the track used last.
  const syncTrack = () => {
    const t = trackFromQuery(router.path, router.query);
    if (t && t !== untrack(() => track.current)) track.set(t);
  };
  syncTrack(); // before the first page renders
  $effect.pre(syncTrack);
  const titleOf = (path: string) => {
    const t = TITLES[path] ?? 'Page not found';
    return t === 'Inkling' ? t : `${t} · Inkling`;
  };

  const routeKey = $derived(router.path === '/ide' ? router.path : `${router.path}?${new URLSearchParams(router.query)}`);
  let firstRoute = true;
  let routeSeq = 0;

  $effect(() => {
    void routeKey;
    const liveDoor = doorway.current;
    if (liveDoor) {
      // Browser back or another hash can leave the entrance at any point.
      if (location.hash !== liveDoor.href) doorway.cancel(liveDoor);
      return;
    }
    untrack(() => {
      const first = firstRoute;
      firstRoute = false;
      const seq = ++routeSeq;
      document.title = titleOf(router.path);
      if (!first) {
        window.scrollTo(0, 0);
        settingsDialog.open = false;
      }
      void settle(router.path, seq, !first);
    });
  });

  // Waits (up to 3 s, for lazy pages) for the new page's heading, then uses its text as the title and, after a
  // navigation, moves focus to it. Lets go if the user has already started on the page or the route changed again.
  async function settle(path: string, seq: number, moveFocus: boolean) {
    await tick();
    for (const started = performance.now(); seq === routeSeq; await new Promise((r) => setTimeout(r, 50))) {
      const h1 = document.querySelector<HTMLElement>('main h1, [role="main"] h1');
      const text = h1?.textContent?.trim();
      const timedOut = performance.now() - started > 3000;
      if (!(h1 && text) && !timedOut) continue;
      if (h1 && text && HEADING_TITLES.has(path) && !/^loading/i.test(text)) document.title = `${text} · Inkling`;
      const active = document.activeElement;
      // A learner may already be using the header or a dialog while a lazy route loads.
      if (moveFocus && (!active || active === document.body)) focusPageStart();
      return;
    }
  }
</script>

{#snippet pending(what: string)}
  <TopBar><HeaderProgress /></TopBar>
  <main class="route-state">
    <p class="route-loading" role="status">Loading {what}…</p>
  </main>
{/snippet}

{#snippet failed(what: string)}
  <TopBar><HeaderProgress /></TopBar>
  <main class="route-state">
    <PaperPanel title="Could not load {what}" level={1} data-testid="route-error">
      <p class="prose" role="alert">Something went wrong while opening this page. Check your connection, then try again.</p>
      <div class="actions">
        <InkButton onclick={retry}>Retry</InkButton>
        <a href="#/">Back to the start page</a>
      </div>
    </PaperPanel>
  </main>
{/snippet}


{#if router.path === '/' || doorway.current?.from === '/'}
  {#key doorway.reset}<div inert={!!doorway.current}><WorldMapPage /></div>{/key}
{/if}
{#if loadDevMap && (router.path === '/dev/map' || doorway.current?.from === '/dev/map')}
  <div inert={!!doorway.current}>
    {#key doorway.reset}
      {#key attempt}
        {#await load(loadDevMap, 'the map preview')}
          {@render pending('the map preview')}
        {:then { default: DevMapPage }}
          <DevMapPage />
        {:catch}
          {@render failed('the map preview')}
        {/await}
      {/key}
    {/key}
  </div>
{/if}

{#if router.path === '/' || (loadDevMap && router.path === '/dev/map')}
  <!-- Map above; its component stays mounted while the actual track is painted through the doorway. -->
{:else if router.path === '/track' || router.path === '/stage'}
  <!-- One real Today page, mounted immediately on its actual route. Only its aperture is clipped during a shot. -->
  <div class:behind-door={!!doorway.current} data-door-destination inert={!!doorway.current}>
    {#key track.current}<HomePage />{/key}
  </div>
{:else if router.path === '/ide'}
  {#key attempt}
    {#await load(loadStudy, 'The Study')}
      {@render pending('The Study')}
    {:then { default: IdePage }}
      <IdePage />
    {:catch}
      {@render failed('The Study')}
    {/await}
  {/key}
{:else if router.path === '/lesson'}
  {#key attempt}
    {#await load(loadLesson, 'the lesson')}
      {@render pending('the lesson')}
    {:then { default: LessonPage }}
      {#key router.query.id}<LessonPage />{/key}
    {:catch}
      {@render failed('the lesson')}
    {/await}
  {/key}
{:else if router.path === '/primer'}
  {#key attempt}
    {#await load(loadPrimer, 'the primer')}
      {@render pending('the primer')}
    {:then { default: PrimerPage }}
      {#key router.query.track}<PrimerPage />{/key}
    {:catch}
      {@render failed('the primer')}
    {/await}
  {/key}
{:else if router.path === '/review'}
  {#key attempt}
    {#await load(loadReview, 'the review')}
      {@render pending('the review')}
    {:then { default: ReviewPage }}
      <ReviewPage />
    {:catch}
      {@render failed('the review')}
    {/await}
  {/key}
{:else if router.path === '/daily'}
  {#key attempt}
    {#await load(loadDaily, 'the daily challenge')}
      {@render pending('the daily challenge')}
    {:then { default: DailyPage }}
      <DailyPage />
    {:catch}
      {@render failed('the daily challenge')}
    {/await}
  {/key}
{:else if router.path === '/checkpoint'}
  {#key attempt}
    {#await load(loadCheckpoint, 'the checkpoint')}
      {@render pending('the checkpoint')}
    {:then { default: CheckpointPage }}
      {#key router.query.ch}<CheckpointPage />{/key}
    {:catch}
      {@render failed('the checkpoint')}
    {/await}
  {/key}
{:else if router.path === '/boss'}
  {#key attempt}
    {#await load(loadBoss, 'the boss')}
      {@render pending('the boss')}
    {:then { default: BossPage }}
      {#key router.query.id}<BossPage />{/key}
    {:catch}
      {@render failed('the boss')}
    {/await}
  {/key}
{:else if router.path === '/wardrobe' || router.path === '/market'}
  <WardrobePage />
{:else if router.path === '/skills'}
  <SkillsPage />
{:else if router.path === '/gallery/bosses'}
  <BossGalleryPage />
{:else if (import.meta.env.DEV || import.meta.env.VITE_INKLING_TEST === '1') && router.path === '/gallery/avatar'}
  <AvatarGalleryPage />
{:else if (import.meta.env.DEV || import.meta.env.VITE_INKLING_TEST === '1') && router.path === '/gallery'}
  <GalleryPage />
{:else if (import.meta.env.DEV || import.meta.env.VITE_INKLING_TEST === '1') && router.path === '/dev/m1'}
  <DevM1 />
{:else}
  <NotFound path={router.path} />
{/if}

<SettingsDialog bind:open={settingsDialog.open} />
<Toasts />
<!-- The door from the map into a track: above the router, so the page opens and lays out behind it. -->
{#if doorway.current}
  {#key doorway.current.n}<DoorTransition visit={doorway.current} />{/key}
{/if}
<!-- Inky's tour: also above the router, so it stays up while it takes the learner from page to page. -->
{#if tour.active}<TourLayer />{/if}

<style>
  .behind-door {
    position: fixed;
    inset: 0;
    z-index: 990;
    overflow: hidden;
    visibility: hidden;
    background: linear-gradient(180deg, var(--pg-a), var(--pg-b)) fixed;
    background-color: var(--bg);
  }
  .route-state {
    max-width: 860px;
    margin: 0 auto;
    padding: 20px 16px 48px;
  }
  .route-loading {
    margin: 0;
    padding: 8px 12px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    display: inline-block;
  }
  .route-state .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
  }
  .route-state .prose {
    margin: 0;
  }
  .route-state a {
    color: var(--ink);
  }
</style>
