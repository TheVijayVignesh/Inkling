<script lang="ts">
  // Result of a graded attempt: verdict (words, not just color), feedback, then Try again / Show answer.
  import { tick, untrack, type Snippet } from 'svelte';
  import type { QuestionAttempt } from '../grading/attempt.svelte';
  import { ComicBadge, InkButton } from '../ui';
  import { progress } from '../progress/progress.svelte';
  import { onProgressChange } from '../store/db';
  import GradeDetail from './GradeDetail.svelte';
  import InlineText from './InlineText.svelte';

  let { attempt, answer, onretry }: { attempt: QuestionAttempt; answer?: Snippet; onretry?: () => void } = $props();
  const r = $derived(attempt.result);
  progress.ensure();
  // XP of the latest attempt, from the progress snapshot (appears once it has been recomputed).
  const xp = $derived(attempt.lastId !== null ? progress.snapshot?.attempts[attempt.lastId] : undefined);
  const g = $derived(attempt.grading);
  // A pending grade may be resolved in the background: pick that up when the store changes.
  // When a fresh result appears (not one restored on load), keyboard focus moves to the verdict: the button that was
  // pressed is gone by then. Held, pending and unresolved grades have no verdict line, so the block itself takes it.
  let box = $state<HTMLElement>();
  let verdictEl = $state<HTMLElement>();
  let had = untrack(() => !!attempt.result);
  $effect(() => {
    const has = !!attempt.result;
    if (has && !had && !attempt.restoredAt) void tick().then(() => (verdictEl ?? box)?.focus());
    had = has;
  });
  $effect(() => (g?.status === 'pending' ? onProgressChange(() => void attempt.reload()) : undefined));
</script>

<div class="feedback" tabindex="-1" bind:this={box}>
  {#if attempt.error}<p class="error" role="alert">{attempt.error}</p>{/if}
  {#if r}
    {#if attempt.restoredAt}
      <p class="restored" data-testid="restored">
        Your last answer, {new Date(attempt.restoredAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
        {#if attempt.count > 1}· {attempt.count} attempts{/if}
      </p>
    {/if}
    {#if !g || g.status === 'final'}
    <p class="verdict" role="status" tabindex="-1" bind:this={verdictEl} data-testid="verdict">
      {#if r.correct}
        <ComicBadge tone="reward" tilt>Correct!</ComicBadge>
      {:else if r.score > 0}
        <ComicBadge tone="info">Partly right · {Math.round(r.score * 100)}%</ComicBadge>
      {:else}
        <ComicBadge tone="plain">Not quite</ComicBadge>
      {/if}
      <span class="prose"><InlineText text={r.feedback} /></span>
    </p>
    {/if}
    {#if g}
      <GradeDetail
        grading={g}
        rubric={attempt.question.rubric ?? []}
        notesAllowed={attempt.revealed}
        busy={attempt.busy}
        notice={attempt.notice}
        onaccept={() => attempt.accept()}
        onregrade={() => attempt.regrade()}
        ongradenow={() => attempt.gradeNow()}
      />
    {/if}
    {#if xp && (!g || g.status === 'final')}
      <p class="xp" data-testid="xp-earned">
        <ComicBadge tone={xp.xp > 0 ? 'reward' : 'plain'}>+{xp.xp} XP</ComicBadge>
        {#if xp.reasons.length}<span class="why">{xp.reasons.join(' · ')}</span>{/if}
      </p>
    {/if}
    <div class="actions">
      <InkButton variant="secondary" size="sm" onclick={() => (onretry ? onretry() : attempt.retry())}>{r.correct ? 'Answer again' : 'Try again'}</InkButton>
      {#if !r.correct && answer && !attempt.revealed && (!g || g.status === 'final')}
        <InkButton variant="secondary" size="sm" onclick={() => attempt.reveal()}>Show answer</InkButton>
      {/if}
    </div>
    {#if answer && attempt.revealed}
      <div class="answer">{@render answer()}</div>
    {/if}
  {/if}
</div>

<style>
  .error {
    margin: 0;
    padding: 6px 8px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    background: var(--error-fill);
  }
  .restored {
    margin: 0 0 4px;
    font-size: 13px;
    color: var(--muted);
  }
  .verdict {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin: 0;
  }
  .xp {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin: 6px 0 0;
  }
  .why {
    font-size: 14px;
  }
  .actions {
    display: flex;
    gap: 8px;
    margin-top: 8px;
  }
  .answer {
    margin-top: 8px;
    padding: 8px 10px;
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
    color: var(--ink);
    background: var(--panel);
  }
</style>
