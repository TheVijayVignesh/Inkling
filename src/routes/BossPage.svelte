<script lang="ts">
  // Boss fight (#/boss?id=<issue>): intro and past runs, the fight itself (The Study's workspace with the issue on
  // the right and HP/stamina on top), and the debrief (#/boss?id=<issue>&run=<run id>).
  import { track, trackOf } from '../lib/track.svelte';
  import { InkButton, LockNote, PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import TourButton from '../lib/tour/TourButton.svelte';
  import { tour } from '../lib/tour/tour.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import Workspace from '../lib/ide/Workspace.svelte';
  import BossArena from '../lib/boss/BossArena.svelte';
  import BossPanel from '../lib/boss/BossPanel.svelte';
  import BossDebrief from '../lib/boss/BossDebrief.svelte';
  import { Study } from '../lib/ide/study.svelte';
  import { loadSession, saveSession } from '../lib/ide/session';
  import { bossEntry } from '../lib/ide/entry';
  import { BossFight } from '../lib/boss/fight.svelte';
  import { bestRank, newRun, rankRun, runState, OBJECTIVES, type BossRun } from '../lib/boss/engine';
  import { progress } from '../lib/progress/progress.svelte';
  import { stageRequirement } from '../lib/progress/engine';
  import { RULES } from '../lib/progress/rules';
  import { createContentLoader } from '../lib/content/loader';
  import { createProgressStore, type StoredBossRun } from '../lib/store/db';
  import { router } from '../lib/router.svelte';
  import type { Issue, Repo } from '../lib/types';
  import BossSprite from '../lib/boss/art/BossSprite.svelte';
  import { artFor } from '../lib/boss/art';

  const loader = createContentLoader();
  const store = createProgressStore();
  const B = RULES.boss;
  const END_PAUSE_MS = 1300;

  let issue = $state<Issue | null>(null);
  let repo = $state.raw<Repo | null>(null);
  let runs = $state<StoredBossRun[]>([]);
  let fight = $state<BossFight | null>(null);
  let study = $state<Study | null>(null);
  let error = $state<string | null>(null);
  let ready = $state(false);
  let starting = $state(false);
  let startError = $state<string | null>(null);
  // A fight that ended by itself (boss defeated, out of lives, every objective answered) waits on its result card until
  // the learner opens the debrief; ending it with "End fight…" was already confirmed, so that goes straight there.
  let ended = $state<BossFight | null>(null);
  let focusDebrief = false;
  let debriefHeading = $state<HTMLElement | null>(null);
  let endCard = $state<HTMLElement | null>(null);

  const runId = $derived(router.query.run ? Number(router.query.run) : null);
  const stored = $derived(runId !== null ? (runs.find((r) => r.id === runId) ?? null) : null);
  // A finished run in the debrief can still have written grades to settle (pending, or held for review).
  let review = $state<BossFight | null>(null);
  $effect(() => {
    const r = stored;
    review = r && r.endedAt !== null && issue && repo ? new BossFight(r, issue, repo, store) : null;
  });
  const viewed = $derived(review?.run ?? stored);
  const RETRY_MS = 120_000;
  // Pending written grades are retried every two minutes and when the window regains focus.
  $effect(() => {
    const f = fight ?? review;
    if (!f) return;
    const tick = () => void f.retryPending();
    const id = setInterval(tick, RETRY_MS);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', tick);
    };
  });
  const unlocked = $derived(!!progress.snapshot?.stages[3]?.unlocked);

  async function init() {
    try {
      track.set(trackOf(router.query.id));
      await progress.ensure();
      const pack = progress.pack!;
      issue = pack.issues.find((i) => i.id === router.query.id) ?? null;
      if (issue) {
        repo = await loader.loadRepo(track.current, issue.repoId);
        runs = await store.bossRuns(issue.id);
        const active = [...runs].reverse().find((r) => r.endedAt === null);
        // Not during the tour: it only shows the page, and resuming a fight would record in its run.
        if (active && runId === null && unlocked && !tour.active) openFight(active, false);
      }
      ready = true;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }
  init();

  function openFight(run: BossRun, fresh: boolean) {
    const f = new BossFight(run, issue!, repo!, store);
    const s = new Study(repo!, store);
    s.pinFilter = (p) => p.ts >= run.startedAt;
    s.ontrack = f.record;
    s.loadPins();
    const saved = fresh ? null : loadSession(repo!.id, repo!.files);
    if (saved) s.restore(saved);
    else {
      // The boss's own starting file when it names one, else the language's entry (the Inkling driver of C, C++, Python and
      // Rust; index/main of JS), else the first source file: never LICENSE.
      const named = issue!.entry && repo!.files[issue!.entry] !== undefined ? issue!.entry : undefined;
      const entry = named ?? bossEntry(Object.keys(repo!.files), repo!.build);
      if (entry) s.goTo({ file: entry, line: 1 }, false);
    }
    // After a reload, count the file in front only if it isn't already the last recorded visit.
    const lastOpen = [...run.telemetry].reverse().find((t) => t.kind === 'open');
    if (saved?.active && (!lastOpen || lastOpen.kind !== 'open' || lastOpen.file !== saved.active)) s.track({ kind: 'open', file: saved.active });
    else if (saved?.active) s.markOpened(saved.active);
    fight = f;
    study = s;
  }

  async function start() {
    if (!issue || !repo) return;
    starting = true;
    startError = null;
    try {
      // A new fight starts clean: no suspects pinned, no tabs from an earlier fight.
      await store.clearPins(repo.id);
      saveSession(repo.id, { tabs: [], active: null, cursors: {} });
      const run = await store.saveBossRun(newRun(issue.id, Date.now()));
      runs = [...runs, run];
      if (runId !== null) location.hash = `#/boss?id=${issue.id}`;
      openFight(run, true);
    } catch (e) {
      startError = `Couldn't start the fight: ${e instanceof Error ? e.message : String(e)}. Try again.`;
    } finally {
      starting = false;
    }
  }

  async function openDebrief(f: BossFight) {
    runs = await store.bossRuns(f.issue.id);
    ended = null;
    fight = null;
    study = null;
    focusDebrief = true;
    location.hash = `#/boss?id=${f.issue.id}&run=${f.run.id}`;
  }

  // When the fight ends, let the last blows land, then show the result card (or the debrief, after "End fight…").
  $effect(() => {
    const f = fight;
    if (!f || !f.state.over || ended === f) return;
    f.saveNow().then(async () => {
      for (let i = 0; f.animating && i < 100; i++) await new Promise((r) => setTimeout(r, 100));
      if (fight !== f) return;
      if (f.run.endReason === 'ended') return void openDebrief(f);
      await new Promise((r) => setTimeout(r, END_PAUSE_MS));
      if (fight === f) ended = f;
    });
  });
  $effect(() => {
    if (ended && endCard) endCard.querySelector('button')?.focus();
  });
  $effect(() => {
    if (focusDebrief && debriefHeading) {
      focusDebrief = false;
      debriefHeading.focus();
    }
  });

  const ending = (r: BossRun) =>
    runState(r).hp <= 0
      ? { title: 'Boss defeated!', line: 'Every objective fully cleared.', pose: 'defeated' as const }
      : r.endReason === 'stamina'
        ? { title: 'Out of lives', line: 'The boss wins this round. The debrief shows where the fight went wrong.', pose: 'victory' as const }
        : { title: 'Fight over', line: `Every objective answered, with the boss at ${runState(r).hp} HP.`, pose: 'idle' as const };

  const outcome = (r: BossRun) =>
    r.endedAt === null
      ? 'In progress'
      : r.endReason === 'stamina'
        ? 'Out of lives'
        : r.endReason === 'cleared'
          ? 'Boss defeated'
          : r.endReason === 'done'
            ? 'Every objective answered'
            : 'Ended early';
  const when = (ts: number) => new Date(ts).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
</script>

<svelte:window onpagehide={() => fight?.saveNow()} />

<div class="page" class:fighting={!!fight}>
  <TopBar>
    {#if fight}<h1 class="screen-title display">Boss fight</h1>{/if}
    <HeaderProgress />
  </TopBar>

  {#if fight && study}
    {@const f = fight}
    {@const s = study}
    <BossArena fight={f} />
    <main class="main">
      <Workspace study={s} rightTitle="Issue">
        {#snippet right()}<BossPanel fight={f} study={s} />{/snippet}
      </Workspace>
    </main>
    {#if ended === f}
      {@const e = ending(f.run)}
      <div class="ending-backdrop">
        <div class="ending" role="dialog" aria-modal="true" aria-labelledby="ending-title" aria-describedby="ending-line" data-testid="fight-result" bind:this={endCard}>
          <BossSprite art={artFor(f.issue.art)} pose={e.pose} size={140} />
          <h2 id="ending-title" class="display">{e.title}</h2>
          <p id="ending-line">{e.line}</p>
          <InkButton onclick={() => openDebrief(f)}>See the debrief</InkButton>
        </div>
      </div>
    {/if}
  {:else}
    <main class="content">
      {#if error}
        <p role="alert" class="box">Could not load the boss: {error}</p>
      {:else if !ready}
        <p class="box">Loading…</p>
      {:else if !issue || !repo}
        <PaperPanel title="Boss not found" level={1}>
          <p class="prose">There is no such boss. <a href="#/stage?n=4">Back to Stage 4</a>.</p>
        </PaperPanel>
      {:else if runId !== null}
        <div class="hero">
          <header class="head">
            <p class="kicker">Debrief{viewed ? ` · ${when(viewed.startedAt)}` : ''}</p>
            <h1 class="display" tabindex="-1" bind:this={debriefHeading}>{issue.title}</h1>
          </header>
          {#if viewed}
            {@const end = runState(viewed).hp <= 0 ? 'defeated' : viewed.endReason === 'stamina' ? 'victory' : 'idle'}
            <BossSprite art={artFor(issue.art)} pose={end} size={150} />
          {/if}
        </div>
        {#if viewed && viewed.endedAt !== null}
          <BossDebrief {issue} {repo} run={viewed} fight={review} />
          <div class="actions">
            {#if unlocked}<InkButton onclick={start} disabled={starting}>Fight again</InkButton>{/if}
            <a href="#/boss?id={issue.id}">All runs</a>
            <a href="#/stage?n=4">Stage 4</a>
          </div>
        {:else}
          <PaperPanel title="No debrief" level={2}>
            <p class="prose">This run doesn't exist or isn't finished. <a href="#/boss?id={issue.id}">Back</a>.</p>
          </PaperPanel>
        {/if}
      {:else}
        <div class="hero" data-tour="boss-hero">
          <header class="head">
            <p class="kicker">Boss · Stage 4</p>
            <h1 class="display">{issue.title}</h1>
            <TourButton />
          </header>
          <BossSprite art={artFor(issue.art)} size={170} loopIdle />
        </div>
        <PaperPanel title="The fight" level={2} locked={!unlocked} data-testid="boss-intro" data-tour="boss-intro">
          <p class="prose">
            A bug report about a codebase you haven't seen. Investigate it in The Study: find where it goes wrong, trace how the bad value
            flows, then explain the root cause, plan the fix and describe a test that would catch it.
          </p>
          <ul class="rules">
            {#each OBJECTIVES as o}
              <li>{o.title}: {o.hp} HP{o.kind === 'written' ? ' (written answer)' : ''}</li>
            {/each}
          </ul>
          <p class="prose">
            You have {B.stamina} lives: a pin in the wrong place, or a trace under {Math.round(B.traceStaminaBelow * 100)}%, costs one. Hints are
            free to read but cost {B.rankHintPenalty} rank points each. Written answers never cost a life: each gets {B.writtenTries} tries, graded
            against a rubric by an AI grader, and the best one counts. Starting a fight clears your earlier pins in this repo.
          </p>
          {#if unlocked}
            <div><InkButton onclick={start} disabled={starting}>Start the fight</InkButton></div>
            {#if startError}<p role="alert" class="start-error">{startError}</p>{/if}
          {:else}
            <LockNote requirement={stageRequirement(4)} />
            <p><a href="#/stage?n=4">How to unlock Stage 4</a></p>
          {/if}
        </PaperPanel>

        {#if runs.length}
          <PaperPanel title="Your runs" level={2} data-testid="boss-runs">
            <p>Best rank: <strong>{bestRank(runs, issue) ?? '—'}</strong></p>
            <ul class="runs">
              {#each [...runs].reverse() as r (r.id)}
                {@const rk = r.endedAt !== null ? rankRun(r, issue) : null}
                <li>
                  <span>{when(r.startedAt)}</span>
                  <span>{outcome(r)}</span>
                  <span>HP {runState(r).hp}/{B.hp}</span>
                  <span>{r.endedAt === null ? '' : rk ? `Rank ${rk.rank}` : 'No rank'}</span>
                  {#if r.endedAt !== null}<a href="#/boss?id={issue.id}&run={r.id}">Debrief</a>{/if}
                </li>
              {/each}
            </ul>
          </PaperPanel>
        {/if}
      {/if}
    </main>
  {/if}
</div>

<style>
  .page.fighting {
    height: 100vh;
    height: 100dvh;
    display: flex;
    flex-direction: column;
  }
  .screen-title {
    margin: 0 auto 0 0;
    font-size: 24px;
    line-height: 1;
  }
  .main {
    flex: 1;
    min-height: 0;
  }
  .content {
    max-width: 960px;
    margin: 0 auto;
    padding: 20px 16px 48px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .box {
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    padding: 8px 12px;
    margin: 0;
  }
  .hero {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
  }
  .head {
    align-self: flex-start;
    background: var(--panel);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    padding: 6px 14px;
  }
  .kicker {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
  h1 {
    margin: 0;
    font-size: 44px;
    line-height: 1.05;
  }
  p {
    margin: 0;
  }
  a {
    color: var(--ink);
  }
  .rules,
  .runs {
    margin: 0;
    padding-left: 22px;
  }
  .runs {
    list-style: none;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .runs li {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    padding: 6px 8px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }
  .start-error {
    background: var(--error-fill);
    border: var(--border-thin) solid var(--ink);
    padding: 6px 10px;
    margin-top: 8px;
  }
  .ending-backdrop {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: grid;
    place-items: center;
    background: var(--backdrop);
    padding: 16px;
  }
  .ending {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    text-align: center;
    max-width: 420px;
    background: var(--panel);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    padding: 20px 28px 24px;
  }
  .ending h2 {
    margin: 0;
    font-size: 40px;
    line-height: 1.05;
  }
  .actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 16px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 8px 12px;
  }
</style>
