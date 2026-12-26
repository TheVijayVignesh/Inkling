<script lang="ts">
  // Today's daily challenge (M9): one short optional question; the first fully correct answer today earns the bonus.
  // It counts like any other answer for mastery and XP, and never blocks progression.
  import { InkButton, PaperPanel, ComicBadge } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import TourButton from '../lib/tour/TourButton.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import QuestionBody from '../lib/lesson/QuestionBody.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import { todayDaily, type TodayDaily } from '../lib/progress/dailyChallenge';
  import { createProgressStore } from '../lib/store/db';
  import { QuestionAttempt } from '../lib/grading/attempt.svelte';
  import { RULES } from '../lib/progress/rules';
  import { track, trackOf, TRACK_LABELS } from '../lib/track.svelte';
  import type { ContentPack } from '../lib/types';

  const store = createProgressStore();
  let daily = $state<TodayDaily | null>(null);
  let attempt = $state<QuestionAttempt | null>(null);
  let snippet = $state<string | undefined>(undefined);
  let conceptTitle = $state('');
  let error = $state<string | null>(null);
  let ready = $state(false);

  async function init() {
    try {
      await progress.ensure();
      if (!progress.pack || !progress.snapshot) throw new Error(progress.error ?? 'progress unavailable');
      const packs = Object.values(progress.packs) as ContentPack[];
      daily = await todayDaily(store, packs, { pack: progress.pack, snapshot: progress.snapshot });
      if (daily) {
        const t = trackOf(daily.question.id);
        track.set(t);
        const pack = progress.packs[t]!;
        const q = daily.question;
        const lesson = pack.lessons.find((l) => l.questionIds.includes(q.id)) ?? pack.lessons.find((l) => q.conceptIds.includes(l.conceptId));
        snippet = lesson?.snippet;
        conceptTitle = pack.concepts.find((c) => c.id === q.conceptIds[0])?.title ?? '';
        // Answered today already: show that result (a retry is still possible until it's right).
        const status = (await store.questionStatus([q.id]))[q.id];
        const prior = status && status.last.daily?.day === daily.day ? status : undefined;
        attempt = new QuestionAttempt(q, store, prior, undefined, { day: daily.day });
      }
      ready = true;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }
  init();

  const earned = $derived(!!daily?.done || (attempt?.result?.correct ?? false));
</script>

<TopBar><HeaderProgress /></TopBar>
<main>
  <h1 class="display">Daily challenge</h1>
  <TourButton />
  {#if error}
    <p role="alert" class="box">Could not load today's challenge: {error}</p>
  {:else if !ready}
    <p class="box" role="status">Loading…</p>
  {:else if !daily || !attempt}
    <PaperPanel title="Nothing to challenge yet" level={2} data-testid="daily-none">
      <p class="prose">Open a lesson first: the daily challenge picks from concepts you have unlocked.</p>
      <p><a href="#/">Back to the start page</a></p>
    </PaperPanel>
  {:else}
    <p class="kicker" data-testid="daily-kind">
      {daily.kind.label} · {TRACK_LABELS[trackOf(daily.question.id)]} · {conceptTitle}
    </p>
    <PaperPanel title={daily.kind.label} level={2} data-testid="daily-question">
      {#snippet actions()}
        {#if earned}<ComicBadge tone="reward">Done · +{RULES.dailyBonus} XP</ComicBadge>{:else}<span class="level">Bonus +{RULES.dailyBonus} XP</span>{/if}
      {/snippet}
      <QuestionBody {attempt} lessonSnippet={snippet} showLessonSnippet />
    </PaperPanel>
    <p class="prose note">
      {#if earned}
        Today's bonus is yours. A new challenge comes tomorrow; answering again today earns only the usual practice XP.
      {:else}
        Optional: it never blocks your progress. The first fully correct answer today earns +{RULES.dailyBonus} XP on top of the usual XP.
      {/if}
      <a href="#/">Back to the start page</a>
    </p>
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
  /* --muted passes only on a panel, never on the page background. */
  .kicker {
    margin: 0;
    align-self: flex-start;
    color: var(--muted);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 2px 10px;
  }
  .box {
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    padding: 8px 12px;
    margin: 0;
  }
  .note {
    margin: 0;
  }
  .note a {
    color: var(--ink);
    margin-left: 8px;
  }
  .level {
    font-size: 14px;
  }
</style>
