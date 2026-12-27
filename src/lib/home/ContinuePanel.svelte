<script lang="ts">
  // The top panel of the track page: the lesson to do next with a read bar and its button, then the daily challenge with
  // the last three answers, then reviews due and the week. Until the data has loaded the parts show a neutral "loading",
  // never a guess ("0 reviews due", "opens once you've started a lesson").
  import { Icon, Mascot } from '../ui';
  import { wardrobe } from '../avatar/wardrobe.svelte';
  import { TRACK_LABELS, track, trackOf } from '../track.svelte';
  import { RULES } from '../progress/rules';
  import { agoText, type ContinueTarget, type MascotPose } from './model';
  import type { TodayDaily } from '../progress/dailyChallenge';
  import type { Language } from '../types';

  interface Recent {
    id: number;
    ok: boolean;
    text: string;
    ts: number;
  }
  interface Props {
    target: ContinueTarget | null;
    chapter: { n: number; title: string } | null;
    primer: { title: string; minutes: number } | null;
    needs?: { language: Language; upTo: number };
    /** 0..1 of the lesson's parts read, and its checks solved. */
    read: number;
    solved: number;
    checks: number;
    pose: MascotPose;
    daily: TodayDaily | null;
    dailyReady: boolean;
    recent: Recent[];
    attemptsReady: boolean;
    reviewsDue: number;
    nextDue: number | null;
    reviewsReady: boolean;
    week: { day: number; label: string; active: boolean; count: number }[];
    now: number;
    error: string | null;
  }
  let { target, chapter, primer, needs, read, solved, checks, pose, daily, dailyReady, recent, attemptsReady, reviewsDue, nextDue, reviewsReady, week, now, error }: Props = $props();

  // Worn scenes and frames (portrait slots from the Market) replace the yellow circle: the portrait is the picture.
  const worn = $derived(wardrobe.state.equipped[wardrobe.active] as { scene?: string; frame?: string });
  const portrait = $derived(!!(worn.scene || worn.frame));
  const dateText = (ts: number) => new Date(ts).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  const activeDays = $derived(week.filter((d) => d.count > 0).length);
  const weekChecks = $derived(week.reduce((a, d) => a + d.count, 0));
  const kicker = $derived(
    target ? `Up next${chapter ? ` · Chapter ${chapter.n}, ${chapter.title}` : ''}` : '',
  );
</script>

