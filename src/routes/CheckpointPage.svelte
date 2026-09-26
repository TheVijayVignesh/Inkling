<script lang="ts">
  // Chapter checkpoint (#/checkpoint?ch=N, M10): five mixed checks from one Stage 1 chapter; first tries decide the
  // stars. Answers count like any other answer.
  import { InkButton, PaperPanel, ComicBadge } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import QuestionBody from '../lib/lesson/QuestionBody.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import { createProgressStore } from '../lib/store/db';
  import { QuestionAttempt } from '../lib/grading/attempt.svelte';
  import { checkpointId, checkpointQuestions, starsFor } from '../lib/progress/checkpoint';
  import { router } from '../lib/router.svelte';
  import { track } from '../lib/track.svelte';

  const store = createProgressStore();
  const ch = Number(router.query.ch);
  let attempts = $state<QuestionAttempt[]>([]);
  let snippets = $state<(string | undefined)[]>([]);
  let title = $state('');
  let ready = $state(false);
  let error = $state<string | null>(null);
  // First result of each question decides the stars; retries are allowed but don't change them.
  let first = $state<(boolean | null)[]>([]);
  let saved = $state<number | null>(null);

  async function init() {
    try {
      await progress.ensure();
      const pack = progress.pack;
      if (!pack) throw new Error(progress.error ?? 'content unavailable');
      title = pack.chapters?.find((h) => h.stage === 1 && h.n === ch)?.title ?? '';
      const qs = checkpointQuestions(pack, ch);
      attempts = qs.map((q) => new QuestionAttempt(q, store));
      snippets = qs.map((q) => pack.lessons.find((l) => l.questionIds.includes(q.id))?.snippet);
      first = qs.map(() => null);
      ready = true;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }
  init();

  const right = $derived(first.filter((x) => x === true).length);
  const done = $derived(first.length > 0 && first.every((x) => x !== null));

  async function finish() {
    const stars = starsFor(right, first.length);
    await store.recordEvent({ kind: 'checkpoint', questionId: checkpointId(track.current, ch), stars, right, of: first.length, ts: Date.now() });
    saved = stars;
  }
</script>

<TopBar><HeaderProgress /></TopBar>
<main>
  <p class="kicker">Stage 1 · Chapter {ch} checkpoint</p>
  <h1 class="display">{title || 'Checkpoint'}</h1>
  {#if error}
    <p role="alert" class="box">Could not load the checkpoint: {error}</p>
  {:else if !ready}
    <p class="box" role="status">Loading…</p>
  {:else if !attempts.length}
    <PaperPanel title="No checkpoint here" level={2}>
      <p class="prose">This chapter has no checks that can be answered here. <a href="#/stage?n=1">Back to Stage 1</a></p>
    </PaperPanel>
  {:else}
    <p class="prose note">{attempts.length} mixed checks. Your first answer to each decides the stars: all right earns three.</p>
    {#each attempts as a, i (a.question.id)}
      <PaperPanel title="Check {i + 1} of {attempts.length}" level={2} data-testid="checkpoint-q{i + 1}">
        <QuestionBody attempt={a} lessonSnippet={snippets[i]} showLessonSnippet ongraded={(ok) => first[i] ??= ok} />
      </PaperPanel>
    {/each}
    <PaperPanel title="Result" level={2} data-testid="checkpoint-result">
      {#if saved !== null}
        <p><ComicBadge tone="reward">{'★'.repeat(saved) || 'No stars'}</ComicBadge> {right} of {first.length} right first time.</p>
        <p class="prose"><a href="#/stage?n=1&ch={ch}">Back to the chapter</a></p>
      {:else if done}
        <p class="prose">{right} of {first.length} right first time.</p>
        <InkButton onclick={finish}>Finish checkpoint</InkButton>
      {:else}
        <p class="prose">{first.filter((x) => x !== null).length} of {first.length} answered.</p>
      {/if}
    </PaperPanel>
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
  }
  .kicker,
  .note,
  p {
    margin: 0;
  }
  .kicker {
    color: var(--muted);
    align-self: flex-start;
    background: var(--panel);
    padding: 0 6px;
  }
  .note {
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    padding: 6px 10px;
  }
  .box {
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    padding: 8px 12px;
  }
  a {
    color: var(--ink);
  }
</style>
