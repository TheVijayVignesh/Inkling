<script lang="ts">
  // The start page: the mainland map (src/lib/home/world, direction A of docs/home-drafts/map-directions.html) under an
  // 80 px strip, fed by the learner's real progress through the adapter (src/lib/home/world/adapter.ts). Phones get
  // the scrolling portrait map. An island's plate is a real link to its track page; a click or Enter flies into the
  // landmark's own door (the door layer above the router, App.svelte), which opens onto the page.
  //
  // The learner's current track is the track of their most recent attempt (not the last track page opened). With no
  // attempts there is no current track: no Continue, no "You are here"; the strip invites a first island (Python or
  // JavaScript) and reviews, streak and the daily challenge stay hidden.
  import { onDestroy, tick } from 'svelte';
  import TopBar from '../lib/ui/TopBar.svelte';
  import MainlandMap from '../lib/home/world/MainlandMap.svelte';
  import PhoneMap from '../lib/home/world/PhoneMap.svelte';
  import TopStrip from '../lib/home/world/TopStrip.svelte';
  import NavStreak from '../lib/home/world/NavStreak.svelte';
  import AboutSection from '../lib/home/about/AboutSection.svelte';
  import { doorway } from '../lib/home/world/doorway.svelte';
  import { DOOR_MS } from '../lib/home/world/doors';
  import { continueToFrom, currentTrackId, mapTrackFrom, summaryFrom } from '../lib/home/world/adapter';
  import { stripState, type ContinueTo, type LearnerSummary, type MapTrack } from '../lib/home/world/model';
  import type { Travel } from '../lib/home/world/travel';
  import { progress } from '../lib/progress/progress.svelte';
  import { trackOf } from '../lib/track.svelte';
  import { createProgressStore, type StoredAttempt, type StoredBossRun } from '../lib/store/db';
  import { todayDaily, type TodayDaily } from '../lib/progress/dailyChallenge';
  import { RULES } from '../lib/progress/rules';
  import { bestRank } from '../lib/boss/engine';
  import { continueTarget, mascotPose } from '../lib/home/model';
  import { LISTED_LANGUAGES, TRACK_META, type ContentPack, type Language } from '../lib/types';

  /** Phones (narrower than this) get the scrolling portrait map. */
  const PHONE_BELOW = 700;
  const RANKS = ['S', 'A', 'B', 'C'];

  // The island the learner came back from (MainlandMap reads and clears the same key when it pulls back from it), and
  // whether they had chosen it from the keyboard (then focus goes back to it; see below).
  const KEYS = 'inkling.map.keys';
  let backFrom: string | null = null;
  try {
    backFrom = sessionStorage.getItem('inkling.map.back');
    if (sessionStorage.getItem(KEYS) !== '1') backFrom = null;
    sessionStorage.removeItem(KEYS);
    if (innerWidth < PHONE_BELOW) sessionStorage.removeItem('inkling.map.back');
  } catch {
    /* private mode */
  }
  let viaKeys = false;

  progress.ensure();

  // ---- the learner's history, read again whenever progress changes (an answer, a reset, a restore)
  let recent = $state.raw<StoredAttempt[]>([]);
  let total = $state(0);
  let runs = $state.raw<StoredBossRun[]>([]);
  let daily = $state.raw<TodayDaily | null>(null);
  let historyReady = $state(false);
  let seq = 0;
  let gone = false;
  onDestroy(() => (gone = true));

  const loaded = $derived(progress.tracks.length > 0);
  const available = (l: Language) => !!progress.packs[l];

  $effect(() => {
    const snaps = progress.snapshots;
    if (!loaded) return;
    const mine = ++seq;
    void (async () => {
      const store = createProgressStore();
      try {
        const [r, n, b] = await Promise.all([store.recentAttempts(200), store.countAttempts(), store.allBossRuns()]);
        if (gone || mine !== seq) return;
        // The daily challenge waits for the first answer: it would draw on a track the learner has not opened yet.
        const cur = currentTrackId(r, trackOf, (id) => countsAsCurrent(id as Language, snaps));
        let d: TodayDaily | null = null;
        if (cur) {
          const l = cur as Language;
          d = await todayDaily(store, Object.values(progress.packs) as ContentPack[], { pack: progress.packs[l]!, snapshot: snaps[l]! }).catch(() => null);
        }
        if (gone || mine !== seq) return;
        [recent, total, runs, daily] = [r, n, b, d];
        historyReady = true;
      } catch (e) {
        console.error('Home map: could not load progress', e);
        if (mine === seq) historyReady = true;
      } finally {
        await store.close();
      }
    })();
  });

  /** A track can be the current one when it is in this build and has been started. */
  function countsAsCurrent(l: Language, snaps = progress.snapshots): boolean {
    const s = snaps[l];
    return available(l) && !!s && (s.xp.total > 0 || Object.values(s.concepts).some((c) => c.answered > 0));
  }

  // ---- the map's props
  const rankOf = (l: Language): string | null => {
    const issues = progress.packs[l]?.issues ?? [];
    const ranks = issues.map((i) => bestRank(runs.filter((r) => r.issueId === i.id), i)).filter((r): r is string => !!r);
    return RANKS.find((r) => ranks.includes(r)) ?? null;
  };
  const tracks = $derived<MapTrack[]>(
    LISTED_LANGUAGES.map((l) => mapTrackFrom(l, TRACK_META[l].name, progress.snapshots[l], { available: available(l), bossRank: rankOf(l), hasBoss: !!progress.packs[l]?.issues.length })),
  );
  const currentId = $derived(currentTrackId(recent, trackOf, (id) => countsAsCurrent(id as Language)));

  const continueTo = $derived.by<ContinueTo | null>(() => {
    if (!currentId) return null;
    const l = currentId as Language;
    const pack = progress.packs[l];
    const snap = progress.snapshots[l];
    if (!pack || !snap) return null;
    const mt = tracks.find((x) => x.id === l);
    if (!mt) return null;
    return continueToFrom(mt, continueTarget(pack, recent.filter((a) => trackOf(a.questionId) === l), snap.concepts));
  });

  const snaps = $derived(progress.tracks.map((l) => progress.snapshots[l]).filter((s) => !!s));
  const summary = $derived<LearnerSummary>(
    summaryFrom({
      snapshots: snaps,
      continueTo,
      daily: currentId && daily ? { href: '#/daily', bonus: RULES.dailyBonus, done: daily.done } : null,
      bossRanks: progress.tracks
        .flatMap((l) => progress.packs[l]!.issues.map((i) => bestRank(runs.filter((r) => r.issueId === i.id), i)))
        .filter((r): r is string => !!r),
    }),
  );
  const strip = $derived(stripState(tracks, currentId, summary));
  const reviewsDue = $derived(tracks.reduce((n, t) => n + t.reviewsDue, 0));
  const celebrate = $derived(snaps.some((s) => s.celebrate));
  const pose = $derived(
    strip === 'all' ? 'cheering' : mascotPose({ totalAttempts: total, lastAttemptTs: recent[0]?.ts, reviewsDue, celebrate, now: Date.now() }),
  );
  // Streak: from the first answer on (the snapshot's streak counts answers in any track).
  const streak = $derived(currentId ? (snaps[0]?.streak.days ?? 0) : 0);
  const freeze = $derived(!!snaps[0]?.streak.freezeUsedThisWeek);

  const ready = $derived(loaded && historyReady);

  let width = $state(typeof innerWidth === 'number' ? innerWidth : 1280);
  const phone = $derived(width < PHONE_BELOW);
  const phoneReturn = doorway.takePhoneReturn();
  $effect(() => {
    if (ready && phone && phoneReturn !== null) {
      void tick().then(() => requestAnimationFrame(() => {
        if (!gone) window.scrollTo({ top: phoneReturn, behavior: 'instant' });
      }));
    }
  });

  // The map starts its travel into the island's door and the door layer follows it (or goes straight in when skipped).
  const toAbout = () =>
    document.getElementById('about')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

  const select = (id: string, how: { skipped: boolean; travel?: Travel }) => {
    try {
      sessionStorage.setItem(KEYS, viaKeys ? '1' : '0');
      sessionStorage.setItem('inkling.map.back', id);
    } catch {
      /* private mode: focus goes to the page heading on the way back */
    }
    return doorway.enter(id, `#/track?track=${id}`, { instant: how.skipped, travel: how.travel });
  };

  // The two first-island suggestions use the same map door. Other strip actions
  // (lessons, reviews etc.) remain ordinary deep links, as do modified clicks.
  function enterFromStrip(e: MouseEvent) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest('a[data-testid^="strip-start-"]');
    const id = a?.getAttribute('data-testid')?.slice('strip-start-'.length);
    const link = id ? document.querySelector<HTMLElement>(`a[data-testid="island-${id}"]`) : null;
    if (link) { e.preventDefault(); link.click(); }
  }

  // Back from a track the learner entered from the keyboard: once the map has pulled back, focus returns to the island
  // they left from (unless they have already moved it), so they carry on where they were. After a click it stays on
  // the page heading, as on any route change (a focused plate would stay lifted under a mouse user).
  let refocused = false;
  $effect(() => {
    if (!ready || refocused || !backFrom) return;
    refocused = true;
    const id = backFrom;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(() => {
      const a = document.activeElement;
      const link = document.querySelector<HTMLElement>(`a[data-testid="island-${id}"]`);
      if (link && (!a || a === document.body || a.tagName === 'H1')) link.focus({ preventScroll: true });
    }, reduced || phone ? 0 : DOOR_MS.back + 60);
    return () => clearTimeout(t);
  });
