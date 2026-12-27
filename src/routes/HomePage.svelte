<script lang="ts">
  // A track's page (#/track?track=<id>, opened from an island of the world map; #/stage?n=&ch= is the same page, scrolled
  // to that stage or chapter). Top to bottom: where to continue (next lesson, daily challenge, recent answers, reviews, the
  // week), the four stages, Stage 1 as a tidy chapter index, then "Coming up" for Stages 2 to 4. Everything is found by
  // stage in the content pack, so new content just appears.
  import { onDestroy, tick } from 'svelte';
  import { InkButton } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import TourButton from '../lib/tour/TourButton.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import ContinuePanel from '../lib/home/ContinuePanel.svelte';
  import StageStrip from '../lib/home/StageStrip.svelte';
  import ConceptsPanel from '../lib/home/ConceptsPanel.svelte';
  import ComingUp from '../lib/home/ComingUp.svelte';
  import '../lib/home/track.css';
  import { progress } from '../lib/progress/progress.svelte';
  import { stageOverview } from '../lib/progress/engine';
  import { bestStars, checkpointQuestions } from '../lib/progress/checkpoint';
  import { createProgressStore, type QuestionStatus, type StoredAttempt, type StoredBossRun } from '../lib/store/db';
  import { chapterGroups, isMastered } from '../lib/home/chapters';
  import { continueTarget, mascotPose, weekActivity } from '../lib/home/model';
  import { promptText } from '../lib/grading/graders';
  import { track, trackOf, TRACK_LABELS, TRACK_BLURBS } from '../lib/track.svelte';
  import { router } from '../lib/router.svelte';
  import { todayDaily, type TodayDaily } from '../lib/progress/dailyChallenge';
  import { partsDone } from '../lib/lesson/stepProgress';
  import type { ContentPack, Stage } from '../lib/types';

  const store = createProgressStore();
  onDestroy(() => void store.close());

  let recentAll = $state<StoredAttempt[]>([]);
  let total = $state(0);
  let status = $state<Record<string, QuestionStatus>>({});
  let stars = $state<Record<number, number>>({});
  let runs = $state<Record<string, StoredBossRun[]>>({});
  let daily = $state<TodayDaily | null>(null);
  /** Saved answers are read; until then counts would show zeros and the wrong Start/Continue. */
  let loaded = $state(false);
  let dailyReady = $state(false);

  progress.ensure();
  const pack = $derived(progress.pack);
  const snap = $derived(progress.snapshot);

  // Saved answers, events and attempts for the active track, read again whenever the progress snapshot changes (after a
  // reset, say). Today's challenge is fixed by the first request of the day, so asking again is harmless.
  let seq = 0;
  $effect(() => {
    if (!snap || !pack) return;
    const mine = ++seq;
    const p: ContentPack = pack;
    Promise.all([store.questionStatus(p.questions.map((q) => q.id)), store.allEvents(), store.recentAttempts(200), store.countAttempts()])
      .then(([s, e, r, t]) => {
        if (mine !== seq) return;
        status = s;
        stars = bestStars(e, track.current);
        recentAll = r;
        total = t;
      })
      .catch((e) => console.error('Could not read saved answers:', e))
      .finally(() => (loaded = true));
    Promise.all(p.issues.map(async (i) => [i.id, await store.bossRuns(i.id)] as const))
      .then((r) => mine === seq && (runs = Object.fromEntries(r)))
      .catch((e) => console.error('Could not read boss runs:', e));
    todayDaily(store, Object.values(progress.packs) as ContentPack[], { pack: p, snapshot: snap })
      .then((d) => mine === seq && (daily = d))
      .catch((e) => console.error('Could not pick the daily challenge:', e))
      .finally(() => (dailyReady = true));
  });
  $effect(() => {
    if (progress.error) console.error('Could not load progress:', progress.error);
  });

  const now = Date.now();
  const ready = $derived(!!pack && !!snap && loaded);
  const recent = $derived(recentAll.filter((a) => trackOf(a.questionId) === track.current));
  // Lesson parts done come from localStorage, so they are known at once.
  const parts = $derived.by(() => {
    void snap;
    return pack ? partsDone([...pack.lessons.map((l) => l.id), ...(pack.primer ? [pack.primer.id] : [])]) : {};
  });
  const ovs = $derived(pack && snap ? ([1, 2, 3, 4] as Stage[]).map((n) => stageOverview(pack, snap, n)) : []);
  const groups = $derived(pack && ovs[0] ? chapterGroups(pack, ovs[0], (ch) => checkpointQuestions(pack, ch).length) : []);

  const target = $derived(pack && ready ? continueTarget(pack, recent, snap?.concepts) : null);
  // A new learner is pointed at the primer first (until it is read), and at the other track a chapter builds on.
  const primerFirst = $derived.by(() => {
    const pr = pack?.primer;
    if (!pr || target?.kind !== 'start') return null;
    return (parts[pr.id] ?? 0) < pr.steps.length ? pr : null;
  });
  const needs = $derived(target?.kind === 'start' ? pack?.chapters?.find((h) => h.stage === 1 && h.n === target.chapter)?.needs : undefined);
  const upNextId = $derived(primerFirst ? primerFirst.id : target?.lessonId);
  const chapter = $derived(target?.chapter !== undefined ? (pack?.chapters?.find((h) => h.stage === 1 && h.n === target.chapter) ?? null) : null);
  const lesson = $derived(target ? pack?.lessons.find((l) => l.id === target.lessonId) : undefined);
  const lessonRead = $derived(lesson && lesson.steps?.length ? Math.min(1, (parts[lesson.id] ?? 0) / lesson.steps.length) : 0);
  const lessonSolved = $derived(lesson ? lesson.questionIds.filter((id) => status[id]?.solved).length : 0);
  const lessonChecks = $derived(lesson ? (groups.flatMap((g) => g.rows).find((r) => r.id === lesson.id)?.questionIds.length ?? lesson.questionIds.length) : 0);

  const pose = $derived(
    mascotPose({ totalAttempts: total, lastAttemptTs: recent[0]?.ts, reviewsDue: snap?.reviews.due.length ?? 0, celebrate: !!snap?.celebrate, now }),
  );
  const week = $derived(weekActivity(recentAll.map((a) => a.ts), now));
  const lastThree = $derived(
    recent.slice(0, 3).flatMap((a) => {
      const q = pack?.questions.find((x) => x.id === a.questionId);
      return q ? [{ id: a.id, ok: a.score >= 1, text: promptText(q).split('\n')[0].replaceAll('`', ''), ts: a.ts }] : [];
    }),
  );

  const rows = $derived(groups.flatMap((g) => g.rows));
  const masteredCount = $derived(rows.filter(isMastered).length);
  const chaptersDone = $derived(groups.filter((g) => g.n !== null && g.rows.length && g.rows.every(isMastered)).length);
  const cards = $derived(
    snap && pack
      ? ovs.map((ov) => {
          const n = ov.stage.stage;
          const kind = n === 2 ? 'file' : 'repo';
          return {
            stage: n,
            unlocked: ov.stage.unlocked,
            cleared: ov.stage.clearedAt !== null && n < 4,
            summary: n === 4 ? `${pack.issues.length} boss${pack.issues.length === 1 ? '' : 'es'}` : `${ov.exercises.length} ${kind}${ov.exercises.length === 1 ? '' : 's'} · ${ov.questionIds.length} questions`,
          };
        })
      : [],
  );
  /** The stage you are in: the furthest one open and not yet cleared (Stage 1 until everything below it is done). */
  const current = $derived(([4, 3, 2, 1] as Stage[]).find((n) => cards.find((c) => c.stage === n)?.unlocked && !cards.find((c) => c.stage === n)?.cleared) ?? 1);

  // Where the address points: a stage, and for Stage 1 a chapter to open.
  const stageQ = $derived(router.path === '/stage' ? Number(router.query.n) : 0);
  const reveal = $derived(router.path === '/stage' && stageQ === 1 && router.query.ch !== undefined && Number.isInteger(Number(router.query.ch)) ? Number(router.query.ch) : null);
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function jump(id: string, smooth = true) {
    document.getElementById(id)?.scrollIntoView({ behavior: smooth && !reduced() ? 'smooth' : 'auto', block: 'start' });
  }
  const sectionId = (n: Stage) => (n === 1 ? 'stage1' : `stage${n}`);
  let scrolledTo = '';
  $effect(() => {
    if (!ready) return;
    const at = router.path === '/stage' && stageQ >= 1 && stageQ <= 4 ? `${stageQ}/${reveal}` : '';
    if (at === scrolledTo) return;
    scrolledTo = at;
    if (!at) return;
    const id = reveal !== null ? `chapter-${reveal}` : sectionId(stageQ as Stage);
    void tick().then(() => requestAnimationFrame(() => jump(document.getElementById(id) ? id : sectionId(stageQ as Stage), false)));
  });
