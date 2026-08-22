<script lang="ts">
  import QuotaPanel from '../lib/ui/QuotaPanel.svelte';
  import { InkButton, PaperPanel, ComicBadge, Mascot, LockNote } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import BossList from '../lib/boss/BossList.svelte';
  import { createProgressStore, type StoredAttempt } from '../lib/store/db';
  import { continueTarget, mascotPose, stageCards, STAGE_TITLES } from '../lib/home/model';
  import { settingsDialog } from '../lib/settings.svelte';
  import { LANGUAGES } from '../lib/types';
  import { track, trackOf, TRACK_LABELS, TRACK_BLURBS } from '../lib/track.svelte';
  import { todayDaily, type TodayDaily } from '../lib/progress/dailyChallenge';
  import { RULES } from '../lib/progress/rules';
  import type { ContentPack } from '../lib/types';

  // Real data for the active track (the track picker switches it): its pack, stored attempts and progress snapshot.
  const pack = $derived(progress.pack);
  let recentAll = $state<StoredAttempt[]>([]);
  let daily = $state<TodayDaily | null>(null);
  const recent = $derived(recentAll.filter((a) => trackOf(a.questionId) === track.current));
  let total = $state(0);
  let error = $state<string | null>(null);

  async function init() {
    try {
      const store = createProgressStore();
      [recentAll, total] = await Promise.all([store.recentAttempts(200), store.countAttempts()]);
      await progress.ensure();
      if (progress.error) error = progress.error;
      else if (progress.pack && progress.snapshot)
        daily = await todayDaily(store, Object.values(progress.packs) as ContentPack[], { pack: progress.pack, snapshot: progress.snapshot });
      await store.close();
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }
  init();

  const snap = $derived(progress.snapshot);
  const target = $derived(pack ? continueTarget(pack, recent) : null);
  const stages = $derived(stageCards(snap?.stages));
  const reviewsDue = $derived(snap?.reviews.due.length ?? 0);
  const nextDue = $derived(snap?.reviews.nextDue ?? null);
  const bossUnlocked = $derived(!!snap?.stages[3]?.unlocked);
  const pose = $derived(
    mascotPose({ totalAttempts: total, lastAttemptTs: recent[0]?.ts, reviewsDue, celebrate: !!snap?.celebrate, now: Date.now() }),
  );
  const dateText = (ts: number) => new Date(ts).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  const poseText = {
    idle: 'Ready when you are.',
    cheering: 'Nice work!',
    thinking: 'Some reviews are waiting.',
    sleeping: 'Nothing done today yet.',
    fighting: 'Ready for a fight.',
  } as const;
</script>

<TopBar>
  <HeaderProgress />
</TopBar>

<main>
  <h1 class="visually-hidden">Inkling home</h1>

  {#if error}
    <p role="alert" class="error">Could not load content: {error}</p>
  {/if}

  <PaperPanel title="Continue" class="hero" data-testid="continue">
    <div class="hero-body">
      <Mascot {pose} size={112} />
      <div class="hero-text">
        {#if target}
          <p class="kicker">Stage {target.stage} · {STAGE_TITLES[target.stage]}</p>
          <p class="hero-title display" data-testid="continue-title">
            {target.kind === 'resume' ? 'Pick up' : 'Start'}: {target.title}
          </p>
          <p class="prose mascot-line">{poseText[pose]}</p>
          <InkButton class="hero-button" onclick={() => (location.hash = `#/lesson?id=${target!.lessonId}`)}>
            {target.kind === 'resume' ? 'Continue lesson' : 'Start lesson'}
          </InkButton>
        {:else if !error}
          <p class="prose">Loading…</p>
        {/if}
      </div>
    </div>
  </PaperPanel>

  <PaperPanel title="Language">
    <div class="langs" role="group" aria-label="Choose a track">
      {#each LANGUAGES as l (l)}
        {@const p = progress.packs[l]}
        {@const sn = progress.snapshots[l]}
        {#if p}
          <button
            type="button"
            class="lang"
            class:active={track.current === l}
            aria-pressed={track.current === l}
            data-testid="lang-{l}"
            onclick={() => track.set(l)}
          >
            <span class="lang-name">{TRACK_LABELS[l]}{#if sn}<span class="lang-level"> · LV {sn.xp.level}</span>{/if}</span>
            <span class="lang-blurb">{TRACK_BLURBS[l]}</span>
            <span class="lang-size">{p.concepts.length} concepts · {p.questions.length} questions · {p.issues.length} bosses</span>
          </button>
        {:else if progress.packs.js}
          <div class="lang locked" data-testid="lang-{l}">
            <span>{TRACK_LABELS[l]}</span>
            <LockNote requirement="Not available in this build" />
          </div>
        {/if}
      {/each}
    </div>
  </PaperPanel>

  <section aria-labelledby="stages-h" class="section">
    <div class="section-head">
      <h2 id="stages-h" class="display">Stage path</h2>
    </div>
    <ol class="stages">
      {#each stages as s (s.stage)}
        <li>
          <PaperPanel title="Stage {s.stage}: {s.title}" level={3} locked={s.locked} data-testid="stage-{s.stage}">
            {#if s.stage < 4}<p class="mastery">Mastery {s.mastery === null ? '—' : `${s.mastery}%`}</p>{/if}
            {#if s.locked && s.requirement}
              <LockNote requirement={s.requirement} />
            {:else if s.stage === 4}
              <ComicBadge tone="plain">Open</ComicBadge>
            {:else if s.cleared}
              <ComicBadge>Cleared</ComicBadge>
            {:else}
              <ComicBadge tone="plain">Open</ComicBadge>
            {/if}
            <!-- The whole card opens the stage overview (stretched link). -->
            <a class="stage-link" href="#/stage?n={s.stage}">{s.locked ? 'How to unlock' : 'View stage'} <span aria-hidden="true">→</span><span class="visually-hidden">: Stage {s.stage}</span></a>
          </PaperPanel>
        </li>
      {/each}
    </ol>
  </section>

  <div class="cards">
    <PaperPanel title="Reviews due" level={2} data-testid="reviews">
      <p class="big display" data-testid="reviews-due">{reviewsDue}</p>
      {#if reviewsDue > 0}
        <InkButton onclick={() => (location.hash = '#/review')}>Start review</InkButton>
      {:else if nextDue}
        <p class="prose">Nothing due. Next review {dateText(nextDue)}.</p>
      {:else}
        <p class="prose">Concepts you've practised come back here when they're due.</p>
      {/if}
    </PaperPanel>

    <PaperPanel title="Daily challenge" level={2} data-testid="daily-card">
      {#if daily}
        <p class="prose daily-kind">{daily.kind.label} · {TRACK_LABELS[trackOf(daily.question.id)]}</p>
        {#if daily.done}
          <p><ComicBadge tone="reward">Done today · +{RULES.dailyBonus} XP</ComicBadge></p>
          <p class="prose">A new one tomorrow.</p>
        {:else}
          <p class="prose">One short question from what you've unlocked. Optional; +{RULES.dailyBonus} XP for getting it right today.</p>
          <InkButton onclick={() => (location.hash = '#/daily')}>{daily.tried ? 'Try again' : "Take today's challenge"}</InkButton>
        {/if}
      {:else}
        <p class="prose">One short question a day from what you've unlocked, once you've opened a lesson.</p>
      {/if}
    </PaperPanel>

    <PaperPanel title="Boss gallery" level={2} locked={!bossUnlocked} data-testid="boss-gallery">
      {#if pack?.issues.length}
        <BossList issues={pack.issues} unlocked={bossUnlocked} />
      {:else}
        <p class="prose">No bosses yet.</p>
      {/if}
    </PaperPanel>

    <PaperPanel title="Skill map" level={2} data-testid="skill-map-card">
      <p class="prose">Every concept, what it needs, and how well you know it.</p>
      <InkButton variant="secondary" onclick={() => (location.hash = '#/skills')}>Open skill map</InkButton>
    </PaperPanel>
  </div>

  <footer>
    <PaperPanel title="Provider quotas" level={2} compact data-testid="quota-card">
      <QuotaPanel compact />
      <p class="note">Full usage table in Settings.</p>
    </PaperPanel>
    <div class="footer-links">
      <InkButton variant="secondary" onclick={() => (settingsDialog.open = true)}>Settings</InkButton>
      {#if import.meta.env.DEV}
        <nav aria-label="Developer">
          <span class="note">Dev:</span>
          <a href="#/gallery">Component gallery</a>
          <a href="#/dev/m1">M1 harness</a>
        </nav>
      {/if}
    </div>
  </footer>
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
  .hero-body {
    display: flex;
    align-items: center;
    gap: 20px;
    flex-wrap: wrap;
  }
  .hero-text {
    flex: 1;
    min-width: 220px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }
  .kicker {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
  .hero-title {
    margin: 0;
    font-size: 40px;
    line-height: 1.05;
  }
  .mascot-line {
    margin: 0 0 6px;
  }
  :global(.hero-button) {
    font-size: 20px;
    padding: 10px 24px;
  }
  .note {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
  .langs {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  .lang {
    font: inherit;
    color: var(--ink);
    min-height: 44px;
    padding: 8px 14px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    flex: 1 1 240px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    text-align: left;
  }
  button.lang {
    background: var(--panel);
    cursor: pointer;
  }
  button.lang:hover {
    box-shadow: var(--shadow-small);
  }
  .lang.active {
    color: var(--on-fill);
    background: var(--reward);
    box-shadow: var(--shadow-small);
  }
  .lang-name {
    font-size: 18px;
    font-weight: 700;
  }
  .lang-blurb,
  .lang-size {
    font-size: 14px;
  }
  .lang.locked {
    display: flex;
    flex-direction: column;
    gap: 2px;
    color: var(--ink);
    background: var(--locked);
    border-style: dashed;
  }
  .section-head {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 12px;
  }
  .section-head h2 {
    margin: 0;
    font-size: 28px;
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
  }
  .mastery {
    margin: 0;
  }
  .stages li > :global(*) {
    position: relative;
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
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
    gap: 20px;
  }
  .cards :global(.prose) {
    margin: 0;
  }
  .big {
    font-size: 44px;
    margin: 0;
    line-height: 1;
  }
  footer {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 20px;
    align-items: start;
  }
  .footer-links {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 10px;
  }
  .footer-links nav {
    display: flex;
    gap: 10px;
    align-items: center;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 4px 10px;
  }
  .footer-links a {
    color: var(--ink);
  }
  @media (max-width: 640px) {
    footer {
      grid-template-columns: 1fr;
    }
    .footer-links {
      align-items: flex-start;
    }
    .hero-title {
      font-size: 32px;
    }
  }
</style>
