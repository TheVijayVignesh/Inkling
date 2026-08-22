<script lang="ts">
  // Due FSRS reviews, one concept at a time: a question from that concept (unsolved first, else least recently seen),
  // with a blank form. The first answer rates the concept's card; Try again afterwards is ordinary practice.
  import { track } from '../lib/track.svelte';
  import { InkButton, PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import QuestionBody from '../lib/lesson/QuestionBody.svelte';
  import SnippetView from '../lib/lesson/SnippetView.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import { pickReviewQuestion, reviewPool } from '../lib/progress/engine';
  import { createContentLoader } from '../lib/content/loader';
  import { createProgressStore } from '../lib/store/db';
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

  async function init() {
    try {
      await progress.ensure();
      if (!progress.snapshot) throw new Error(progress.error ?? 'progress unavailable');
      session = [...progress.snapshot.reviews.due];
      await load(0);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }
  init();

  async function load(i: number) {
    index = i;
    current = null;
    const pack = progress.pack!;
    for (; session && index < session.length; index++) {
      const conceptId = session[index];
      const pool = reviewPool(pack, progress.snapshot!, conceptId);
      const q = pickReviewQuestion(pool, await store.questionStatus(pool.map((x) => x.id)));
      if (!q) continue;
      const lesson = pack.lessons.find((l) => l.questionIds.includes(q.id)) ?? pack.lessons.find((l) => l.conceptId === conceptId);
      current = {
        conceptId,
        title: pack.concepts.find((c) => c.id === conceptId)?.title ?? conceptId,
        question: q,
        attempt: new QuestionAttempt(q, store, undefined, { conceptId }),
        repo: q.codeRef ? await loader.loadRepo(track.current, q.codeRef.repoId) : undefined,
        snippet: lesson?.snippet,
      };
      return;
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

<TopBar><HeaderProgress /></TopBar>
<main>
  <h1 class="display">Review</h1>
  {#if error}
    <p role="alert" class="box">Could not start the review: {error}</p>
  {:else if !session}
    <p class="box">Loading…</p>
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
    <p class="kicker" data-testid="review-position">Review {index + 1} of {session.length} · {item.title}</p>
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
    {#if item.attempt.result}
      <div>
        <InkButton onclick={() => load(index + 1)}>{index + 1 < session.length ? 'Next review' : 'Finish'}</InkButton>
      </div>
    {/if}
  {:else}
    <p class="box">Loading…</p>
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