</script>

<TopBar>
  <HeaderProgress />
</TopBar>

<main class="tp" data-track-ready={ready || !!progress.error}>
  <div class="track-head" data-tour="track-head">
    <a class="back" href="#/" data-testid="back-to-map">World map</a>
    <h1 class="display" data-testid="track-title">{TRACK_LABELS[track.current]}</h1>
    <p class="blurb">{TRACK_BLURBS[track.current]}</p>
    <TourButton />
  </div>

  {#if progress.error && !snap}
    <div role="alert" class="notice" data-testid="load-error">
      <p>Couldn't load your progress. Check your connection and try again; if it keeps happening, reload the page.</p>
      <InkButton variant="secondary" size="sm" onclick={() => void progress.refresh()}>Retry</InkButton>
    </div>
  {:else if !ready || !pack || !snap}
    <p class="notice" role="status">Loading…</p>
  {:else}
    <ContinuePanel
      {target}
      chapter={chapter ? { n: chapter.n, title: chapter.title } : null}
      primer={primerFirst ? { title: primerFirst.title, minutes: primerFirst.minutes } : null}
      needs={needs}
      read={lessonRead}
      solved={lessonSolved}
      checks={lessonChecks}
      {pose}
      {daily}
      {dailyReady}
      recent={lastThree}
      attemptsReady={loaded}
      reviewsDue={snap.reviews.due.length}
      nextDue={snap.reviews.nextDue}
      reviewsReady={true}
      {week}
      {now}
      error={progress.error}
    />
    <StageStrip {cards} mastered={masteredCount} total={rows.length} {chaptersDone} chapters={groups.filter((g) => g.n !== null).length} {current} onjump={(n) => jump(sectionId(n))} />
    <ConceptsPanel {groups} view={ovs[0].view} {status} {parts} {stars} primer={pack.primer ?? null} {upNextId} {reveal} />
    <ComingUp {pack} {snap} {ovs} {status} {runs} />
  {/if}
</main>

<style>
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
  .notice {
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    padding: 8px 12px;
    margin: 0;
  }
  .notice p {
    margin: 0 0 8px;
  }
</style>
