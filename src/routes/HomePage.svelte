<script lang="ts">
  // Home "Today" (M10 option A): the next lesson as the hero, today's checklist with the week strip, the chapter strip
  // and stage cards, then bosses, the skill map and recent activity. Quotas and dev links live in Settings / the top bar.
  import { InkButton, PaperPanel, ComicBadge, Mascot, LockNote } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import TrackTabs from '../lib/home/TrackTabs.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import BossList from '../lib/boss/BossList.svelte';
  import MetroMap from '../lib/skills/MetroMap.svelte';
  import { createProgressStore, type StoredAttempt } from '../lib/store/db';
  import { chapterCards, continueTarget, mascotPose, sameLocalDay, stageCards, weekActivity } from '../lib/home/model';
  import { track, trackOf, TRACK_LABELS } from '../lib/track.svelte';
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
  const stages = $derived(stageCards(snap?.stages));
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
  <TrackTabs />
  <HeaderProgress />
</TopBar>

<main>
  <h1 class="visually-hidden">Inkling home</h1>

  {#if error}
    <p role="alert" class="error">Could not load content: {error}</p>
  {/if}

  <div class="top">
    <PaperPanel title="Continue" class="hero" data-testid="continue">
      <div class="hero-body">
        <div class="mascot-col">
          <Mascot {pose} size={104} />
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
                <a href="#/" onclick={() => track.set(needs!.language)}>{TRACK_LABELS[needs.language]} Chapter{needs.upTo ? `s 0–${needs.upTo}` : ' 0'}</a>.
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

    <PaperPanel title="Today" class="today">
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

  <section aria-labelledby="path-h" class="path">
    <h2 id="path-h" class="display">Your path</h2>
    {#if chapters.length}
      <PaperPanel title="Stage 1 · Chapters" level={3} compact>
        <ol class="chapters">
          {#each chapters as c (c.n)}
            <li class="ch" class:now={c.n === target?.chapter}>
              <a href="#/stage?n=1&ch={c.n}">
                <span class="n">CH {c.n}</span>
                <b class="display">{c.title}</b>
                <span class="small">{c.mastered} of {c.total} mastered</span>
                <span class="bar thin" aria-hidden="true"><i style:width="{pctOf(c.mastered, c.total)}%"></i></span>
              </a>
            </li>
          {/each}
        </ol>
      </PaperPanel>
    {/if}
    <ol class="stages">
      {#each stages as s (s.stage)}
        <li>
          <PaperPanel title="Stage {s.stage}: {s.title}" level={3} locked={s.locked} compact data-testid="stage-{s.stage}">
            {#if s.stage < 4}<p class="mastery">Mastery {s.mastery === null ? '—' : `${s.mastery}%`}</p>{/if}
            {#if s.loading}
              <ComicBadge tone="plain">{progress.error ? 'Unavailable' : 'Loading…'}</ComicBadge>
            {:else if s.locked && s.requirement}
              <LockNote requirement={s.requirement} />
            {:else if s.cleared && s.stage < 4}
              <ComicBadge>Cleared</ComicBadge>
            {:else}
              <ComicBadge tone="plain">Open</ComicBadge>
            {/if}
            <!-- The whole card opens the stage overview (stretched link). -->
            <a class="stage-link" href="#/stage?n={s.stage}">{s.locked && !s.loading ? 'How to unlock' : 'View stage'} <span aria-hidden="true">→</span><span class="visually-hidden">: Stage {s.stage}</span></a>
          </PaperPanel>
        </li>
      {/each}
    </ol>
  </section>

  <PaperPanel title="Skill map" level={2} data-testid="skill-map-card">
    {#snippet actions()}
      <InkButton variant="secondary" onclick={() => (location.hash = '#/skills')}>Open skill map</InkButton>
    {/snippet}
    <p class="prose">
      {mastered} of {concepts.length} concepts mastered.{#if weakest}{' '}Weakest so far: {weakest.title}.{/if}{' '}Achievements are on the skill map page.
    </p>
    <MetroMap />
  </PaperPanel>

  <div class="cards">
    <PaperPanel title="Boss gallery" level={2} locked={!bossUnlocked} compact data-testid="boss-gallery">
      {#if pack?.issues.length}
        <BossList issues={pack.issues} unlocked={bossUnlocked} />
      {:else}
        <p class="prose">No bosses yet.</p>
      {/if}
    </PaperPanel>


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
</main>

<style>
  main {
    max-width: 1100px;
    margin: 0 auto;
    padding: 20px 16px 40px;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  .error {
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    padding: 8px 12px;
    margin: 0;
  }
  .top {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    gap: 20px;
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
  .bar.thin {
    height: 9px;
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
  .path {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .path h2 {
    margin: 0;
    font-size: 28px;
  }
  .chapters {
    list-style: none;
    margin: 0;
    padding: 2px 6px 8px 2px;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
    gap: 10px;
  }
  .ch a {
    height: 100%;
    display: grid;
    gap: 4px;
    align-content: start;
    padding: 8px;
    color: var(--ink);
    text-decoration: none;
    background: var(--panel);
    border: 3px solid var(--ink);
    border-radius: var(--radius);
    box-shadow: 3px 3px 0 var(--line);
    font-size: 13px;
  }
  .ch a:hover {
    transform: translate(-1px, -1px);
  }
  .ch.now a {
    color: var(--on-fill);
    background: var(--reward);
  }
  .ch b {
    font-weight: 400;
    font-size: 17px;
    line-height: 1.05;
  }
  .n {
    font-size: 12px;
  }
  .stages {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
    gap: 20px;
  }
  .stages li {
    display: flex;
  }
  .stages li > :global(*) {
    flex: 1;
    position: relative;
  }
  .mastery {
    margin: 0;
  }
  .stage-link {
    margin-top: auto;
    color: var(--ink);
    font-size: 14px;
  }
  .stage-link::after {
    content: '';
    position: absolute;
    inset: 0;
  }
  .stages li > :global(*:hover) {
    transform: translate(-1px, -1px);
  }
  .stages li > :global(*:has(.stage-link:focus-visible)) {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
  .stage-link:focus-visible {
    outline: none;
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
    gap: 20px;
  }
  .cards :global(.prose) {
    margin: 0;
  }
  @media (max-width: 860px) {
    .top {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  @media (max-width: 640px) {
    .hero-title {
      font-size: 30px;
    }
  }
</style>
