<script lang="ts">
  // The start page: a world map with one island per listed track (src/lib/home/worldMap.ts), the mascot on the island
  // of the track used last, and a strip with Continue plus today's items across every track. An island opens that
  // track's own Today page (#/track?track=<id>). Narrow screens get a vertical trail of the same islands instead of a
  // shrunken map. The islands are one ordered list of links in trail order, so keyboard and screen-reader order match.
  import { PaperPanel, Mascot, ComicBadge } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import IslandArt from '../lib/home/IslandArt.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import { pendingGrades } from '../lib/grading/llm/pending.svelte';
  import { track, trackOf } from '../lib/track.svelte';
  import { createProgressStore, type StoredAttempt } from '../lib/store/db';
  import { todayDaily, type TodayDaily } from '../lib/progress/dailyChallenge';
  import { RULES } from '../lib/progress/rules';
  import { continueTarget, mascotPose } from '../lib/home/model';
  import { buildWorldMap, islandProgress, mascotIsland, pathCurve, STATE_WORDS } from '../lib/home/worldMap';
  import { LISTED_LANGUAGES, TRACK_META, type ContentPack, type Language } from '../lib/types';

  const map = buildWorldMap(LISTED_LANGUAGES.map((l) => ({ id: l, name: TRACK_META[l].name })));
  const byId = new Map(map.islands.map((i) => [i.id, i]));
  const nameOf = (id: string) => byId.get(id)?.name ?? id;

  let recent = $state<StoredAttempt[]>([]);
  let total = $state(0);
  let attemptsReady = $state(false);
  let daily = $state<TodayDaily | null>(null);
  let dailyReady = $state(false);

  async function init() {
    try {
      const store = createProgressStore();
      [recent, total] = await Promise.all([store.recentAttempts(200), store.countAttempts()]);
      attemptsReady = true;
      await progress.ensure();
      const l = hereLang ?? track.current;
      const cur = progress.packs[l];
      const snap = progress.snapshots[l];
      if (cur && snap) daily = await todayDaily(store, Object.values(progress.packs) as ContentPack[], { pack: cur, snapshot: snap });
      await store.close();
    } catch (e) {
      console.error('World map: could not load progress', e);
    }
    dailyReady = true;
  }
  init();

  // Packs load once for the whole app; until then every island is shown as a link with "Checking…".
  const loaded = $derived(progress.tracks.length > 0 || !!progress.error);
  const available = (id: string) => !loaded || !!progress.packs[id as Language];
  const here = $derived(loaded ? mascotIsland(map.islands, track.current, (id) => !!progress.packs[id as Language]) : track.current);
  const hereLang = $derived(here as Language | null);
  const prog = $derived(
    Object.fromEntries(map.islands.map((i) => [i.id, progress.snapshots[i.id as Language] ? islandProgress(progress.snapshots[i.id as Language]!) : null])),
  );

  // Continue: the last-used track's next lesson. A track not started yet opens its own page (which offers the primer).
  const target = $derived.by(() => {
    if (!hereLang || !attemptsReady) return null;
    const pack = progress.packs[hereLang];
    const snap = progress.snapshots[hereLang];
    if (!pack || !snap) return null;
    return continueTarget(
      pack,
      recent.filter((a) => trackOf(a.questionId) === hereLang),
      snap.concepts,
    );
  });
  const reviews = $derived(
    LISTED_LANGUAGES.map((l) => ({ l, due: progress.snapshots[l]?.reviews.due.length ?? 0 })).filter((r) => r.due > 0),
  );
  const reviewsDue = $derived(reviews.reduce((n, r) => n + r.due, 0));
  const celebrate = $derived(LISTED_LANGUAGES.some((l) => progress.snapshots[l]?.celebrate));
  const pose = $derived(mascotPose({ totalAttempts: total, lastAttemptTs: recent[0]?.ts, reviewsDue, celebrate, now: Date.now() }));

  const metaText = (id: string) => {
    const p = prog[id];
    if (!p) return available(id) ? 'Checking…' : 'Not available in this build';
    if (p.state === 'not-started') return `${p.concepts} ${p.concepts === 1 ? 'concept' : 'concepts'}`;
    return `Level ${p.level} · Stage ${p.stage}`;
  };
  const pct = (n: number) => `${n}%`;
  const at = (x: number, y: number) => `left:${(x / map.width) * 100}%;top:${(y / map.height) * 100}%`;
</script>

<TopBar><HeaderProgress /></TopBar>

