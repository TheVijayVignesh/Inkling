<script lang="ts">
  // Stage overview (#/stage?n=1..4): status, mastery, unlock requirements, the concepts measured in this stage,
  // its lessons and its exercises (grouped by repo). Everything is found by stage, so new content just appears.
  import { ComicBadge, InkButton, LockNote, PaperPanel } from '../lib/ui';
  import InlineText from '../lib/lesson/InlineText.svelte';
  import TopBar from '../lib/ui/TopBar.svelte';
  import TourButton from '../lib/tour/TourButton.svelte';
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
  import { track, TRACK_LABELS } from '../lib/track.svelte';
  import { partsDone } from '../lib/lesson/stepProgress';
  import type { Language, Stage } from '../lib/types';

  const store = createProgressStore();
  let status = $state<Record<string, QuestionStatus>>({});
  let stars = $state<Record<number, number>>({});
  /** Saved status and stars have been read; until then the counts would show zeros and the wrong Start/Continue. */
  let loaded = $state(false);

  const n = $derived(([1, 2, 3, 4].includes(Number(router.query.n)) ? Number(router.query.n) : 0) as Stage | 0);
  progress.ensure();
  const snap = $derived(progress.snapshot);
  const pack = $derived(progress.pack);
  const ov = $derived(snap && pack && n ? stageOverview(pack, snap, n) : null);
  const prev = $derived(ov && n > 1 ? snap!.stages[n - 2] : null);

  // Saved status for every question (reloaded when the progress snapshot changes, e.g. after a reset).
  $effect(() => {
    if (!snap || !pack) return;
    Promise.all([store.questionStatus(pack.questions.map((q) => q.id)), store.allEvents()])
      .then(([s, e]) => {
        status = s;
        stars = bestStars(e, track.current);
      })
      .catch((e) => console.error('Could not read saved answers:', e))
      .finally(() => (loaded = true));
  });
  // Lesson parts done come from localStorage, so they are known at once.
  const parts = $derived.by(() => {
    void snap;
    return pack ? partsDone([...pack.lessons.map((l) => l.id), ...(pack.primer ? [pack.primer.id] : [])]) : {};
  });
  $effect(() => {
    if (progress.error) console.error('Could not load progress:', progress.error);
  });

  // Stage 1 (M10): one list grouped by chapter (a single group for packs without chapters); one row per concept.
  type Row = StageOverview['lessons'][number] & { c?: StageConcept; chapter?: number; steps: number };
  const groups = $derived.by(() => {
    if (!ov || !pack || n !== 1) return [];
    const rows: Row[] = ov.lessons.map((l) => ({
      ...l,
      c: ov.stage.concepts.find((c) => c.id === l.conceptId),
      chapter: pack.concepts.find((c) => c.id === l.conceptId)?.chapter,
      steps: pack.lessons.find((x) => x.id === l.id)?.steps?.length ?? 0,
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
  const needsText = (x: { language: Language; upTo: number }) =>
    `${TRACK_LABELS[x.language]} ${x.upTo === 0 ? 'Chapter 0' : `Chapters 0–${x.upTo}`}`;
  const pctText = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`);
  /** Mastery %, shown once there is enough evidence for it to mean something (one right answer is not "100%"). */
  const shownPct = (c: Pick<StageConcept, 'mastered' | 'questions' | 'value' | 'minQuestions'>) =>
    c.mastered || c.questions >= c.minQuestions ? pctText(c.value) : '—';
  const threshold = `${Math.round(RULES.masteryThreshold * 100)}%`;
  const needs = (c: StageConcept) =>
    c.mastered
      ? null
      : c.questions < c.minQuestions || c.types < c.minTypes
        ? `needs ${threshold} over ${c.minQuestions < RULES.masteryMinQuestions ? `all ${c.minQuestions}` : `${c.minQuestions}+`} question${c.minQuestions === 1 ? '' : 's'}${c.minTypes > 1 ? ` of ${c.minTypes}+ kinds` : ''} (now ${c.questions} question${c.questions === 1 ? '' : 's'}, ${c.types} kind${c.types === 1 ? '' : 's'})`
        : `needs ${threshold} (now ${pctText(c.value)})`;
  const firstLine = (q: Parameters<typeof promptText>[0]) => {
    const t = promptText(q).split('\n')[0];
    if (t.length <= 140) return t;
    const cut = t.slice(0, 137);
    // Keep an open `code span` closed so the rest of the row doesn't turn into code.
    return `${cut}${cut.split('`').length % 2 === 0 ? '`' : ''}…`;
  };
  /** The same line for screen-reader labels, without the code markers. */
  const plainLine = (q: Parameters<typeof promptText>[0]) => firstLine(q).replaceAll('`', '');
</script>

<TopBar><HeaderProgress /></TopBar>
<main>
  {#if !n}
    <PaperPanel title="Stage not found" level={1}>
      <p class="prose">There is no such stage. <a href="#/">Back to the start page</a>.</p>
    </PaperPanel>
  {:else if progress.error && !snap}
    <div role="alert" class="box" data-testid="load-error">
      <p>Couldn't load your progress. Check your connection and try again; if it keeps happening, reload the page.</p>
      <div class="box-actions">
        <InkButton variant="secondary" size="sm" onclick={() => void progress.refresh()}>Retry</InkButton>
        <a href="#/">Back to the start page</a>
      </div>
    </div>
  {:else if !ov || !snap || !loaded}
    <p class="box" role="status">Loading…</p>
  {:else}
    {@const st = ov.stage}
    <header class="head" data-tour="stage-head">
      <p class="kicker">Stage {n} of 4</p>
      <h1 class="display">{STAGE_TITLES[n]}</h1>
      <TourButton />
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
            questions, with {RULES.masteryMinQuestions} different questions of {RULES.masteryMinTypes} kinds, or fewer when a concept has fewer to ask.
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
          {st.clearedAt !== null ? 'Cleared.' : `Clears when every concept below reaches ${threshold} on this stage's questions (${RULES.masteryMinQuestions} different questions of ${RULES.masteryMinTypes} kinds, or fewer when a concept has fewer to ask).`}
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
          {@const h = pack?.chapters?.find((x) => x.stage === 1 && x.n === g.n)}
          <details class="acc" open={g.n === openCh} data-testid="chapter-{g.n ?? 'all'}">
            <summary>
              {#if g.n !== null}<span class="num display" aria-hidden="true">{g.n}</span>{/if}
              <span class="acc-title display">{g.n !== null ? `Chapter ${g.n}: ` : ''}{g.title}</span>
              <span class="bar" aria-hidden="true"><i style:width="{g.rows.length ? (m / g.rows.length) * 100 : 0}%"></i></span>
              <span class="small">{m} of {g.rows.length} mastered{#if stars[g.n ?? -1]} · {'★'.repeat(stars[g.n ?? -1])}{/if}</span>
            </summary>
            {#if h?.needs}
              <p class="prose do-first" data-testid="chapter-needs-{g.n}">
                Do first: <a href="#/stage?n=1&ch={h.needs.upTo}" onclick={() => track.set(h.needs!.language)}>{needsText(h.needs)}</a>.
                This chapter uses what they teach (suggested, nothing is locked).
              </p>
            {/if}
            <ul class="rows">
              {#if g.n === 0 && pack?.primer}
                {@const pr = pack.primer}
                {@const read = parts[pr.id] ?? 0}
                <li class="crow {read >= pr.steps.length ? 'done' : read ? 'half' : 'next'}" data-testid="primer-row">
                  <span class="st" aria-hidden="true">{read >= pr.steps.length ? '✓' : '▶'}</span>
                  <span class="ctitle">
                    <strong>Start here: {pr.title}</strong>
                    <span class="small">Reading, about {pr.minutes} minutes · {read} of {pr.steps.length} parts done · self-checks, not scored</span>
                  </span>
                  <span></span><span></span>
                  <a class="act" class:primary={read < pr.steps.length} href="#/primer?track={track.current}">{read >= pr.steps.length ? 'Reread' : read ? 'Continue' : 'Start'}<span class="visually-hidden">: {pr.title}</span></a>
                </li>
              {/if}
              {#each g.rows as r (r.id)}
                {@const rs = rowState(r)}
                {@const done = r.questionIds.filter((id) => status[id]?.solved).length}
                <li class="crow {rs.cls}">
                  <span class="st" aria-hidden="true">{rs.icon}</span>
                  <span class="ctitle">
                    <strong>{r.title}</strong>
                    <span class="small">{rs.word}{#if parts[r.id] && !r.c?.mastered} · {parts[r.id]} of {r.steps} lesson parts done{/if} · {done} of {r.questionIds.length} checks solved{#if r.c && !r.c.mastered && r.c.answered} · {needs(r.c)}{/if}</span>
                    {#if r.lockedBy.length}<LockNote requirement={`Master ${r.lockedBy.join(' and ')} at ${threshold}`} />{/if}
                  </span>
                  <!-- Checks solved, filled from the left (which check you solved doesn't matter here). -->
                  <span class="meter" title="{done} of {r.questionIds.length} checks solved">
                    <span class="m-label">Checks</span>
                    <span class="pips" aria-hidden="true">{#each r.questionIds as id, k (id)}<i class:on={k < done}></i>{/each}</span>
                    <span class="m-val">{done}/{r.questionIds.length}</span>
                  </span>
                  <span class="pct">{r.c ? shownPct(r.c) : '—'}</span>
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
    <!-- Stages 2–3 (M10): the same row format as Stage 1, grouped by what you practise on. -->
    {#if st.concepts.length}
      {@const m = st.concepts.filter((c) => c.mastered).length}
      <details class="acc" data-testid="stage-concepts">
        <summary>
          <span class="num display" aria-hidden="true">★</span>
          <span class="acc-title display">Concepts measured here</span>
          <span class="bar" aria-hidden="true"><i style:width="{(m / st.concepts.length) * 100}%"></i></span>
          <span class="small">{m} of {st.concepts.length} mastered</span>
        </summary>
        <ul class="rows">
          {#each st.concepts as c (c.id)}
            <li class="crow {c.mastered ? 'done' : c.answered ? 'half' : ''}">
              <span class="st" aria-hidden="true">{c.mastered ? '✓' : ''}</span>
              <span class="ctitle">
                <strong>{c.title}</strong>
                <span class="small">{c.mastered ? 'Mastered' : c.answered ? 'In progress' : 'Not started'} · {c.answered} of {c.total} questions answered{#if !c.mastered && c.answered} · {needs(c)}{/if}</span>
              </span>
              <span></span>
              <span class="pct">{shownPct(c)}</span>
              <span></span>
            </li>
          {/each}
        </ul>
      </details>
    {/if}
    {/if}

    {#each ov.exercises as ex, ei (ex.repoId)}
      {@const solvedN = ex.questions.filter((q) => status[q.id]?.solved).length}
      <details class="acc" open data-testid="stage-exercises-{ex.repoId}">
        <summary>
          <span class="num display" aria-hidden="true">{ei + 1}</span>
          <span class="acc-title display">Exercises · {ex.repoId}</span>
          <span class="bar" aria-hidden="true"><i style:width="{(solvedN / ex.questions.length) * 100}%"></i></span>
          <span class="small">{solvedN} of {ex.questions.length} solved</span>
        </summary>
        {#if ov.view !== 'hidden'}<p class="study-row"><a class="act" href="#/ide?repo={ex.repoId}">Open in The Study</a></p>{/if}
        <ul class="rows">
          {#each ex.questions as q (q.id)}
            {@const acc = questionAccess(snap, q)}
            {@const solved = !!status[q.id]?.solved}
            <li class="crow {solved ? 'done' : status[q.id] ? 'half' : acc.kind !== 'open' ? 'locked' : ''}">
              <span class="st" aria-hidden="true">{solved ? '✓' : ''}</span>
              <span class="ctitle">
                <strong>{TYPE_LABEL[q.type] ?? q.type}</strong>
                {#if acc.kind === 'hidden'}
                  <LockNote requirement={acc.requirement} />
                {:else}
                  <span class="small prose"><InlineText text={firstLine(q)} /></span>
                  {#if acc.kind === 'readonly'}<span class="small">Read only for now</span>{/if}
                {/if}
              </span>
              <span class="meter" title="Difficulty {q.difficulty} of 5">
                <span class="m-label">Difficulty</span>
                <span class="pips" aria-hidden="true">{#each [1, 2, 3, 4, 5] as d (d)}<i class:on={d <= q.difficulty}></i>{/each}</span>
                <span class="m-val">{q.difficulty}/5</span>
              </span>
              <span class="pct">{solved ? 'Solved' : status[q.id] ? 'Tried' : ''}</span>
              {#if acc.kind !== 'hidden'}
                <a class="act" class:primary={acc.kind === 'open' && !solved} href="#/ide?repo={ex.repoId}&q={q.id}">{acc.kind === 'open' ? 'Answer' : 'Read'}<span class="visually-hidden">: {plainLine(q)}</span></a>
              {:else}<span></span>{/if}
            </li>
          {/each}
        </ul>
      </details>
    {/each}

    {#if n < 4 && !ov.lessons.length && !ov.exercises.length}
      <PaperPanel title="Nothing here yet" level={2}>
        <p class="prose">No lessons or exercises for this stage yet.</p>
      </PaperPanel>
    {/if}

    <nav class="pager" aria-label="Stages">
      {#if n > 1}<a href="#/stage?n={n - 1}">← Stage {n - 1}: {STAGE_TITLES[(n - 1) as Stage]}</a>{:else}<span></span>{/if}
      <a href="#/track?track={track.current}">{TRACK_LABELS[track.current]} home</a>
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
  .box-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 16px;
    margin-top: 8px;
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
  .items {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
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
  .do-first {
    margin: 4px 0 8px;
    font-size: 15px;
  }
  .acc {
    background: var(--panel);
    border: 3px solid var(--line);
    border-radius: var(--radius);
    box-shadow: 3px 3px 0 var(--line);
  }
  .study-row {
    margin: 0;
    padding: 0 12px 10px;
  }
  .crow.done strong,
  .crow.half strong {
    color: var(--ink);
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
  .meter {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    white-space: nowrap;
  }
  .m-val {
    min-width: 2.2em;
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
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 36px;
    font-size: 14px;
    font-weight: 700;
    text-decoration: none;
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    box-shadow: 2px 2px 0 var(--line);
    padding: 4px 12px;
    transition:
      transform var(--press-ms) ease-out,
      box-shadow var(--press-ms) ease-out;
  }
  .act:hover {
    transform: translate(-1px, -1px);
    box-shadow: 3px 3px 0 var(--line);
  }
  .act:active {
    transform: translate(1px, 1px);
    box-shadow: 0 0 0 var(--line);
  }
  .act.primary {
    background: var(--reward);
  }
  @media (max-width: 700px) {
    .acc summary {
      grid-template-columns: auto minmax(0, 1fr) auto;
    }
    .acc summary .bar,
    .crow .meter,
    .crow .pct {
      display: none;
    }
    .crow {
      grid-template-columns: 26px minmax(0, 1fr) auto;
    }
  }
</style>