<section class="panel cont" data-testid="continue" data-tour="track-continue" aria-label="Continue">
  <div class="next">
    {#if portrait}
      <div class="portrait"><Mascot {pose} size={64} portrait /></div>
    {:else}
      <div class="mascot"><Mascot {pose} size={60} /></div>
    {/if}
    <div class="nbody">
      {#if target}
        <p class="kicker">{kicker}</p>
        <h2 class="display title" data-testid="continue-title">{primer ? `Start here: ${primer.title}` : target.title}</h2>
        {#if needs}
          <p class="prose needs" data-testid="home-needs">
            {TRACK_LABELS[track.current]} builds on {TRACK_LABELS[needs.language]}: if you are new to programming, start with
            <a href="#/track?track={needs.language}">{TRACK_LABELS[needs.language]} Chapter{needs.upTo ? `s 0 to ${needs.upTo}` : ' 0'}</a>.
          </p>
        {/if}
        <div class="bar" title="Read {Math.round(read * 100)}%"><i style:width="{read * 100}%"></i></div>
        {#if primer}
          <a class="btn primary" href="#/primer?track={track.current}">Read the primer</a>
          <span class="muted small side">about {primer.minutes} minutes, then <a href="#/lesson?id={target.lessonId}">lesson 1: {target.title}</a></span>
        {:else}
          <a class="btn primary" href="#/lesson?id={target.lessonId}">{target.kind === 'resume' ? 'Continue lesson' : 'Start lesson'}</a>
          <span class="muted small side">{solved} of {checks} checks solved</span>
        {/if}
      {:else if error}
        <p role="alert" class="prose">Could not load content: {error}</p>
      {:else}
        <p class="prose" role="status">Loading…</p>
      {/if}
    </div>
  </div>

  <div class="right" data-tour="track-today">
    <div class="col" data-testid="daily-card">
      <div class="row"><span>Daily challenge</span>{#if daily && !daily.done}<span class="chip">+{RULES.dailyBonus} XP</span>{/if}</div>
      {#if !dailyReady}
        <div class="muted small">Checking today's challenge…</div>
      {:else if daily}
        <div class="muted small">{daily.kind.label} · {TRACK_LABELS[trackOf(daily.question.id)]}{#if daily.done} · Done today · +{RULES.dailyBonus} XP{/if}</div>
        <a class="btn sm self" href="#/daily">{daily.done ? 'Done' : daily.tried ? 'Try again' : 'Play'}</a>
      {:else}
        <div class="muted small">Opens once you've started a lesson.</div>
      {/if}
      <div class="rhead" data-testid="recent">
        <p class="kicker">Recent answers</p>
        {#if !attemptsReady}
          <p class="muted small">Loading…</p>
        {:else if recent.length}
          <ul class="recent">
            {#each recent as r (r.id)}
              <li>
                <span class={r.ok ? 'ok' : 'no'}><Icon name={r.ok ? 'check' : 'cross'} size={18} label={r.ok ? 'Right' : 'Wrong'} /></span>
                <span title={r.text}>{r.text}</span>
                <span class="muted small">{agoText(r.ts, now)}</span>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="muted small">Your answers show up here.</p>
        {/if}
      </div>
    </div>

    <div class="col" data-testid="reviews">
      <div class="row">
        <span>Reviews due</span>
        {#if reviewsReady}<span class="badge" class:quiet={reviewsDue === 0} data-testid="reviews-due">{reviewsDue}</span>{/if}
      </div>
      {#if !reviewsReady}
        <div class="muted small">Checking reviews…</div>
      {:else if reviewsDue > 0}
        <a class="btn sm self" href="#/review">Review now</a>
      {:else}
        <div class="muted small">{nextDue ? `Nothing due. Next review ${dateText(nextDue)}.` : 'Practised concepts come back here.'}</div>
      {/if}
      <div class="row small"><span class="muted">This week</span><span>{activeDays}/7 days · {weekChecks} checks</span></div>
      <ol class="week" aria-label="This week">
        {#each week as d, i (d.day)}
          <li class:today={i === week.length - 1}>
            <span aria-hidden="true">{d.label}</span>
            <b class:on={d.count > 0}>{d.count || ''}</b>
            <span class="visually-hidden">{d.count ? `${d.count} checks` : 'no activity'}</span>
          </li>
        {/each}
      </ol>
    </div>
  </div>
</section>

<style>
  .cont {
    display: grid;
    grid-template-columns: minmax(0, calc((100% - 44px) * 3 / 7)) minmax(0, 1fr);
    gap: 22px;
    align-items: stretch;
  }
  .next {
    display: flex;
    gap: 16px;
    align-items: center;
    min-width: 0;
  }
  .mascot {
    flex: none;
    width: 84px;
    height: 84px;
    border: var(--border) solid var(--line);
    border-radius: 50%;
    background: var(--reward);
    display: grid;
    place-items: center;
    box-shadow: var(--shadow-small);
    overflow: hidden;
  }
  :global(:root[data-mode='dark']) .mascot {
    border-color: #05040a;
    box-shadow: 4px 4px 0 #05040a;
  }
  .portrait {
    flex: none;
    display: grid;
    place-items: center;
  }
  .nbody {
    min-width: 0;
  }
  .title {
    margin: 0;
    font-size: 40px;
    line-height: 1.05;
  }
  .needs {
    margin: 4px 0 0;
    font-size: 14px;
  }
  .nbody .bar {
    width: 220px;
    max-width: 100%;
    margin: 6px 0 10px;
  }
  .side {
    margin-left: 10px;
  }
  .right {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 22px;
  }
  .col {
    border-left: var(--border-thin) solid var(--hair);
    padding-left: 22px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    justify-content: center;
    min-width: 0;
  }
  .self {
    align-self: flex-start;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: var(--reward);
    color: #111;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 2px 8px;
  }
  .badge {
    background: var(--boss);
    color: var(--on-fill);
    border: var(--border-thin) solid var(--ink);
    border-radius: 12px;
    padding: 0 9px;
    font-size: 14px;
  }
  /* Nothing due: a plain count, not an alert. */
  .badge.quiet {
    background: transparent;
    color: var(--muted);
    border-color: var(--muted);
  }
  .week {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 6px;
  }
  .week li {
    text-align: center;
    font-size: 13px;
    color: var(--muted);
  }
  .week b {
    display: grid;
    place-items: center;
    height: 28px;
    margin-top: 2px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 4px;
    background: var(--locked);
    color: var(--ink);
    font-size: 14px;
  }
  .week b.on {
    background: var(--read);
    color: #111;
  }
  .week li.today b {
    outline: 3px solid var(--reward);
    outline-offset: 1px;
  }
  .rhead {
    margin-top: 6px;
    padding-top: 10px;
    border-top: 1px solid var(--hair);
  }
  .rhead .kicker {
    margin-bottom: 4px;
  }
  .rhead p {
    margin: 0;
  }
  .recent {
    margin: 2px 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 4px;
  }
  .recent li {
    display: grid;
    grid-template-columns: 20px minmax(0, 1fr) auto;
    gap: 8px;
    align-items: center;
    font-size: 14px;
  }
  .recent li span:nth-child(2) {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .recent .ok {
    color: var(--read);
  }
  .recent .no {
    color: var(--boss);
  }

  @media (max-width: 1200px) {
    .cont {
      grid-template-columns: 1fr;
    }
  }
  @media (max-width: 700px) {
    .right {
      grid-template-columns: 1fr;
    }
    .col {
      border-left: 0;
      padding-left: 0;
    }
    .title {
      font-size: 32px;
    }
  }
</style>
