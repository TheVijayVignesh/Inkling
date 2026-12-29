<script lang="ts">
  // A rubric grade, shown without giving the rubric away: its status (pending, low confidence, unresolved), the
  // points you made with the quotes that earned them, mistakes about the code, and the grader's note. Missed points
  // show only when `showMissed` is set (after Show answer, or in a boss debrief).
  import type { Rubric } from '../types';
  import type { GradeFlag, LlmGrading } from '../grading/llm/types';
  import { PROVIDER_NAMES } from '../grading/llm/presets';
  import { byok } from '../grading/llm/byok.svelte';
  import { settingsDialog } from '../settings.svelte';
  import { ComicBadge, InkButton } from '../ui';
  import InlineText from './InlineText.svelte';

  interface Props {
    grading: LlmGrading;
    rubric: Rubric;
    showMissed?: boolean;
    busy?: 'grading' | 'regrading' | null;
    notice?: string | null;
    onaccept?: () => void;
    onregrade?: () => void;
    ongradenow?: () => void;
    /** Shown under "pending" when retrying isn't possible here (e.g. the fight is over). */
    compact?: boolean;
    /** The missed points are visible elsewhere (after Show answer), so the grader's note may show. */
    notesAllowed?: boolean;
  }
  let { grading: g, rubric, showMissed = false, busy = null, notice = null, onaccept, onregrade, ongradenow, compact = false, notesAllowed = false }: Props = $props();

  const point = (id: string) => rubric.find((r) => r.id === id)?.point ?? id;
  const made = $derived(g.items.filter((i) => i.covered));
  const missed = $derived(g.items.length ? g.items.filter((i) => !i.covered) : rubric.map((r) => ({ id: r.id })));
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  const FLAG: Record<GradeFlag, string> = {
    'model-unsure': 'the grader was unsure',
    'evidence-mismatch': 'a quoted passage was not found in your answer',
    'missing-evidence': 'a point was credited without a quote',
    injection: 'part of the answer was addressed to the grader',
  };
  const PROVIDER = PROVIDER_NAMES;
  const canRegradeOther = $derived(byok.activeMode !== 'byok' || byok.readyEntries.length > 1);
</script>

<div class="grade" data-testid="grade-detail" data-status={g.status}>
  {#if g.status === 'pending'}
    <p class="status" role="status"><ComicBadge tone="info">Pending grading</ComicBadge> <span>{g.reason ?? 'Saved; it will be graded when a provider is available.'}</span></p>
    <div class="actions">
      {#if !byok.isAvailable}
        <InkButton variant="secondary" size="sm" data-testid="grading-setup-cta" onclick={() => settingsDialog.openTo('ai')}>Set up AI grading…</InkButton>
      {:else if ongradenow}
        <InkButton variant="secondary" size="sm" disabled={!!busy} onclick={ongradenow}>{busy === 'grading' ? 'Grading…' : 'Grade now'}</InkButton>
      {/if}
    </div>
  {:else if g.status === 'held'}
    <p class="status" role="status">
      <ComicBadge tone="info">Low confidence</ComicBadge>
      <span>Proposed score {pct(g.score)}, held because {g.flags.map((f) => FLAG[f]).join(', and ')}. It doesn't count until you accept it or a re-grade confirms it.</span>
    </p>
    <div class="actions">
      {#if onaccept}<InkButton variant="secondary" size="sm" disabled={!!busy} onclick={onaccept}>Accept this grade</InkButton>{/if}
      {#if onregrade && !g.previous && canRegradeOther}
        <InkButton variant="secondary" size="sm" disabled={!!busy} onclick={onregrade}>{busy === 'regrading' ? 'Re-grading…' : 'Re-grade on another provider'}</InkButton>
      {:else if onregrade && !g.previous && !canRegradeOther}
        <InkButton variant="secondary" size="sm" onclick={() => settingsDialog.openTo('ai')}>Add a 2nd provider to re-grade…</InkButton>
      {/if}
    </div>
  {:else if g.status === 'unresolved'}
    <p class="status" role="status"><ComicBadge tone="plain">Unresolved</ComicBadge> <span>{g.reason ?? 'The graders could not agree.'} It doesn't count against you.</span></p>
  {/if}
  {#if notice}<p class="notice" role="status">{notice}</p>{/if}

  {#if g.status !== 'pending' && !g.trivial}
    {#if made.length}
      <div>
        <p class="label">Points you made</p>
        <ul class="points">
          {#each made as it (it.id)}
            <li>
              <span class="prose"><InlineText text={point(it.id)} /></span>
              <span class="level">{it.level === 'full' ? 'Full credit' : 'Partly'}</span>
              {#each it.evidence as q}<blockquote class="quote">“{q}”</blockquote>{/each}
            </li>
          {/each}
        </ul>
      </div>
    {:else if !compact}
      <p class="prose">None of the points this question looks for are in your answer yet.</p>
    {/if}
    {#if g.errors.length}
      <div>
        <p class="label">Mistakes about the code</p>
        <ul class="points">
          {#each g.errors as e}
            <li><blockquote class="quote">“{e.quote}”</blockquote><span class="prose"><InlineText text={e.correction} /></span></li>
          {/each}
        </ul>
      </div>
    {/if}
    <!-- Models sometimes hint at missed points in their notes despite the prompt, so notes show only where missed
         points are visible anyway, or when nothing was missed. -->
    {#if g.notes && (showMissed || notesAllowed || g.items.every((i) => i.level === 'full'))}<p class="prose note"><InlineText text={g.notes} /></p>{/if}
  {/if}
  {#if showMissed && missed.length && g.status !== 'pending'}
    <div>
      <p class="label">Points to look for</p>
      <ul class="points missed">
        {#each missed as it (it.id)}<li class="prose"><InlineText text={point(it.id)} /></li>{/each}
      </ul>
    </div>
  {/if}
  {#if g.provider}
    <p class="meta">
      Graded by {PROVIDER[g.provider] ?? g.provider}{g.model ? ` · ${g.model}` : ''}{g.cached ? ' · from cache' : ''}{g.previous
        ? ` · re-graded (first grade ${pct(g.previous.score)}${g.previous.provider ? ` by ${PROVIDER[g.previous.provider] ?? g.previous.provider}` : ''})`
        : ''}{g.accepted ? ' · accepted by you' : ''}
    </p>
  {/if}
</div>

<style>
  .grade {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 6px;
  }
  p {
    margin: 0;
  }
  .status {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    font-size: 14px;
  }
  .notice {
    font-size: 14px;
    padding: 4px 8px;
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
  }
  .label {
    font-family: var(--font-ui);
    font-weight: 700;
    font-size: 14px;
    margin-bottom: 2px;
  }
  .points {
    margin: 0;
    padding-left: 20px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 14px;
  }
  .level {
    margin-left: 6px;
    font-family: var(--font-ui);
    font-weight: 700;
    font-size: 12px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 0 5px;
  }
  .quote {
    margin: 3px 0 0;
    padding: 2px 8px;
    border-left: var(--border) solid var(--ink);
    font-family: var(--font-text);
    font-style: italic;
  }
  .note {
    font-size: 14px;
  }
  .meta {
    font-size: 12px;
    color: var(--muted);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
</style>
