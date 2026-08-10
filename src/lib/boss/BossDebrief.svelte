<script lang="ts">
  // After a fight: the result and rank breakdown, your location and trace against the gold ones, your written answers
  // with their grades, your investigation path against the intended route, what was wrong, and the reference fix.
  // Written grades still pending or held can be settled here (through `fight`, which saves the run).
  import type { Issue, LineRange, Repo } from '../types';
  import { ComicBadge, PaperPanel } from '../ui';
  import { clarifyUnits, debrief, OBJECTIVES, rankRun, runState, WRITTEN, writtenRubric, type BossRun } from './engine';
  import { unitsText } from '../grading/llm/client';
  import type { BossFight } from './fight.svelte';
  import { RULES } from '../progress/rules';
  import GradeDetail from '../lesson/GradeDetail.svelte';

  let { issue, repo, run, fight = null }: { issue: Issue; repo: Repo; run: BossRun; fight?: BossFight | null } = $props();
  const title = (id: string) => OBJECTIVES.find((o) => o.id === id)!;
  const st = $derived(runState(run));
  const rank = $derived(rankRun(run, issue));
  const d = $derived(debrief(run, issue));
  const B = RULES.boss;

  const outcome = $derived(
    run.endReason === 'stamina'
      ? 'Out of lives: the fight ended.'
      : run.endReason === 'cleared'
        ? 'You defeated the boss: every objective fully cleared.'
        : run.endReason === 'done'
          ? 'You answered every objective; the boss survived with some HP.'
          : 'You ended the fight early.',
  );
  const time = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.round((ms % 60000) / 1000)).padStart(2, '0')}`;
  const lines = (file: string, r: LineRange) =>
    (repo.files[file] ?? '')
      .split('\n')
      .slice(r[0] - 1, r[1])
      .map((t, i) => ({ n: r[0] + i, t }));
  const rangeText = (r: LineRange) => (r[0] === r[1] ? `line ${r[0]}` : `lines ${r[0]}–${r[1]}`);
  const diff = $derived(
    issue.referenceDiff
      .split('\n')
      .filter((l) => l !== '')
      .map((l) => ({
        kind: l.startsWith('+++') || l.startsWith('---') || l.startsWith('@@') ? 'meta' : l.startsWith('+') ? 'add' : l.startsWith('-') ? 'del' : 'ctx',
        text: l,
      })),
  );
</script>

<div class="debrief">
  <PaperPanel title="Result" level={2} data-testid="debrief-result">
    <p class="prose">{outcome}</p>
    <p class="row">
      <span>Boss HP {st.hp}/{B.hp}</span>
      <span>Damage {st.dealt} of {B.hp}</span>
      <span>Lives {st.stamina}/{B.stamina}</span>
      <span>Hints {run.hintsUsed}</span>
    </p>
    {#if rank}
      <div class="rank">
        <span class="letter display" data-testid="rank">Rank {rank.rank}</span>
        {#if rank.waiting}<ComicBadge tone="info">Grading not finished</ComicBadge>{/if}
      </div>
      <table class="breakdown" aria-label="Rank breakdown">
        <tbody>
          <tr>
            <th scope="row">Damage dealt{rank.countedHp < B.hp ? ` (${st.dealt} of ${rank.countedHp} HP that count, scaled to 100)` : ''}</th>
            <td>{rank.damage}</td>
          </tr>
          <tr><th scope="row">Hints used ({run.hintsUsed})</th><td>−{rank.hintPenalty}</td></tr>
          {#if run.clarifications?.length}
            <tr><th scope="row">Clarifications ({run.clarifications.length}, {unitsText(clarifyUnits(run))})</th><td>−{rank.clarifyPenalty}</td></tr>
          {/if}
          <tr><th scope="row">Lives lost ({st.staminaLost})</th><td>−{rank.staminaPenalty}</td></tr>
          <tr><th scope="row">Efficiency ({rank.needed} needed / {rank.opened} opened)</th><td>+{rank.efficiency}</td></tr>
          <tr class="total"><th scope="row">Score</th><td>{rank.score}</td></tr>
        </tbody>
      </table>
      <p class="small">
        {#if rank.excluded.length}
          Left out of the rank (no settled grade yet, or unresolved): {rank.excluded.map((w) => title(w).title).join(', ')}.
        {/if}
        {#if rank.waiting}The rank can still change: a written answer is pending grading or waiting for your review below.{/if}
        S ≥ {B.ranks[0][1]}, A ≥ {B.ranks[1][1]}, B ≥ {B.ranks[2][1]}, else C.
      </p>
    {:else}
      <p class="prose" data-testid="rank">No rank: the fight ended when you ran out of lives.</p>
    {/if}
  </PaperPanel>

  <PaperPanel title="Where the bug was" level={2} data-testid="debrief-location">
    <div class="two">
      <div>
        <h3>Your location</h3>
        {#if d.pins}
          {#each d.pins as p}
            <p class="file">{p.file}, {rangeText(p.range)}</p>
            <pre class="code">{#each lines(p.file, p.range) as l}<span class="ln">{l.n}</span> {l.t}
{/each}</pre>
          {/each}
        {:else}
          <p class="prose">You didn't submit a location.</p>
        {/if}
      </div>
      <div>
        <h3>The cause</h3>
        {#each issue.goldRanges as g}
          <p class="file">{g.file}, {rangeText(g.range)} <ComicBadge tone="plain">the bug</ComicBadge></p>
          <pre class="code">{#each lines(g.file, g.range) as l}<span class="ln">{l.n}</span> {l.t}
{/each}</pre>
        {/each}
        <p class="small">In {issue.goldFunctions.map((f) => `${f.name}() (${f.file})`).join(', ')}.</p>
      </div>
    </div>
  </PaperPanel>

  <PaperPanel title="The data flow" level={2} data-testid="debrief-trace">
    <p class="prose">{issue.tracePrompt}</p>
    <div class="two">
      <div>
        <h3>Your best trace</h3>
        {#if d.trace}
          <ol>
            {#each d.trace.yours as s}
              <li>{s.name ? `${s.name} (${s.file})` : s.file} <span class="tag">{s.onPath ? '✓ on the path' : '✗ off the path'}</span></li>
            {/each}
          </ol>
        {:else}
          <p class="prose">You didn't submit a trace.</p>
        {/if}
      </div>
      <div>
        <h3>The actual path</h3>
        <ol>
          {#each d.trace?.gold ?? issue.goldTrace.map((s) => ({ ...s, found: false })) as s}
            <li>{s.name ? `${s.name} (${s.file})` : s.file} {#if d.trace}<span class="tag">{s.found ? '✓ you had it' : '— missed'}</span>{/if}</li>
          {/each}
        </ol>
      </div>
    </div>
  </PaperPanel>

  <PaperPanel title="Your written answers" level={2} data-testid="debrief-written">
    {#each WRITTEN as w (w)}
      {@const o = title(w)}
      {@const x = d.written[w]}
      <section class="written" data-testid="debrief-{w}">
        <h3>{o.title} <span class="tag">{st.damage[w]}/{o.hp} HP{x.count ? ` · ${x.count} ${x.count === 1 ? 'try' : 'tries'}` : ''}</span></h3>
        {#if x.shown}
          {@const s = x.shown}
          <blockquote class="answer prose">{s.answer}</blockquote>
          {#if s.grading.status === 'final'}<p class="small">Score {Math.round(s.grading.score * 100)}%</p>{/if}
          <GradeDetail
            grading={s.grading}
            rubric={writtenRubric(issue, w)}
            showMissed
            compact
            busy={fight?.busy[w] ?? null}
            notice={fight?.notice[w] ?? null}
            onaccept={fight ? () => fight.accept(w, s.ts) : undefined}
            onregrade={fight ? () => fight.regrade(w, s.ts) : undefined}
            ongradenow={fight ? () => fight.gradeNow(w, s.ts) : undefined}
          />
        {:else}
          <p class="prose">You didn't answer this one.</p>
        {/if}
      </section>
    {/each}
  </PaperPanel>

  <PaperPanel title="Your investigation" level={2} data-testid="debrief-path">
    <div class="two">
      <div>
        <h3>Your path</h3>
        {#if d.path.length}
          <ol>
            {#each d.path as v}<li>{v.file} <span class="tag">{time(v.ms)}</span></li>{/each}
          </ol>
        {:else}
          <p class="prose">No files opened.</p>
        {/if}
        <p class="small">Searches: {d.searches.length ? d.searches.map((q) => `“${q}”`).join(', ') : 'none'}.</p>
        <p class="small">Time per visit counts at most {B.maxVisitMs / 60000} minutes.</p>
      </div>
      <div>
        <h3>The intended route</h3>
        <ol>
          {#each d.goldPath as g}
            <li>{g.file} <span class="tag">{g.functions.join(', ')}</span>{#if g.faulty} <ComicBadge tone="plain">the bug</ComicBadge>{/if}</li>
          {/each}
        </ol>
        <p class="small">Missed files: {d.missed.length ? d.missed.join(', ') : 'none'}.</p>
        <p class="small">Detours: {d.extra.length ? d.extra.join(', ') : 'none'}.</p>
      </div>
    </div>
  </PaperPanel>

  <PaperPanel title="What was wrong" level={2} data-testid="debrief-cause">
    <ul class="points">
      {#each issue.rootCauseRubric as r}<li class="prose">{r.point}</li>{/each}
    </ul>
    <h3>How to fix it</h3>
    <ul class="points">
      {#each issue.fixRubric as r}<li class="prose">{r.point}</li>{/each}
    </ul>
    <h3>A test that would catch it</h3>
    <ul class="points">
      {#each issue.regressionRubric as r}<li class="prose">{r.point}</li>{/each}
    </ul>
  </PaperPanel>

  <PaperPanel title="The reference fix" level={2} data-testid="debrief-diff">
    <pre class="code diff" aria-label="Reference fix (diff)">{#each diff as l}<span class={l.kind}
          >{#if l.kind === 'add'}<span class="visually-hidden">added: </span>{:else if l.kind === 'del'}<span class="visually-hidden">removed: </span>{/if}{l.text}</span
        >
{/each}</pre>
  </PaperPanel>
</div>

<style>
  .debrief {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  p {
    margin: 0;
  }
  h3 {
    margin: 4px 0 6px;
    font-size: 16px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 18px;
  }
  .rank {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .letter {
    font-size: 40px;
    line-height: 1;
  }
  .breakdown {
    border-collapse: collapse;
    font-size: 15px;
  }
  .breakdown th {
    text-align: left;
    font-weight: 700;
    padding: 2px 18px 2px 0;
  }
  .breakdown td {
    text-align: right;
    font-family: var(--font-code);
    font-weight: 400;
  }
  .breakdown .total th,
  .breakdown .total td {
    border-top: var(--border-thin) solid var(--ink);
    padding-top: 4px;
  }
  .small {
    font-size: 13px;
  }
  .written + .written {
    margin-top: 12px;
    padding-top: 10px;
    border-top: var(--border-thin) dashed var(--ink);
  }
  .answer {
    margin: 0 0 6px;
    padding: 6px 10px;
    border-left: var(--border) solid var(--ink);
    white-space: pre-line;
    font-size: 15px;
  }
  .two {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
    gap: 16px;
  }
  ol,
  .points {
    margin: 0;
    padding-left: 22px;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .tag {
    font-size: 13px;
    margin-left: 4px;
  }
  .file {
    font-size: 14px;
  }
  .code {
    margin: 4px 0 8px;
    padding: 8px 10px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    background: var(--code-background);
    color: var(--code-text);
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 14px;
    overflow-x: auto;
    white-space: pre;
  }
  .ln {
    color: var(--code-comment);
  }
  .diff .add {
    background: var(--code-selection);
  }
  .diff .del {
    background: var(--code-pinned);
  }
  .diff .meta {
    color: var(--code-comment);
  }
</style>
