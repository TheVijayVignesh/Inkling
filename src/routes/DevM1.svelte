<script lang="ts">
  // Milestone 1 harness: proves content loads and attempts persist across reloads.
  // Unstyled on purpose; the Sunday Comics kit arrives in M2.
  import { createContentLoader } from '../lib/content/loader';
  import { createProgressStore, type StoredAttempt } from '../lib/store/db';
  import type { ContentPack, McqKey, Question, Repo } from '../lib/types';
  import { gradeMcq } from '../lib/grading/graders';

  const loader = createContentLoader();
  const store = createProgressStore();

  let pack = $state<ContentPack | null>(null);
  let repo = $state<Repo | null>(null);
  let error = $state<string | null>(null);
  let attempts = $state<StoredAttempt[]>([]);
  let total = $state(0);

  const mcq = $derived(pack?.questions.find((q) => q.type === 'mcq') ?? null);

  async function refresh() {
    [attempts, total] = await Promise.all([store.recentAttempts(10), store.countAttempts()]);
  }

  async function init() {
    try {
      pack = await loader.loadPack('js');
      if (pack.repoIds[0]) repo = await loader.loadRepo('js', pack.repoIds[0]);
      await refresh();
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }
  init();

  async function answer(q: Question, choice: number) {
    const correct = gradeMcq(q.answerKey as McqKey, choice).correct;
    await store.recordAttempt({
      questionId: q.id,
      answer: choice,
      score: correct ? 1 : 0,
      hintsUsed: 0,
      timeMs: 0,
      gradedBy: 'deterministic',
      ts: Date.now(),
    });
    await refresh();
  }
</script>

<main>
  <h1>Inkling — M1 harness (dev)</h1>

  {#if error}
    <p role="alert">Content error: {error}</p>
  {:else if !pack}
    <p>Loading…</p>
  {:else}
    <section aria-labelledby="pack-h">
      <h2 id="pack-h">Content pack: {pack.language}</h2>
      <p data-testid="pack-summary">
        {pack.concepts.length} concepts · {pack.lessons.length} lessons · {pack.questions.length} questions ·
        {pack.repoIds.length} repos
      </p>
      {#if repo}
        <p data-testid="repo-summary">
          Repo {repo.id}: {Object.keys(repo.files).length} file(s), {Object.keys(repo.symbolIndex.defs).length} indexed definition(s)
        </p>
      {/if}
    </section>

    {#if mcq}
      <section aria-labelledby="q-h">
        <h2 id="q-h">Sample question</h2>
        <p>{mcq.prompt}</p>
        {#each mcq.choices ?? [] as choice, i}
          <button type="button" onclick={() => answer(mcq, i)}>{choice}</button>
        {/each}
      </section>
    {/if}

    <section aria-labelledby="a-h">
      <h2 id="a-h">Stored attempts (<span data-testid="attempt-count">{total}</span>)</h2>
      <ol data-testid="attempt-list">
        {#each attempts as a (a.id)}
          <li>#{a.id} · {a.questionId} · answer {String(a.answer)} · score {a.score} · {new Date(a.ts).toLocaleTimeString()}</li>
        {/each}
      </ol>
    </section>
  {/if}
</main>

<style>
  main {
    font-family: system-ui, sans-serif;
    font-weight: 400;
    background: #fff;
    border: 2px solid #111;
    max-width: 48rem;
    margin: 2rem auto;
    padding: 0.5rem 1rem 1rem;
  }
  button {
    display: block;
    margin: 0.25rem 0;
  }
</style>
