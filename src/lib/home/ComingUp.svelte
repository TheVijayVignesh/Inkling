<script lang="ts">
  // "Coming up": Stages 2 to 4 in one panel, each a comic-captioned section: what it is, its repos or bosses. A stage that
  // is open is actionable (repos link to The Study with their answered count, and list their questions; bosses link to the
  // fight). A stage that is not says in one line what opens it.
  import { Icon } from '../ui';
  import InlineText from '../lesson/InlineText.svelte';
  import { promptText } from '../grading/graders';
  import { questionAccess, stageRequirement, type ProgressSnapshot, type StageConcept, type StageOverview } from '../progress/engine';
  import { RULES } from '../progress/rules';
  import { bestRank } from '../boss/engine';
  import { TYPE_LABEL } from '../content/labels';
  import type { QuestionStatus, StoredBossRun } from '../store/db';
  import { STAGE_BLURBS, STAGE_TITLES, firstSentence, repoName } from './model';
  import type { ContentPack, Stage } from '../types';

  interface Props {
    pack: ContentPack;
    snap: ProgressSnapshot;
    /** Overviews of Stages 1 to 4, in order. */
    ovs: StageOverview[];
    status: Record<string, QuestionStatus>;
    runs: Record<string, StoredBossRun[]>;
  }
  let { pack, snap, ovs, status, runs }: Props = $props();

  const threshold = `${Math.round(RULES.masteryThreshold * 100)}%`;
  const pctText = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`);
  const needs = (c: StageConcept) =>
    c.mastered
      ? null
      : c.questions < c.minQuestions || c.types < c.minTypes
        ? `needs ${threshold} over ${c.minQuestions < RULES.masteryMinQuestions ? `all ${c.minQuestions}` : `${c.minQuestions}+`} question${c.minQuestions === 1 ? '' : 's'}${c.minTypes > 1 ? ` of ${c.minTypes}+ kinds` : ''} (now ${c.questions} question${c.questions === 1 ? '' : 's'}, ${c.types} kind${c.types === 1 ? '' : 's'})`
        : `needs ${threshold} (now ${pctText(c.value)})`;

  const sections = $derived(
    ([2, 3, 4] as const).map((n) => {
      const ov = ovs[n - 1];
      const prev = snap.stages[n - 2];
      const solved = ov.questionIds.filter((id) => status[id]?.solved).length;
      const count = n === 4 ? `${pack.issues.length} boss${pack.issues.length === 1 ? '' : 'es'}` : `${ov.exercises.length} ${n === 2 ? 'file' : 'repo'}${ov.exercises.length === 1 ? '' : 's'} · ${ov.questionIds.length} questions`;
      return { n, ov, prev, solved, count };
    }),
  );
  const firstLine = (q: Parameters<typeof promptText>[0]) => {
    const t = promptText(q).split('\n')[0];
    if (t.length <= 140) return t;
    const cut = t.slice(0, 137);
    // Keep an open `code span` closed so the rest of the row doesn't turn into code.
    return `${cut}${cut.split('`').length % 2 === 0 ? '`' : ''}…`;
  };
  const icon = { 2: 'file', 3: 'folder', 4: 'burst' } as const;

  // A repo's questions open under it, one at a time or several: the row widens to the full line.
  let shown = $state<Record<string, boolean>>({});
</script>

<section class="panel coming" data-tour="track-coming" aria-labelledby="coming-h">
  <h2 class="display" id="coming-h">Coming up</h2>
  {#each sections as { n, ov, prev, solved, count } (n)}
    {@const st = ov.stage}
    <section class="sect" class:boss={n === 4} id="stage{n}" data-testid={n === 4 ? 'boss-gallery' : `section-${n}`} data-tour={n === 4 ? 'track-bosses' : undefined} aria-labelledby="sect-{n}-h">
      <div class="row head">
        <h3 class="cap" class:boss={n === 4} id="sect-{n}-h"><Icon name={icon[n]} size={20} />Stage {n} · {STAGE_TITLES[n]}</h3>
        <span class="meta muted">
          {count}{#if st.unlocked && n < 4} · {solved} of {ov.questionIds.length} solved{/if}{#if st.unlocked && st.clearedAt !== null && n < 4} · Cleared{/if}
        </span>
      </div>
      <p class="desc muted">{STAGE_BLURBS[n]}</p>

      {#if !st.unlocked}
        <p class="lock" data-testid="lock-{n}">
          Locked: {stageRequirement(n)}{#if ov.view === 'readonly'}. Questions are read-only until then.{/if}
        </p>
        {#if prev?.concepts.length}
          {@const done = prev.concepts.filter((c) => c.mastered || c.masteredAt !== null).length}
          <details class="needs-list">
            <summary>{done} of {prev.concepts.length} Stage {n - 1} concepts done: see what each still needs</summary>
            <ul class="needs">
              {#each prev.concepts as c (c.id)}
                <li>{c.title}: {c.mastered || c.masteredAt !== null ? 'done' : needs(c)}</li>
              {/each}
            </ul>
          </details>
        {/if}
      {/if}

      {#if n === 4}
        {#if pack.issues.length}
          <ul>
            {#each pack.issues as b (b.id)}
              {@const mine = runs[b.id] ?? []}
              {@const active = mine.some((r) => r.endedAt === null)}
              {@const rank = bestRank(mine, b)}
              <li data-testid="boss-{b.id}">
                <Icon name="burst" size={16} />
                <span class="bn">{b.title}</span>
                {#if rank}<span class="muted rank">Best rank {rank}</span>{/if}
                {#if st.unlocked}<a class="btn sm go" href="#/boss?id={b.id}">{active ? 'Continue fight' : mine.length ? 'Fight again' : 'Fight'}<span class="visually-hidden">: {b.title}</span></a>{/if}
              </li>
            {/each}
          </ul>
        {:else}
          <p class="muted small">No bosses yet.</p>
        {/if}
      {:else}
        <ul>
          {#each ov.exercises as ex (ex.repoId)}
            {@const answered = ex.questions.filter((q) => status[q.id]).length}
            {@const solvedN = ex.questions.filter((q) => status[q.id]?.solved).length}
            <li class:wide={shown[ex.repoId]} data-testid="repo-{ex.repoId}">
              {#if ov.view !== 'hidden'}
                <a class="rn" href="#/ide?repo={ex.repoId}" aria-label="Open {repoName(ex.repoId)} in The Study">{repoName(ex.repoId)}</a>
              {:else}<b class="rn">{repoName(ex.repoId)}</b>{/if}
              <span class="about">{firstSentence(pack.briefings?.[ex.repoId]?.about)}</span>
              {#if ov.view !== 'hidden'}
                <span class="cnt muted" title="{solvedN} solved, {answered} answered of {ex.questions.length}">{answered}/{ex.questions.length}<span class="visually-hidden"> questions answered</span></span>
                <button type="button" class="more" aria-expanded={!!shown[ex.repoId]} aria-label="Questions in {repoName(ex.repoId)}" onclick={() => (shown[ex.repoId] = !shown[ex.repoId])}>
                  <Icon name="chevron" size={14} />
                </button>
              {/if}
              {#if shown[ex.repoId]}
                <ul class="qs">
                  {#each ex.questions as q (q.id)}
                    {@const acc = questionAccess(snap, q)}
                    {@const done = !!status[q.id]?.solved}
                    <li>
                      <span class="qt">{TYPE_LABEL[q.type] ?? q.type}</span>
                      {#if acc.kind === 'hidden'}
                        <span class="muted">Locked: {acc.requirement}</span>
                      {:else}
                        <span class="prose qline"><InlineText text={firstLine(q)} /></span>
                        <span class="muted qs-state">{done ? 'Solved' : status[q.id] ? 'Tried' : acc.kind === 'readonly' ? 'Read only for now' : ''}</span>
                        <a class="btn sm" class:go={acc.kind === 'open' && !done} href="#/ide?repo={ex.repoId}&q={q.id}">{acc.kind === 'open' ? 'Answer' : 'Read'}<span class="visually-hidden">: {firstLine(q).replaceAll('`', '')}</span></a>
                      {/if}
                    </li>
                  {/each}
                </ul>
              {/if}
            </li>
          {/each}
        </ul>
        {#if !ov.exercises.length}<p class="muted small">Nothing here yet.</p>{/if}
      {/if}
    </section>
  {/each}
</section>

<style>
  .coming {
    padding-top: 14px;
  }
  .sect {
    display: block;
    padding: 16px 0;
    position: relative;
    scroll-margin-top: 16px;
  }
  .sect + .sect::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 1px;
    background: var(--hair);
  }
  .row.head {
    justify-content: flex-start;
  }
  .cap {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    background: var(--reward);
    color: #111;
    border: var(--border-thin) solid #111;
    box-shadow: 3px 3px 0 var(--hair);
    padding: 1px 12px 0 8px;
    font-family: var(--font-display);
    font-weight: 400;
    font-size: 22px;
    letter-spacing: 0.03em;
    transform: rotate(-0.6deg);
  }
  .cap.boss {
    background: var(--boss);
    color: var(--on-fill);
  }
  .meta {
    margin-left: 4px;
    font-size: 14px;
  }
  .desc {
    margin: 8px 0 6px 2px;
    font-size: 14px;
  }
  .lock {
    margin: 0 0 8px 2px;
    font-size: 14px;
  }
  .needs-list {
    margin: 0 0 8px 2px;
    font-size: 14px;
  }
  .needs-list summary {
    cursor: pointer;
  }
  .needs {
    margin: 4px 0 0;
    padding-left: 22px;
    font-family: var(--font-text);
    font-weight: 400;
  }
  .sect > ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4px 22px;
  }
  .sect > ul > li {
    font-size: 14px;
    display: flex;
    flex-wrap: wrap;
    gap: 2px 8px;
    align-items: baseline;
    min-width: 0;
  }
  .sect > ul > li.wide {
    grid-column: 1 / -1;
  }
  .rn {
    flex: none;
    color: var(--ink);
    text-decoration: none;
    min-width: 78px;
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 13px;
  }
  .about {
    color: var(--muted);
    min-width: 0;
    flex: 1;
  }
  .cnt {
    font-size: 13px;
    margin-left: auto;
  }
  a.rn:hover {
    text-decoration: underline;
  }
  .more {
    all: unset;
    cursor: pointer;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 6px;
    align-self: center;
  }
  .more:hover {
    background: var(--inset);
  }
  .more[aria-expanded='true'] :global(.icon) {
    transform: rotate(90deg);
  }
  .qs {
    flex-basis: 100%;
    list-style: none;
    margin: 6px 0 8px;
    padding: 8px 12px;
    background: var(--inset);
    border-radius: 12px;
    box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.14);
    display: grid;
    gap: 6px;
  }
  .qs li {
    display: grid;
    grid-template-columns: 120px minmax(0, 1fr) auto auto;
    gap: 12px;
    align-items: center;
  }
  .qt {
    font-weight: 700;
  }
  .qs-state {
    font-size: 13px;
  }
  .sect.boss > ul {
    grid-template-columns: 1fr;
  }
  .sect.boss > ul > li {
    align-items: center;
    flex-wrap: nowrap;
    gap: 8px;
  }
  .bn {
    color: var(--ink);
  }
  .rank {
    font-size: 13px;
    margin-left: 8px;
  }
  .sect.boss .btn {
    margin-left: auto;
  }
  @media (max-width: 1000px) {
    .sect > ul {
      grid-template-columns: 1fr;
    }
    .qs li {
      grid-template-columns: minmax(0, 1fr) auto;
    }
    .qt {
      grid-column: 1 / -1;
    }
  }
</style>