</script>

<svelte:window bind:innerWidth={width} onkeydown={() => (viaKeys = true)} onpointerdown={() => (viaKeys = false)} />

<TopBar>
  {#if progress.error}
    <span class="streak-error" role="alert">Progress unavailable: {progress.error}</span>
  {:else}
    <NavStreak days={streak} {freeze} />
  {/if}
</TopBar>

<main class="home" class:phone>
  <h1 class="visually-hidden">Your map</h1>
  {#if ready}
    <!-- The map's screen: strip and map fill the window, as before. What the place is follows below it. -->
    <div class="screen">
      <div role="presentation" onclick={enterFromStrip}><TopStrip {tracks} {currentId} {summary} /></div>
      <div class="frame" data-map-frame data-testid="world-map" data-tour="map">
        {#if phone}
          <PhoneMap {tracks} {currentId} {pose} onselect={select} />
        {:else}
          <MainlandMap {tracks} {currentId} {pose} onselect={select} />
        {/if}
      </div>
      <button type="button" class="what display" data-testid="about-hint" onclick={toAbout}>What is this place? <span aria-hidden="true">↓</span></button>
    </div>
    <AboutSection {tracks} {currentId} {summary} />
  {:else if progress.error && !loaded}
    <p class="load-error" role="alert">Your map could not be loaded: {progress.error}. Reload the page to try again.</p>
  {:else}
    <div class="screen">
      <div class="strip-wait" aria-hidden="true"></div>
      <div class="frame wait" data-testid="map-loading"><p role="status" class="visually-hidden">Loading your map…</p></div>
    </div>
  {/if}
</main>

<style>
  .screen {
    position: relative;
    display: flex;
    flex-direction: column;
    height: calc(100dvh - 60px);
    max-height: calc((100vw - 38px) * .8 + 102px);
    min-height: 480px;
    box-sizing: border-box;
    padding: 0 18px 18px 12px;
  }
  .home.phone .screen {
    height: auto;
    max-height: none;
    padding: 0;
  }
  /* The tab at the map's foot that leads down to the description. */
  .what {
    position: absolute;
    left: 50%;
    bottom: 0;
    z-index: 2;
    translate: -50% 0;
    padding: 7px 16px 4px;
    font-size: 21px;
    line-height: 1;
    white-space: nowrap;
    color: var(--ink);
    background: var(--panel);
    border: var(--border) solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    cursor: pointer;
  }
  .what:hover {
    translate: -50% 2px;
  }
  .home.phone .what {
    position: static;
    display: block;
    margin: 14px auto 0;
    translate: none;
  }
  .home.phone .frame {
    border-width: 4px 0 0;
    box-shadow: none;
  }
  .frame {
    flex: 1;
    min-height: 0;
    display: flex;
    border: 4px solid #111;
    box-shadow: 6px 6px 0 #111;
  }
  .frame > :global(*) {
    flex: 1;
    min-width: 0;
  }
  .frame.wait {
    background: var(--info);
  }
  .home.phone .frame.wait {
    min-height: 70vh;
  }
  .strip-wait {
    min-height: 84px;
  }
  .load-error {
    margin: 16px 0;
  }
  .streak-error {
    font-size: 14px;
  }
</style>
