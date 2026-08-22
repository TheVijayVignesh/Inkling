<script lang="ts">
  // Stage overview (#/stage?n=1..4): status, mastery, unlock requirements, the concepts measured in this stage,
  // its lessons and its exercises (grouped by repo). Everything is found by stage, so new content just appears.
  import { ComicBadge, InkButton, LockNote, PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import { questionAccess, stageOverview, stageRequirement, type StageConcept } from '../lib/progress/engine';
  import { RULES } from '../lib/progress/rules';
  import { STAGE_TITLES } from '../lib/home/model';
  import { TYPE_LABEL } from '../lib/content/labels';
  import { promptText } from '../lib/grading/graders';
  import { createProgressStore, type QuestionStatus } from '../lib/store/db';
  import { router } from '../lib/router.svelte';
  import BossList from '../lib/boss/BossList.svelte';
  import type { Stage } from '../lib/types';

  const store = createProgressStore();
  let status = $state<Record<string, QuestionStatus>>({});

  const n = $derived(([1, 2, 3, 4].includes(Number(router.query.n)) ? Number(router.query.n) : 0) as Stage | 0);
  progress.ensure();
  const snap = $derived(progress.snapshot);
  const pack = $derived(progress.pack);
  const ov = $derived(snap && pack && n ? stageOverview(pack, snap, n) : null);
  const prev = $derived(ov && n > 1 ? snap!.stages[n - 2] : null);

  // Saved status for every question (reloaded when the progress snapshot changes, e.g. after a reset).
  $effect(() => {
    if (!snap || !pack) return;
    store.questionStatus(pack.questions.map((q) => q.id)).then((s) => (status = s));
  });

  const solved = $derived(ov ? ov.questionIds.filter((id) => status[id]?.solved).length : 0);
  const pctText = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`);
  const threshold = `${Math.round(RULES.masteryThreshold * 100)}%`;
  const needs = (c: StageConcept) =>
    c.mastered
      ? null
      : c.questions < RULES.masteryMinQuestions || c.types < RULES.masteryMinTypes
        ? `needs ${threshold} over ${RULES.masteryMinQuestions}+ questions of ${RULES.masteryMinTypes}+ kinds (now ${c.questions} question${c.questions === 1 ? '' : 's'}, ${c.types} kind${c.types === 1 ? '' : 's'})`
        : `needs ${threshold} (now ${pctText(c.value)})`;
  const firstLine = (q: Parameters<typeof promptText>[0]) => {
    const t = promptText(q).split('\n')[0];
    return t.length > 140 ? `${t.slice(0, 137)}…` : t;
  };
</script>

<TopBar><HeaderProgress /></TopBar>
<main>
  {#if !n}
    <PaperPanel title="Stage not found" level={1}>
      <p class="prose">There is no such stage. <a href="#/">Back to the start page</a>.</p>
    </PaperPanel>
  {:else if progress.error && !snap}
    <p role="alert" class="box">Could not load progress: {progress.error}</p>
  {:else if !ov || !snap}
    <p class="box">Loading…</p>
  {:else}
    {@const st = ov.stage}
    <header class="head">
      <p class="kicker">Stage {n} of 4</p>
      <h1 class="display">{STAGE_TITLES[n]}</h1>
    </header>

    <PaperPanel title="Status" level={2} locked={!st.unlocked} data-testid="stage-status">
      <p class="row">
        {#if !st.unlocked}<span class="pill">Locked</span>
        {:else if st.clearedAt !== null}<ComicBadge>Cleared</ComicBadge>
        {:else}<ComicBadge tone="plain">Open</ComicBadge>{/if}
        {#if n < 4}
          <span>Mastery {pctText(st.mastery)}</span>
          <span>{solved} of {ov.questionIds.length} questions solved</span>
        {/if}
      </p>
      {#if !st.unlocked}
        <LockNote requirement={stageRequirement(n)} />
        {#if prev}
          <p class="prose">
            Unlocks when every concept practised in <a href="#/stage?n={n - 1}">Stage {n - 1}</a> reaches {threshold} on its Stage {n - 1}
            questions, with at least {RULES.masteryMinQuestions} different questions of {RULES.masteryMinTypes} or more kinds.
          </p>
          {#if prev.concepts.length}
            {@const done = prev.concepts.filter((c) => c.mastered || c.masteredAt !== null).length}
            <details class="needs-list">
              <summary>{done} of {prev.concepts.length} concepts done: see what each still needs</summary>
              <ul class="needs">
                {#each prev.concepts as c (c.id)}
                  <li>{c.title}: {c.mastered || c.masteredAt !== null ? 'done' : needs(c)}</li>
                {/each}
              </ul>
            </details>
          {/if}
        {/if}
        {#if ov.view === 'readonly'}
          <p class="prose">You can read this stage's questions now; answering opens with the stage.</p>
        {:else}
          <p class="prose">Its questions stay hidden until the stage before it opens.</p>
        {/if}
      {:else if n < 4}
        <p class="prose">
          {st.clearedAt !== null ? 'Cleared.' : `Clears when every concept below reaches ${threshold} on this stage's questions (at least ${RULES.masteryMinQuestions} questions of ${RULES.masteryMinTypes}+ kinds).`}
          Clearing it unlocks <a href="#/stage?n={n + 1}">Stage {n + 1}: {STAGE_TITLES[(n + 1) as Stage]}</a>.
        </p>
      {/if}
    </PaperPanel>

    {#if n === 4}
      <PaperPanel title="Boss fights" level={2} data-testid="stage-bosses">
        <p class="prose">A bug report about an unfamiliar codebase: locate the cause, trace the data flow, then explain and plan the fix.</p>
        {#if pack?.issues.length}
          <BossList issues={pack.issues} unlocked={st.unlocked} />
        {:else}
          <p class="prose">No bosses yet.</p>
        {/if}
      </PaperPanel>
    {/if}

    {#if st.concepts.length}
      <PaperPanel title="Concepts in this stage" level={2} data-testid="stage-concepts">
        <ul class="concepts">
          {#each st.concepts as c (c.id)}
            <li>
              <strong>{c.title}</strong>
              <span>Mastery {pctText(c.value)}</span>
              <span class="small">{c.answered} of {c.total} questions answered</span>
              {#if c.mastered}<ComicBadge>★ Mastered</ComicBadge>{:else}<span class="small">{needs(c)}</span>{/if}
            </li>
          {/each}
        </ul>
      </PaperPanel>
    {/if}

    {#if ov.lessons.length}
      <PaperPanel title="Lessons" level={2} data-testid="stage-lessons">
        <ul class="items">
          {#each ov.lessons as l (l.id)}
            {@const done = l.questionIds.filter((id) => status[id]?.solved).length}
            <li class:locked={l.lockedBy.length > 0}>
              <div class="item-text">
                <strong>{l.title}</strong>
                <span class="small">{done} of {l.questionIds.length} checks solved</span>
                {#if l.lockedBy.length}<LockNote requirement={`Master ${l.lockedBy.join(' and ')} at ${threshold}`} />{/if}
              </div>
              {#if ov.view !== 'hidden'}
                <InkButton variant={ov.view === 'open' ? 'primary' : 'secondary'} onclick={() => (location.hash = `#/lesson?id=${l.id}`)}>
                  {ov.view === 'open' && !l.lockedBy.length ? (done ? 'Continue lesson' : 'Start lesson') : 'Read lesson'}
                </InkButton>
              {/if}
            </li>
          {/each}
        </ul>
      </PaperPanel>
    {/if}

    {#each ov.exercises as ex (ex.repoId)}
      <PaperPanel title="Exercises · {ex.repoId}" level={2} data-testid="stage-exercises-{ex.repoId}">
        {#snippet actions()}
          {#if ov.view !== 'hidden'}<a class="study" href="#/ide?repo={ex.repoId}">Open in The Study</a>{/if}
        {/snippet}
        <ul class="items">
          {#each ex.questions as q (q.id)}
            {@const acc = questionAccess(snap, q)}
            <li class:locked={acc.kind !== 'open'}>
              <div class="item-text">
                <span class="meta">
                  <span class="kind">{TYPE_LABEL[q.type] ?? q.type}</span>
                  <span class="chip">Difficulty {q.difficulty}/5</span>
                  {#if status[q.id]?.solved}<ComicBadge>Solved</ComicBadge>{:else if status[q.id]}<span class="chip dashed">Tried</span>{/if}
                </span>
                {#if acc.kind === 'hidden'}
                  <LockNote requirement={acc.requirement} />
                {:else}
                  <span class="prose">{firstLine(q)}</span>
                {/if}
              </div>
              {#if acc.kind !== 'hidden'}
                <a class="go" href="#/ide?repo={ex.repoId}&q={q.id}">{acc.kind === 'open' ? 'Answer' : 'Read'}<span class="visually-hidden">: {firstLine(q)}</span></a>
              {/if}
            </li>
          {/each}
        </ul>
      </PaperPanel>
    {/each}

    {#if n < 4 && !ov.lessons.length && !ov.exercises.length}
      <PaperPanel title="Nothing here yet" level={2}>
        <p class="prose">No lessons or exercises for this stage yet.</p>
      </PaperPanel>
    {/if}

    <nav class="pager" aria-label="Stages">
      {#if n > 1}<a href="#/stage?n={n - 1}">← Stage {n - 1}: {STAGE_TITLES[(n - 1) as Stage]}</a>{:else}<span></span>{/if}
      <a href="#/">Start page</a>
      {#if n < 4}<a href="#/stage?n={n + 1}">Stage {n + 1}: {STAGE_TITLES[(n + 1) as Stage]} →</a>{:else}<span></span>{/if}
    </nav>
  {/if}
</main>

<style>
  main {
    max-width: 900px;
    margin: 0 auto;
    padding: 20px 16px 48px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .box {
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    padding: 8px 12px;
    margin: 0;
  }
  .head {
    align-self: flex-start;
    background: var(--panel);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    padding: 6px 14px;
  }
  .kicker {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
  h1 {
    margin: 0;
    font-size: 44px;
    line-height: 1.05;
  }
  p {
    margin: 0;
  }
  a {
    color: var(--ink);
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
  }
  .pill,
  .chip {
    font-size: 13px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 0 6px;
  }
  .pill {
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .chip.dashed {
    border-style: dashed;
  }
  .needs-list summary {
    cursor: pointer;
    font-weight: 700;
  }
  .needs {
    margin: 0;
    padding-left: 22px;
  }
  .concepts,
  .items {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .concepts li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 14px;
    padding: 8px 10px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }
  .items li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 10px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }
  .items li.locked {
    color: var(--ink);
    background: var(--locked);
    border-style: dashed;
  }
  .item-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .kind {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .small {
    font-size: 13px;
  }
  .study,
  .go {
    font-weight: 700;
    white-space: nowrap;
  }
  .pager {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 6px 12px;
  }
  @media (max-width: 560px) {
    .items li {
      flex-direction: column;
      align-items: flex-start;
    }
  }
</style>
