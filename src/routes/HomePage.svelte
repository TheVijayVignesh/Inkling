<script lang="ts">
  // A track's "Today" page (#/track?track=<id>, opened from an island of the world map; M10 option A): the next lesson as the hero, today's checklist with the week strip, recent activity and
  // the bosses; "Your path" (stage diamonds with their chapters, repos or bosses) and the skill map. The layout fills
  // the screen: one column, then two, then a side column beside a main one. Quotas and dev links live in Settings.
  import { InkButton, PaperPanel, ComicBadge, Mascot } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import TourButton from '../lib/tour/TourButton.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import BossList from '../lib/boss/BossList.svelte';
  import MetroMap from '../lib/skills/MetroMap.svelte';
  import PathTrack from '../lib/home/PathTrack.svelte';
  import { createProgressStore, type StoredAttempt } from '../lib/store/db';
  import { chapterCards, continueTarget, mascotPose, sameLocalDay, weekActivity } from '../lib/home/model';
  import { track, trackOf, TRACK_LABELS, TRACK_BLURBS } from '../lib/track.svelte';
  import { todayDaily, type TodayDaily } from '../lib/progress/dailyChallenge';
  import { RULES } from '../lib/progress/rules';
  import { partsDone } from '../lib/lesson/stepProgress';
  import type { ContentPack } from '../lib/types';

  // Real data for the active track (the track tabs switch it): its pack, stored attempts and progress snapshot.
  const pack = $derived(progress.pack);
  let recentAll = $state<StoredAttempt[]>([]);
  let daily = $state<TodayDaily | null>(null);
  const recent = $derived(recentAll.filter((a) => trackOf(a.questionId) === track.current));
  let total = $state(0);
  let error = $state<string | null>(null);
  // Stored attempts and today's daily challenge arrive after the page renders; until then the parts that depend on
  // them show a neutral "loading", never a guess ("0 reviews due", "opens once you've started a lesson").
  let attemptsReady = $state(false);
  let dailyReady = $state(false);

  async function init() {
    try {
      const store = createProgressStore();
      [recentAll, total] = await Promise.all([store.recentAttempts(200), store.countAttempts()]);
      attemptsReady = true;
      await progress.ensure();
      if (progress.error) error = progress.error;
      else if (progress.pack && progress.snapshot)
        daily = await todayDaily(store, Object.values(progress.packs) as ContentPack[], { pack: progress.pack, snapshot: progress.snapshot });
      await store.close();
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
    dailyReady = true;
  }
  init();

  const now = Date.now();
  const snap = $derived(progress.snapshot);
  const dataReady = $derived(attemptsReady && !!snap);
  const target = $derived(pack && dataReady ? continueTarget(pack, recent, snap?.concepts) : null);
  const chapters = $derived(pack && dataReady ? chapterCards(pack, snap?.concepts) : []);
  const chapter = $derived(chapters.find((c) => c.n === target?.chapter));
  // A new learner is pointed at the primer first (until it is read), and at the other track a chapter builds on.
  const primerFirst = $derived.by(() => {
    const pr = pack?.primer;
    if (!pr || target?.kind !== 'start') return null;
    return (partsDone([pr.id])[pr.id] ?? 0) < pr.steps.length ? pr : null;
  });
  const needs = $derived(target?.kind === 'start' ? pack?.chapters?.find((h) => h.stage === 1 && h.n === target.chapter)?.needs : undefined);
  const reviewsDue = $derived(snap?.reviews.due.length ?? 0);
  const nextDue = $derived(snap?.reviews.nextDue ?? null);
  const bossUnlocked = $derived(!!snap?.stages[3]?.unlocked);
  const week = $derived(weekActivity(recentAll.map((a) => a.ts), now));
  const lessonToday = $derived(recent.some((a) => sameLocalDay(a.ts, now)));
  const concepts = $derived(Object.values(snap?.concepts ?? {}));
  const mastered = $derived(concepts.filter((c) => c.mastered).length);
  const weakest = $derived(
    concepts.filter((c) => !c.mastered && c.value !== null).sort((a, b) => (a.value ?? 0) - (b.value ?? 0))[0],
  );
  // The latest attempt's concept, and how that day went on it.
  const last = $derived.by(() => {
    const a = recent[0];
    const lesson = a && pack?.lessons.find((l) => l.questionIds.includes(a.questionId));
    if (!a || !lesson) return null;
    const same = recent.filter((r) => sameLocalDay(r.ts, a.ts) && lesson.questionIds.includes(r.questionId));
    const title = pack?.concepts.find((c) => c.id === lesson.conceptId)?.title ?? lesson.conceptId;
    return { title, right: same.filter((r) => r.score >= 1).length, of: same.length, ts: a.ts };
  });
  const pose = $derived(
    mascotPose({ totalAttempts: total, lastAttemptTs: recent[0]?.ts, reviewsDue, celebrate: !!snap?.celebrate, now }),
  );
  const dateText = (ts: number) => new Date(ts).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  const poseText = {
    idle: 'Ready when you are.',
    cheering: 'Nice work!',
    thinking: 'Some reviews are waiting.',
    sleeping: 'Nothing done today yet.',
    fighting: 'Ready for a fight.',
  } as const;
  const kicker = $derived(
    target
      ? [`Stage ${target.stage}`, target.chapter !== undefined && `Chapter ${target.chapter}`, target.position && `Lesson ${target.position.index} of ${target.position.of}`]
          .filter(Boolean)
          .join(' · ')
      : '',
  );
  const pctOf = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
</script>

<TopBar>
  <HeaderProgress />
</TopBar>

<main>
  <div class="track-head" data-tour="track-head">
    <a class="back" href="#/" data-testid="back-to-map"><span aria-hidden="true">←</span> World map</a>
    <h1 class="display" data-testid="track-title">{TRACK_LABELS[track.current]}</h1>
    <p class="blurb">{TRACK_BLURBS[track.current]}</p>
    <TourButton />
  </div>

  {#if error}
    <p role="alert" class="error">Could not load content: {error}</p>
  {/if}

  <!-- One column, then two, then (on very wide screens) a side column beside a main one with the path and the map. -->
  <div class="hgrid">
    <div class="hside">
      <div class="h-cont">
        <PaperPanel title="Continue" class="hero" data-testid="continue" data-tour="track-continue">
          <div class="hero-body">
            <div class="mascot-col">
              <Mascot {pose} size={104} portrait />
              <InkButton variant="secondary" data-testid="home-wardrobe" onclick={() => (location.hash = '#/wardrobe')}>Wardrobe</InkButton>
            </div>
            <div class="hero-text">
              {#if target}
                <p class="bubble">
                  {#if chapter}{chapter.mastered} of {chapter.total} done in {chapter.title}.{/if}
                  {poseText[pose]}
                </p>
                <p class="kicker">{kicker}</p>
                {#if needs}
                  <p class="prose needs" data-testid="home-needs">
                    {TRACK_LABELS[track.current]} builds on {TRACK_LABELS[needs.language]}: if you are new to programming, start with
                    <a href="#/track?track={needs.language}">{TRACK_LABELS[needs.language]} Chapter{needs.upTo ? `s 0–${needs.upTo}` : ' 0'}</a>.
                  </p>
                {/if}
                {#if primerFirst}
                  <p class="hero-title display" data-testid="continue-title">Start here: {primerFirst.title}</p>
                  <div class="row">
                    <InkButton class="hero-button" onclick={() => (location.hash = `#/primer?track=${track.current}`)}>Read the primer</InkButton>
                    <span>about {primerFirst.minutes} minutes, then <a href="#/lesson?id={target.lessonId}">lesson 1: {target.title}</a></span>
                  </div>
                {:else}
                <p class="hero-title display" data-testid="continue-title">{target.title}</p>
                <div class="row">
                  <InkButton class="hero-button" onclick={() => (location.hash = `#/lesson?id=${target!.lessonId}`)}>
                    {target.kind === 'resume' ? 'Continue lesson' : 'Start lesson'}
                  </InkButton>
                  <a href="#/stage?n={target.stage}{target.chapter !== undefined ? `&ch=${target.chapter}` : ''}">or pick another lesson</a>
                </div>
                {/if}
              {:else if !error}
                <p class="prose" role="status">Loading…</p>
              {/if}
            </div>
          </div>
          {#if chapter}
            <div class="ch-progress">
              <span>Chapter {chapter.n} · {chapter.title}</span><span>{chapter.mastered} of {chapter.total}</span>
            </div>
            <div class="bar" aria-hidden="true"><i style:width="{pctOf(chapter.mastered, chapter.total)}%"></i></div>
          {/if}
        </PaperPanel>
      </div>
      <div class="h-today">
        <PaperPanel title="Today" class="today" data-tour="track-today">
          <ul class="checklist">
            <li>
              <span class="box" class:done={lessonToday} aria-hidden="true">{lessonToday ? '✓' : ''}</span>
              <span>A lesson{#if lessonToday}<span class="muted"> · done</span>{/if}</span>
            </li>
            <li data-testid="daily-card">
              <span class="box" class:done={daily?.done} aria-hidden="true">{daily?.done ? '✓' : ''}</span>
              {#if !dailyReady}
                <span class="item"><span class="muted small">Checking today's challenge…</span></span>
              {:else if daily}
                <span class="item">
                  {#if daily.done}
                    <span>Daily challenge · <ComicBadge tone="reward">Done today · +{RULES.dailyBonus} XP</ComicBadge></span>
                  {:else}
                    <a href="#/daily">{daily.tried ? 'Try the daily challenge again' : 'Daily challenge'}</a>
                    <ComicBadge tone="reward">+{RULES.dailyBonus} XP</ComicBadge>
                  {/if}
                  <span class="muted small">{daily.kind.label} · {TRACK_LABELS[trackOf(daily.question.id)]}</span>
                </span>
              {:else}
                <span class="item">Daily challenge <span class="muted small">opens once you've started a lesson</span></span>
              {/if}
            </li>
            <li data-testid="reviews">
              <span class="box" class:done={!!snap && !reviewsDue && !!nextDue} aria-hidden="true"></span>
              <span class="item">
                {#if !snap}
                  <span class="muted small">Checking reviews…</span>
                {:else if reviewsDue > 0}
                  <a href="#/review"><span data-testid="reviews-due">{reviewsDue}</span> {reviewsDue === 1 ? 'review' : 'reviews'} due</a>
                {:else}
                  <span><span data-testid="reviews-due">0</span> reviews due</span>
                  <span class="muted small">
                    {nextDue ? `Nothing due. Next review ${dateText(nextDue)}.` : 'Practised concepts come back here.'}
                  </span>
                {/if}
              </span>
            </li>
          </ul>
          <ol class="week" aria-label="This week">
            {#each week as d (d.day)}
              <li><span aria-hidden="true">{d.label}</span><i class:on={d.active}></i><span class="visually-hidden">{d.active ? 'active' : 'no activity'}</span></li>
            {/each}
          </ol>
        </PaperPanel>
      </div>
      <div class="h-recent">
        <PaperPanel title="Recent" level={2} compact data-testid="recent">
          {#if !attemptsReady}
            <p class="prose">Loading…</p>
          {:else if last}
            <p class="prose">{last.right} of {last.of} right on {last.title}, {dateText(last.ts)}.</p>
          {:else}
            <p class="prose">Your answers show up here.</p>
          {/if}
        </PaperPanel>
      </div>
      <div class="h-boss">
        <PaperPanel title="Boss gallery" level={2} locked={!bossUnlocked} compact data-testid="boss-gallery" data-tour="track-bosses">
          {#if pack?.issues.length}
            <BossList issues={pack.issues} unlocked={bossUnlocked} />
          {:else}
            <p class="prose">No bosses yet.</p>
          {/if}
        </PaperPanel>
      </div>
    </div>
    <div class="hmain">
      <div class="h-path">
        <PaperPanel title="Your path" level={2} data-testid="your-path" data-tour="track-path">
          {#if pack}<PathTrack {pack} {snap} {target} primer={primerFirst} />{:else}<p class="prose" role="status">Loading…</p>{/if}
        </PaperPanel>
      </div>
      <div class="h-map">
      <PaperPanel title="Skill map" level={2} data-testid="skill-map-card">
        {#snippet actions()}
          <InkButton variant="secondary" onclick={() => (location.hash = '#/skills')}>Open skill map</InkButton>
        {/snippet}
        <p class="prose">
          {mastered} of {concepts.length} concepts mastered.{#if weakest}{' '}Weakest so far: {weakest.title}.{/if}{' '}Achievements are on the skill map page.
        </p>
        <MetroMap />
      </PaperPanel>
      </div>
    </div>
  </div>
</main>

<style>
  main {
    container: home / inline-size;
    margin: 0 auto;
    padding: 20px clamp(16px, 2vw, 56px) 40px;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  .track-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 16px;
  }
  .track-head h1 {
    margin: 0;
    font-size: 40px;
    line-height: 1;
  }
  .back,
  .blurb {
    margin: 0;
    padding: 4px 10px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    font-size: 15px;
  }
  .back {
    box-shadow: var(--shadow-small);
    text-decoration: none;
  }
  .back:hover {
    text-decoration: underline;
  }
  .error {
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    padding: 8px 12px;
    margin: 0;
  }
  /* Narrow: one column in reading order. From 1000px: Continue beside Today, the path and the map full width, then
     Recent beside the bosses. From 2000px: a side column (Continue, Today, Recent, bosses) beside the path and map. */
  .hgrid {
    display: grid;
    gap: 20px;
    grid-template-columns: minmax(0, 1fr);
  }
  .hside,
  .hmain {
    display: contents;
  }
  .h-cont {
    order: 1;
  }
  .h-today {
    order: 2;
  }
  .h-path {
    order: 3;
  }
  .h-map {
    order: 4;
  }
  .h-recent {
    order: 5;
  }
  .h-boss {
    order: 6;
  }
  .hgrid > * > div {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .hgrid > * > div > :global(*) {
    flex: 1;
  }
  @container home (min-width: 1000px) {
    .hgrid {
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    }
    .h-path,
    .h-map {
      grid-column: 1 / -1;
    }
  }
  @container home (min-width: 2000px) {
    .hgrid {
      grid-template-columns: clamp(420px, 22cqw, 600px) minmax(0, 1fr);
      align-items: start;
    }
    .hside,
    .hmain {
      display: flex;
      flex-direction: column;
      gap: 20px;
      min-width: 0;
    }
    .h-path,
    .h-map {
      grid-column: auto;
    }
  }
  .needs {
    margin: 0 0 6px;
    font-size: 15px;
  }
  .hero-body {
    display: flex;
    align-items: center;
    gap: 20px;
    flex-wrap: wrap;
  }
  .mascot-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  .hero-text {
    flex: 1;
    min-width: 220px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }
  .bubble {
    position: relative;
    margin: 0;
    padding: 3px 10px;
    font-size: 14px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: 14px;
  }
  .kicker,
  .muted {
    margin: 0;
    color: var(--muted);
  }
  .kicker {
    font-size: 14px;
  }
  .small {
    font-size: 13px;
  }
  .hero-title {
    margin: 0;
    font-size: 36px;
    line-height: 1.05;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  .row a,
  .checklist a {
    color: var(--ink);
  }
  :global(.hero-button) {
    font-size: 20px;
    padding: 10px 24px;
  }
  .ch-progress {
    display: flex;
    justify-content: space-between;
    margin-top: 14px;
    font-size: 14px;
  }
  .bar {
    display: block;
    height: 12px;
    margin-top: 4px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 3px;
    background: var(--panel);
    overflow: hidden;
  }
  .bar i {
    display: block;
    height: 100%;
    background: var(--reward);
  }
  .checklist {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .checklist li {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    padding: 6px 0;
    border-bottom: var(--border-thin) dashed var(--locked);
  }
  .checklist li:last-child {
    border-bottom: 0;
  }
  .item {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 8px;
    align-items: center;
  }
  .item .small {
    flex-basis: 100%;
  }
  .box {
    flex: none;
    width: 18px;
    height: 18px;
    margin-top: 2px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 3px;
    display: grid;
    place-items: center;
    font-size: 12px;
    line-height: 1;
  }
  .box.done {
    color: var(--on-fill);
    background: var(--reward);
  }
  .week {
    list-style: none;
    margin: 10px 0 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 4px;
    text-align: center;
    font-size: 12px;
  }
  .week i {
    display: block;
    height: 18px;
    margin-top: 2px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 3px;
  }
  .week i.on {
    background: var(--reward);
  }
  .h-recent :global(.prose) {
    margin: 0;
  }
  @media (max-width: 640px) {
    .hero-title {
      font-size: 30px;
    }
  }
</style>
