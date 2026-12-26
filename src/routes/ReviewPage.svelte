<script lang="ts">
  // Due FSRS reviews, one concept at a time: a question from that concept (unsolved first, else least recently seen),
  // with a blank form. The first answer rates the concept's card; Try again afterwards is ordinary practice.
  import { track } from '../lib/track.svelte';
  import { InkButton, PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import TourButton from '../lib/tour/TourButton.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import QuestionBody from '../lib/lesson/QuestionBody.svelte';
  import SnippetView from '../lib/lesson/SnippetView.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import { pickReviewQuestion, reviewPool } from '../lib/progress/engine';
  import { createContentLoader } from '../lib/content/loader';
  import { createProgressStore } from '../lib/store/db';
  import { tick } from 'svelte';
  import { QuestionAttempt } from '../lib/grading/attempt.svelte';
  import { questionCode } from '../lib/grading/graders';
  import type { Question, Repo } from '../lib/types';

  const store = createProgressStore();
  const loader = createContentLoader();

  interface Item {
    conceptId: string;
    title: string;
    question: Question;
    attempt: QuestionAttempt;
    repo?: Repo;
    snippet?: string;
  }

  /** Concepts due when the session started (fixed, so the list doesn't shrink while you answer). */
  let session = $state<string[] | null>(null);
  let index = $state(0);
  let current = $state<Item | null>(null);
  let error = $state<string | null>(null);
  /** The next question is on its way: the current one stays on screen (no collapse) with its button disabled. */
  let loadingNext = $state(false);
  let kicker = $state<HTMLElement>();
  /** What Retry re-runs: the question that failed to load, or the whole start when the session never began. */
  let retryAt: number | null = null;

  async function init() {
    error = null;
    try {
      await progress.ensure();
      if (!progress.snapshot) throw new Error(progress.error ?? 'progress unavailable');
      session = [...progress.snapshot.reviews.due];
      retryAt = 0;
      await load(0);
    } catch (e) {
      fail(e);
    }
  }
  init();

  function fail(e: unknown) {
    console.error('Review failed', e);
    error = e instanceof Error ? e.message : String(e);
  }
  function retry() {
    error = null;
    if (session && retryAt !== null) void load(retryAt, retryAt > 0);
    else void init();
  }

  /**
   * Finds the next question at or after `i` and swaps it in only once it is ready, so the page never empties between
   * questions. After the first question, focus moves to the new one.
   */
  async function load(i: number, moveFocus = i > 0) {
    retryAt = i;
    loadingNext = true;
    try {
      const pack = progress.pack!;
      for (let at = i; session && at < session.length; at++) {
        const conceptId = session[at];
        const pool = reviewPool(pack, progress.snapshot!, conceptId);
        const q = pickReviewQuestion(pool, await store.questionStatus(pool.map((x) => x.id)));
        if (!q) continue;
        const lesson = pack.lessons.find((l) => l.questionIds.includes(q.id)) ?? pack.lessons.find((l) => l.conceptId === conceptId);
        const next: Item = {
          conceptId,
          title: pack.concepts.find((c) => c.id === conceptId)?.title ?? conceptId,
          question: q,
          attempt: new QuestionAttempt(q, store, undefined, { conceptId }),
          repo: q.codeRef ? await loader.loadRepo(track.current, q.codeRef.repoId) : undefined,
          snippet: lesson?.snippet,
        };
        current = next;
        index = at;
        if (moveFocus) {
          await tick();
          kicker?.focus();
        }
        return;
      }
      if (session) index = session.length; // nothing left: the "All caught up" panel
    } catch (e) {
      fail(e);
    } finally {
      loadingNext = false;
    }
  }

  // Questions without their own code refer to the lesson snippet (predict and spot-the-error show it themselves).
  const showSnippet = $derived(
    !!current?.snippet &&
      questionCode(current.question) === undefined &&
      ['mcq', 'multi_select', 'short_answer'].includes(current.question.type),
  );
  const nextDue = $derived(progress.snapshot?.reviews.nextDue ?? null);
  const dateText = (ts: number) => new Date(ts).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
</script>

{#snippet failed(what: string)}
  <div role="alert" class="box">
    <p>Could not {what}. Check your connection, then try again.</p>
    <div class="row"><InkButton size="sm" onclick={retry}>Retry</InkButton><a href="#/">Back to the start page</a></div>
  </div>
{/snippet}

<TopBar><HeaderProgress /></TopBar>
<main>
  <h1 class="display" data-tour="review-head">Review</h1>
  <TourButton />
  {#if error && !current}
    {@render failed('start the review')}
  {:else if !session}
    <p class="box" role="status">Loading…</p>
  {:else if index >= session.length}
    <PaperPanel title={session.length ? 'All caught up' : 'Nothing to review'} level={2} data-testid="review-done">
      <p class="prose">
        {#if session.length}You reviewed {session.length} {session.length === 1 ? 'concept' : 'concepts'}.{/if}
        {#if nextDue}Next review: {dateText(nextDue)}.{:else}Concepts come back here once you've practised them.{/if}
      </p>
      <p><a href="#/">Back to the start page</a></p>
    </PaperPanel>
  {:else if current}
    {@const item = current}
    <p class="kicker" tabindex="-1" bind:this={kicker} data-testid="review-position">Review {index + 1} of {session.length} · {item.title}</p>
    {#if showSnippet && item.snippet}
      <PaperPanel title="The snippet" level={2}>
        <SnippetView code={item.snippet} label="Lesson snippet" />
      </PaperPanel>
    {/if}
    <PaperPanel title={item.title} level={2} data-testid="review-question">
      {#snippet actions()}<span class="level">Difficulty {item.question.difficulty}/5</span>{/snippet}
      {#key item.attempt}
        <QuestionBody attempt={item.attempt} lessonSnippet={item.snippet} repo={item.repo} showLessonSnippet />
      {/key}
    </PaperPanel>
    {#if error}
      {@render failed('load the next review')}
    {:else if item.attempt.result}
      <div>
        <InkButton disabled={loadingNext} onclick={() => load(index + 1)}>
          {loadingNext ? 'Loading…' : index + 1 < session.length ? 'Next review' : 'Finish'}
        </InkButton>
      </div>
    {/if}
  {:else}
    <p class="box" role="status">Loading…</p>
  {/if}
</main>

<style>
  main {
    max-width: 860px;
    margin: 0 auto;
    padding: 20px 16px 48px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  h1 {
    margin: 0;
    font-size: 44px;
    line-height: 1.05;
    align-self: flex-start;
    background: var(--panel);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    padding: 4px 14px;
  }
  .box {
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    padding: 8px 12px;
    margin: 0;
  }
  .box .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
    margin-top: 8px;
  }
  .kicker {
    margin: 0;
    align-self: flex-start;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 2px 10px;
  }
  .level {
    font-size: 13px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 0 6px;
  }
  p {
    margin: 0;
  }
  a {
    color: var(--ink);
  }
</style>
