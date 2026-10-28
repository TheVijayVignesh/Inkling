<script lang="ts">
  // A track's primer (#/primer?track=js|svelte|sql): reading before lesson 1, in parts like a lesson, ending in
  // self-checks that are never scored. Progress is remembered like a lesson's (by the primer id).
  import { track, TRACK_LABELS } from '../lib/track.svelte';
  import { PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import StepLesson from '../lib/lesson/StepLesson.svelte';
  import { createContentLoader } from '../lib/content/loader';
  import { router } from '../lib/router.svelte';
  import { LANGUAGES, type ContentPack, type Language } from '../lib/types';

  const lang = $derived<Language>((LANGUAGES as readonly string[]).includes(router.query.track ?? '') ? (router.query.track as Language) : track.current);
  let pack = $state<ContentPack | null>(null);
  let error = $state<string | null>(null);
  let finished = $state(false);

  const primer = $derived(pack?.primer);
  // The first lesson of the course (Chapter 0), offered once the primer is read.
  const first = $derived.by(() => {
    const l = pack?.lessons[0];
    const c = l && pack?.concepts.find((x) => x.id === l.conceptId);
    return l && c ? { id: l.id, title: c.title } : null;
  });

  async function init() {
    try {
      await progress.ensure();
      track.set(lang);
      pack = await createContentLoader().loadPack(lang);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }
  init();
</script>

<TopBar><HeaderProgress /></TopBar>
<main class:wide={!!primer}>
  {#if error}
    <p role="alert" class="box">Could not load the primer: {error}</p>
  {:else if !pack}
    <p class="box" role="status">Loading…</p>
  {:else if !primer}
    <PaperPanel title="No primer yet" level={1}>
      <p class="prose">This track has no primer. <a href="#/stage?n=1">Go to the lessons</a>.</p>
    </PaperPanel>
  {:else}
    <header class="head">
      <p class="kicker">{TRACK_LABELS[lang]} · Stage 1 · Chapter 0 · Start here · about {primer.minutes} minutes</p>
      <h1 class="display">{primer.title}</h1>
      <p class="prose blurb">{primer.blurb}</p>
    </header>

    <StepLesson
      lesson={primer}
      {lang}
      doneNote="That's the primer. Nothing here was scored; the lessons build on it, and you can come back to it any time."
      finishLabel="Finish the primer ✓"
      oncomplete={() => (finished = true)}
    />

    {#if finished}
      <PaperPanel title="Next" level={2} compact>
        <p class="prose next" data-testid="primer-next">
          {#if first}<a href="#/lesson?id={first.id}">Start lesson 1: {first.title} →</a>{/if}
          <a href="#/stage?n=1&ch=0">Chapter 0 overview</a>
        </p>
      </PaperPanel>
    {/if}
  {/if}
</main>

<style>
  main {
    max-width: 860px;
    width: 100%;
    margin: 0 auto;
    padding: 20px 16px 48px;
    display: flex;
    flex-direction: column;
    gap: 22px;
  }
  /* The primer is a step lesson too: on an ultra-wide viewport it reads as a comic strip and uses the screen (see LessonPage). */
  main.wide {
    max-width: 2800px;
    padding-inline: clamp(16px, 2vw, 56px);
  }
  .box {
    margin: 0;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    padding: 8px 12px;
  }
  /* --muted passes only on a panel, never on the page background. */
  .kicker {
    margin: 0;
    width: fit-content;
    max-width: 100%;
    font-size: 14px;
    color: var(--muted);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 1px 8px;
  }
  h1 {
    margin: 2px 0 0;
    font-size: 44px;
    line-height: 1.05;
  }
  .blurb {
    margin: 8px 0 0;
  }
  .next {
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
  }
</style>
