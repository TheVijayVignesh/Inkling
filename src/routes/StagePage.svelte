<script lang="ts">
  // Stage overview (#/stage?n=1..4): status, mastery, unlock requirements, the concepts measured in this stage,
  // its lessons and its exercises (grouped by repo). Everything is found by stage, so new content just appears.
  import { ComicBadge, InkButton, LockNote, PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import { questionAccess, stageOverview, stageRequirement, type StageConcept, type StageOverview } from '../lib/progress/engine';
  import { RULES } from '../lib/progress/rules';
  import { STAGE_TITLES } from '../lib/home/model';
  import { TYPE_LABEL } from '../lib/content/labels';
  import { promptText } from '../lib/grading/graders';
  import { createProgressStore, type QuestionStatus } from '../lib/store/db';
  import { router } from '../lib/router.svelte';
  import BossList from '../lib/boss/BossList.svelte';
  import { bestStars, checkpointQuestions } from '../lib/progress/checkpoint';
  import { track } from '../lib/track.svelte';
  import type { Stage } from '../lib/types';

  const store = createProgressStore();
  let status = $state<Record<string, QuestionStatus>>({});
  let stars = $state<Record<number, number>>({});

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
    store.allEvents().then((e) => (stars = bestStars(e, track.current)));
  });

  // Stage 1 (M10): one list grouped by chapter (a single group for packs without chapters); one row per concept.
  type Row = StageOverview['lessons'][number] & { c?: StageConcept; chapter?: number };
  const groups = $derived.by(() => {
    if (!ov || !pack || n !== 1) return [];
    const rows: Row[] = ov.lessons.map((l) => ({
      ...l,
      c: ov.stage.concepts.find((c) => c.id === l.conceptId),
      chapter: pack.concepts.find((c) => c.id === l.conceptId)?.chapter,
    }));
    const chs = (pack.chapters ?? []).filter((h) => h.stage === 1);
    if (!chs.length) return [{ n: null, title: 'All concepts', rows, checks: 0 }];
    return chs.map((h) => ({ n: h.n, title: h.title, rows: rows.filter((r) => r.chapter === h.n), checks: checkpointQuestions(pack, h.n).length }));
  });
  const nextId = $derived(groups.flatMap((g) => g.rows).find((r) => !r.c?.mastered && !r.lockedBy.length)?.id);
  const openCh = $derived(
    router.query.ch !== undefined ? Number(router.query.ch) : (groups.find((g) => g.rows.some((r) => r.id === nextId))?.n ?? groups[0]?.n),
  );
  const rowState = (r: Row) =>
    r.c?.mastered ? { icon: '✓', word: 'Mastered', cls: 'done' }
    : r.lockedBy.length ? { icon: '', word: 'Locked', cls: 'locked' }
    : r.c?.answered ? { icon: '', word: 'In progress', cls: 'half' }
    : r.id === nextId ? { icon: '▶', word: 'Up next', cls: 'next' }
    : { icon: '', word: 'Not started', cls: '' };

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

    {#if n === 1 && groups.length}
      <div class="chapters" data-testid="stage-lessons">
        {#each groups as g (g.n)}
          {@const m = g.rows.filter((r) => r.c?.mastered).length}
          <details class="acc" open={g.n === openCh} data-testid="chapter-{g.n ?? 'all'}">
            <summary>
              {#if g.n !== null}<span class="num display" aria-hidden="true">{g.n}</span>{/if}
              <span class="acc-title display">{g.n !== null ? `Chapter ${g.n}: ` : ''}{g.title}</span>
              <span class="bar" aria-hidden="true"><i style:width="{g.rows.length ? (m / g.rows.length) * 100 : 0}%"></i></span>
              <span class="small">{m} of {g.rows.length} mastered{#if stars[g.n ?? -1]} · {'★'.repeat(stars[g.n ?? -1])}{/if}</span>
            </summary>
            <ul class="rows">
              {#each g.rows as r (r.id)}
                {@const rs = rowState(r)}
                {@const done = r.questionIds.filter((id) => status[id]?.solved).length}
                <li class="crow {rs.cls}">
                  <span class="st" aria-hidden="true">{rs.icon}</span>
                  <span class="ctitle">
                    <strong>{r.title}</strong>
                    <span class="small">{rs.word} · {done} of {r.questionIds.length} checks solved{#if r.c && !r.c.mastered && r.c.answered} · {needs(r.c)}{/if}</span>
                    {#if r.lockedBy.length}<LockNote requirement={`Master ${r.lockedBy.join(' and ')} at ${threshold}`} />{/if}
                  </span>
                  <span class="pips" aria-hidden="true">{#each r.questionIds as id (id)}<i class:on={status[id]?.solved}></i>{/each}</span>
                  <span class="pct">{pctText(r.c?.value ?? null)}</span>
                  {#if ov.view !== 'hidden'}
                    <a class="act" class:primary={rs.cls === 'next' || rs.cls === 'half'} href="#/lesson?id={r.id}">
                      {ov.view !== 'open' || r.lockedBy.length ? 'Read' : r.c?.mastered ? 'Review' : r.c?.answered || done ? 'Continue' : 'Start'}<span class="visually-hidden">: {r.title}</span>
                    </a>
                  {/if}
                </li>
              {/each}
              {#if g.n !== null && g.checks}
                <li class="crow">
                  <span class="st" aria-hidden="true">★</span>
                  <span class="ctitle">
                    <strong>Chapter checkpoint</strong>
                    <span class="small">{g.checks} mixed checks · {stars[g.n] ? `best ${'★'.repeat(stars[g.n])}` : 'earns up to three stars'}{#if g.rows.some((r) => r.lockedBy.length)} · opens when every lesson in the chapter is open{/if}</span>
                  </span>
                  <span></span><span></span>
                  {#if ov.view === 'open' && !g.rows.some((r) => r.lockedBy.length)}<a class="act" href="#/checkpoint?ch={g.n}">Try<span class="visually-hidden">: Chapter {g.n} checkpoint</span></a>{/if}
                </li>
              {/if}
            </ul>
          </details>
        {/each}
      </div>
    {:else}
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
  .chapters {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .acc {
    background: var(--panel);
    border: 3px solid var(--line);
    border-radius: var(--radius);
    box-shadow: 3px 3px 0 var(--line);
  }
  .acc summary {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) 140px auto;
    gap: 12px;
    align-items: center;
    padding: 10px 12px;
    cursor: pointer;
  }
  .num {
    width: 34px;
    height: 34px;
    display: grid;
    place-items: center;
    font-size: 22px;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border-thin) solid var(--line);
    border-radius: 50%;
  }
  .acc-title {
    font-size: 21px;
  }
  .bar {
    height: 12px;
    border: var(--border-thin) solid var(--line);
    border-radius: 3px;
    overflow: hidden;
  }
  .bar i {
    display: block;
    height: 100%;
    background: var(--reward);
  }
  .rows {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .crow {
    display: grid;
    grid-template-columns: 26px minmax(0, 1fr) auto 48px auto;
    gap: 12px;
    align-items: center;
    padding: 8px 12px;
    border-top: var(--border-thin) solid var(--locked);
  }
  .crow.next {
    background: var(--blank);
  }
  .crow.locked {
    background: var(--locked);
  }
  .ctitle {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .st {
    width: 22px;
    height: 22px;
    display: grid;
    place-items: center;
    font-size: 12px;
    border: var(--border-thin) solid var(--line);
    border-radius: 50%;
  }
  .done .st {
    color: var(--on-fill);
    background: var(--reward);
  }
  .half .st {
    background: linear-gradient(90deg, var(--reward) 50%, var(--panel) 50%);
  }
  .pips {
    display: flex;
    gap: 3px;
  }
  .pips i {
    width: 11px;
    height: 11px;
    border: var(--border-thin) solid var(--line);
    border-radius: 2px;
  }
  .pips i.on {
    background: var(--reward);
  }
  .pct {
    font-size: 13px;
    text-align: right;
  }
  .act {
    font-size: 14px;
    font-weight: 700;
    text-decoration: none;
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    box-shadow: 2px 2px 0 var(--line);
    padding: 3px 10px;
  }
  .act.primary {
    background: var(--reward);
  }
  @media (max-width: 700px) {
    .acc summary {
      grid-template-columns: auto minmax(0, 1fr) auto;
    }
    .acc summary .bar,
    .crow .pips,
    .crow .pct {
      display: none;
    }
    .crow {
      grid-template-columns: 26px minmax(0, 1fr) auto;
    }
  }
  @media (max-width: 560px) {
    .items li {
      flex-direction: column;
      align-items: flex-start;
    }
  }
</style>