<main class="world">
  <div class="intro">
    <h1 class="display">Your map</h1>
    <p class="lead">One island per language. Paths suggest an order; every island is open.</p>
  </div>

  <PaperPanel class="strip" compact data-testid="continue-strip" aria-label="Continue and today">
    <div class="strip-row">
      <div class="cont" data-testid="continue-cell">
        {#if target && hereLang}
          <p class="kicker">Continue</p>
          {#if target.kind === 'start'}
            <a class="go" href="#/track?track={hereLang}" data-testid="continue-link">Start {TRACK_META[hereLang].name} · {target.title}</a>
          {:else}
            <a class="go" href="#/lesson?id={target.lessonId}" data-testid="continue-link">Continue {TRACK_META[hereLang].name} · {target.title}</a>
          {/if}
        {:else if loaded && !hereLang}
          <p class="prose">No language is available in this build.</p>
        {:else}
          <p class="prose" role="status">Loading…</p>
        {/if}
      </div>
      <ul class="today" aria-label="Today">
        <li data-testid="today-daily">
          {#if !dailyReady}
            <span class="muted">Checking today's challenge…</span>
          {:else if daily?.done}
            <span>Daily challenge</span> <ComicBadge tone="reward">Done today</ComicBadge>
          {:else if daily}
            <a href="#/daily">{daily.tried ? 'Try the daily challenge again' : 'Daily challenge'}</a>
            <ComicBadge tone="reward">+{RULES.dailyBonus} XP</ComicBadge>
            <span class="muted">{TRACK_META[trackOf(daily.question.id)].name}</span>
          {:else}
            <span class="muted">Daily challenge opens once you've started a lesson</span>
          {/if}
        </li>
        <li data-testid="today-reviews">
          {#if !loaded}
            <span class="muted">Checking reviews…</span>
          {:else if reviews.length}
            {#each reviews as r, k (r.l)}
              {#if k}<span aria-hidden="true">·</span>{/if}
              <a href="#/review?track={r.l}">{r.due} {TRACK_META[r.l].name} {r.due === 1 ? 'review' : 'reviews'} due</a>
            {/each}
          {:else}
            <span>No reviews due</span>
          {/if}
        </li>
        {#if pendingGrades.count > 0}
          <li data-testid="today-pending">
            <span>{pendingGrades.count} {pendingGrades.count === 1 ? 'answer' : 'answers'} waiting for a grade</span>
            <button type="button" class="linkish" disabled={pendingGrades.running} onclick={() => void pendingGrades.run()}>
              {pendingGrades.running ? 'Grading…' : 'Grade now'}
            </button>
          </li>
        {/if}
      </ul>
    </div>
  </PaperPanel>

  <section class="map-frame" aria-labelledby="map-title" data-testid="world-map">
    <h2 id="map-title" class="visually-hidden">Languages</h2>
    <div class="map" style:--map-ratio="{map.width} / {map.height}">
      <svg class="sea" viewBox="0 0 {map.width} {map.height}" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern id="sea-dots" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="2.2" fill="#111111" opacity="0.12" />
            <circle cx="12" cy="12" r="2.2" fill="#111111" opacity="0.12" />
          </pattern>
          <marker id="route-head" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 Z" fill="#111111" />
          </marker>
        </defs>
        <rect width={map.width} height={map.height} fill="var(--info)" />
        <rect width={map.width} height={map.height} fill="url(#sea-dots)" />
        <g fill="none" stroke="#111111" stroke-width="2.5" stroke-linecap="round" opacity="0.55">
          <path d="M250 210 q10 -8 20 0 q10 8 20 0" />
          <path d="M520 380 q10 -8 20 0 q10 8 20 0" />
          <path d="M770 300 q10 -8 20 0" />
          <path d="M240 560 q10 -8 20 0 q10 8 20 0" />
          <path d="M520 220 q10 -8 20 0" />
        </g>
        <!-- A little boat in open water -->
        <g transform="translate(560 330)" stroke="#111111" stroke-width="2.5" stroke-linejoin="round">
          <path d="M-26 0 L26 0 L18 12 L-18 12 Z" fill="#9a6634" />
          <path d="M0 0 V-38 L22 -6 Z" fill="#ffffff" />
          <path d="M-2 -34 L-18 -6 L-2 -6 Z" fill="var(--reward)" />
          <path d="M-34 16 q6 -5 12 0 q6 5 12 0 M12 16 q6 -5 12 0 q6 5 12 0" fill="none" />
        </g>
        <!-- Compass rose -->
        <g transform="translate({map.width - 48} {map.height - 52})" stroke="#111111" stroke-width="2" stroke-linejoin="round">
          <circle r="22" fill="var(--panel-fixed, #ffffff)" />
          <path d="M0 -30 L6 0 L0 30 L-6 0 Z" fill="var(--reward)" />
          <path d="M-30 0 L0 -6 L30 0 L0 6 Z" fill="#ffffff" />
          <text y="-34" text-anchor="middle" font-size="14" font-family="var(--font-display)" fill="#111111" stroke="none">N</text>
        </g>
        {#each map.paths as p (p.from + p.to)}
          {@const a = byId.get(p.from)!}
          {@const b = byId.get(p.to)!}
          <path class="route" d={pathCurve(a, b)} data-route="{p.from}-{p.to}" fill="none" stroke="#111111" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round" marker-end="url(#route-head)" />
        {/each}
      </svg>

      <ol class="islands">
        {#each map.islands as isl, k (isl.id)}
          {@const p = prog[isl.id]}
          {@const ok = available(isl.id)}
          {@const isHere = here === isl.id}
          <li class="isle" style={at(isl.x, isl.y)} class:here={isHere} class:chained={isl.after.length > 0} data-state={p?.state ?? 'unknown'}>
            <svelte:element
              this={ok ? 'a' : 'span'}
              class="isle-link"
              href={ok ? `#/track?track=${isl.id}` : undefined}
              data-testid="island-{isl.id}"
              aria-current={isHere && ok ? 'location' : undefined}
            >
              <span class="art">
                <IslandArt art={isl.art} flip={k % 2 === 1} size={150} />
                {#if isHere}<span class="mascot" class:east={isl.x < map.width / 2} data-testid="map-mascot"><Mascot {pose} size={60} /></span>{/if}
              </span>
              <span class="plaque">
                <span class="name display">{isl.name}</span>
                {#if isHere}<span class="you">You are here</span>{/if}
                <span class="meta">{metaText(isl.id)}</span>
                {#if p}
                  <span class="meter" aria-hidden="true"><i style:width={pct(p.percent)}></i></span>
                  <span class="state" data-state={p.state}>
                    {#if p.state === 'complete'}<span aria-hidden="true">★ </span>{/if}{STATE_WORDS[p.state]}{#if p.state !== 'not-started'}{` · ${p.percent}%`}{/if}
                  </span>
                {/if}
                {#if isl.after.length}
                  <span class="after">after {isl.after.map(nameOf).join(', ')}</span>
                {/if}
              </span>
            </svelte:element>
          </li>
        {/each}
      </ol>
    </div>
    <p class="legend">Dotted routes show a suggested order: start at the tail of a route. Nothing is locked.</p>
  </section>
</main>

<style>
  .world {
    container: world / inline-size;
    max-width: 1400px;
    margin: 0 auto;
    padding: 16px clamp(16px, 2vw, 40px) 40px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .intro {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 16px;
  }
  h1 {
    margin: 0;
    font-size: 40px;
    line-height: 1;
  }
  .lead {
    margin: 0;
    padding: 2px 10px;
    font-size: 15px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }

  /* Continue and today */
  .strip-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 28px;
  }
  .cont {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }
  .kicker,
  .muted {
    margin: 0;
    color: var(--muted);
    font-size: 14px;
  }
  .prose {
    margin: 0;
  }
  .go {
    display: inline-block;
    padding: 8px 16px;
    min-height: 44px;
    box-sizing: border-box;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border) solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    font-size: 18px;
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  .go:hover {
    transform: translate(-1px, -1px);
    box-shadow: 5px 5px 0 var(--line);
  }
  .today {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
    flex: 1 1 280px;
  }
  .today li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 8px;
  }
  .today a {
    color: var(--ink);
  }
  .linkish {
    font: inherit;
    color: var(--ink);
    background: none;
    border: 0;
    padding: 0;
    text-decoration: underline;
    cursor: pointer;
  }
  .linkish:disabled {
    cursor: default;
    text-decoration: none;
  }

  /* The map */
  .map-frame {
    /* Fits a laptop screen: never taller than the window below the strip, never narrower than the wide layout needs. */
    width: min(100%, max(760px, calc((100vh - 230px) * 1000 / 620)));
    margin: 0 auto;
  }
  .map {
    position: relative;
    aspect-ratio: var(--map-ratio);
    border: var(--border) solid var(--line);
    border-radius: 10px;
    box-shadow: var(--shadow);
    overflow: hidden;
    background: var(--info);
  }
  .sea {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
  .islands {
    list-style: none;
    margin: 0;
    padding: 0;
    position: absolute;
    inset: 0;
  }
  .isle {
    position: absolute;
    width: 18%;
    transform: translate(-50%, -42%);
  }
  .isle-link {
    display: flex;
    flex-direction: column;
    align-items: center;
    color: var(--ink);
    text-decoration: none;
    border-radius: 10px;
    outline-offset: 2px;
  }
  .art {
    position: relative;
    width: 96%;
  }
  .art :global(svg) {
    width: 100%;
    height: auto;
  }
  a.isle-link:hover .plaque,
  a.isle-link:focus-visible .plaque {
    transform: translate(-1px, -2px);
    box-shadow: 5px 5px 0 var(--line);
  }
  a.isle-link:hover .name {
    text-decoration: underline;
  }
  a.isle-link:focus-visible {
    outline: 3px solid var(--line);
    background: rgb(255 255 255 / 0.35);
  }
  .plaque {
    margin-top: -8%;
    width: 92%;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    padding: 4px 6px 6px;
    text-align: center;
    background: var(--panel);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    font-size: 13px;
    line-height: 1.2;
    transition:
      transform var(--press-ms),
      box-shadow var(--press-ms);
  }
  .here .plaque {
    border-width: 3px;
  }
  .name {
    font-size: 22px;
    line-height: 1;
  }
  .you {
    padding: 0 6px;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border-thin) solid var(--line);
    border-radius: 99px;
    font-size: 12px;
  }
  .meter {
    display: block;
    width: 80%;
    height: 8px;
    margin: 2px 0;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: 3px;
    overflow: hidden;
  }
  .meter i {
    display: block;
    height: 100%;
    background: var(--reward);
  }
  .state[data-state='complete'] {
    padding: 0 6px;
    color: var(--on-fill);
    background: var(--reward);
    border-radius: 99px;
  }
  .after {
    color: var(--muted);
    font-size: 12px;
  }
  span.isle-link .plaque {
    background: var(--locked);
  }
  /* Stands on the left shore of its island. */
  .mascot {
    position: absolute;
    z-index: 1;
    left: -22%;
    bottom: 22%;
    pointer-events: none;
  }
  /* Islands on the west half: the mascot stands on the east shore, so it never leaves the map. */
  .mascot.east {
    left: auto;
    right: -22%;
  }
  .legend {
    margin: 12px 0 0;
    padding: 6px 10px;
    font-size: 14px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }

  @media (prefers-reduced-motion: reduce) {
    .plaque,
    .go {
      transition: none;
    }
    a.isle-link:hover .plaque,
    a.isle-link:focus-visible .plaque,
    .go:hover {
      transform: none;
    }
  }

  /* Narrow: the same islands as a vertical trail of cards (no shrunken map). Chained islands hang off the one before
     them with a dotted route, so the suggested order still reads top to bottom. */
  @container world (max-width: 719px) {
    h1 {
      font-size: 32px;
    }
    .map-frame {
      width: 100%;
    }
    .map {
      aspect-ratio: auto;
      padding: 12px;
      border-radius: 8px;
    }
    .sea .route,
    .sea g {
      display: none;
    }
    .islands {
      position: static;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .isle {
      position: relative;
      left: auto !important;
      top: auto !important;
      width: auto;
      transform: none;
    }
    .isle.chained {
      margin-left: 28px;
    }
    .isle.chained::before {
      content: '';
      position: absolute;
      left: -16px;
      top: -16px;
      height: calc(50% + 16px);
      width: 14px;
      border-left: 4px dotted #111111;
      border-bottom: 4px dotted #111111;
      border-bottom-left-radius: 10px;
    }
    .isle-link {
      flex-direction: row;
      align-items: stretch;
      gap: 0;
      background: var(--panel);
      border: var(--border-thin) solid var(--line);
      border-radius: var(--radius);
      box-shadow: var(--shadow-small);
      min-height: 72px;
    }
    span.isle-link {
      background: var(--locked);
    }
    .art {
      flex: none;
      width: 92px;
      display: grid;
      place-items: center;
      background: var(--info);
      border-right: var(--border-thin) solid var(--line);
      padding: 4px;
    }
    .plaque {
      margin: 0;
      flex: 1;
      min-width: 0;
      align-items: flex-start;
      text-align: left;
      border: 0;
      box-shadow: none;
      background: transparent;
      padding: 8px 10px;
    }
    span.isle-link .plaque {
      background: transparent;
    }
    a.isle-link:hover .plaque,
    a.isle-link:focus-visible .plaque {
      transform: none;
      box-shadow: none;
    }
    .meter {
      width: 100%;
      max-width: 220px;
    }
    .mascot,
    .mascot.east {
      left: auto;
      right: -6px;
      bottom: auto;
      top: -14px;
    }
    .here .plaque {
      padding-right: 60px;
    }
  }
</style>
