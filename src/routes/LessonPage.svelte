<script lang="ts">
  // Stage-1 lesson (spec §3): mental model, snippet, predict then run, gotcha, checks. Lessons with steps (M10) show
  // guess, explain, watch it run, watch out and recap instead, with the predict-then-run question before the watch.
  import { track, trackOf, TRACK_LABELS } from '../lib/track.svelte';
  import { InkButton, PaperPanel, ComicBadge, LockNote } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import { questionAccess, type Access } from '../lib/progress/engine';
  import SnippetView from '../lib/lesson/SnippetView.svelte';
  import ConsolePanel from '../lib/ide/ConsolePanel.svelte';
  import { runSnippet } from '../lib/lesson/snippet';
  import QuestionCard from '../lib/lesson/QuestionCard.svelte';
  import RunOutput from '../lib/lesson/RunOutput.svelte';
  import SnippetRun from '../lib/lesson/SnippetRun.svelte';
  import StepLesson from '../lib/lesson/StepLesson.svelte';
  import InlineText from '../lib/lesson/InlineText.svelte';
  import { createContentLoader } from '../lib/content/loader';
  import { createProgressStore } from '../lib/store/db';
  import type { RunResult } from '../lib/runner/sandbox';
  import { router } from '../lib/router.svelte';
  import { STAGE_TITLES } from '../lib/home/model';
  import { isNative, type Chapter, type Concept, type ContentPack, type Lesson, type LessonStep, type Question } from '../lib/types';
  import { QuestionAttempt } from '../lib/grading/attempt.svelte';

  // Types answered on this page; repo-navigation types are answered in The Study.
  const LESSON_TYPES = new Set(['mcq', 'multi_select', 'short_answer', 'fill_blank', 'spot_error', 'predict_output', 'free_text']);
  const store = createProgressStore();

  let pack = $state<ContentPack | null>(null);
  let error = $state<string | null>(null);
  let plainRun = $state<RunResult | null>(null);
  // Svelte and SQL lessons run through SnippetRun (M9); a SvelteKit snippet counts as run once its note shows.
  let otherRan = $state(false);
  /** C and C++: the line a clicked compiler message points to, marked in the snippet. */
  let mark = $state<number[]>([]);
  const lang = $derived(trackOf(router.query.id));
  /** One attempt per question, created after its saved status is loaded, so answers and results restore. */
  let attempts = $state<Record<string, QuestionAttempt>>({});
  let ready = $state(false);

  const lesson = $derived<Lesson | undefined>(pack?.lessons.find((l) => l.id === router.query.id));
  const concept = $derived<Concept | undefined>(lesson && pack?.concepts.find((c) => c.id === lesson.conceptId));
  const chapter = $derived<Chapter | undefined>(concept && pack?.chapters?.find((h) => h.stage === concept.stage && h.n === concept.chapter));
  const stepped = $derived(lesson?.steps?.length ? (lesson as Lesson & { steps: LessonStep[] }) : null);
  // The next lesson in the course order, offered once this one is done.
  const nextLesson = $derived.by(() => {
    if (!pack || !lesson) return null;
    const at = pack.lessons.findIndex((l) => l.id === lesson.id);
    const n = pack.lessons[at + 1];
    const c = n && pack.concepts.find((x) => x.id === n.conceptId);
    return n && c ? { id: n.id, title: c.title } : null;
  });
  const questions = $derived<Question[]>(
    lesson && pack ? lesson.questionIds.map((id) => pack!.questions.find((q) => q.id === id)).filter((q): q is Question => !!q) : [],
  );
  // The lesson's own predict-then-run question: predict_output on the lesson snippet itself.
  const predict = $derived(questions.find((q) => q.type === 'predict_output' && !q.codeRef && !/```/.test(q.prompt)));
  // Checks get harder as you go: ordered by stage, then difficulty, keeping authored order for ties.
  const checks = $derived(
    questions.filter((q) => q !== predict).sort((x, y) => x.stage - y.stage || x.difficulty - y.difficulty),
  );
  const solvedCount = $derived(questions.filter((q) => attempts[q.id]?.solved).length);
  // Step lessons teach first: the checks open once every part has been reached, or straight away when one was
  // already answered (resuming) or the learner asks for them.
  let stepsDone = $state(false);
  let showChecks = $state(false);
  const checksOpen = $derived(!stepped || stepsDone || showChecks || questions.some((q) => (attempts[q.id]?.count ?? 0) > 0));
  // Checks are numbered across the whole lesson; the predict-then-watch card is check 1 when there is one.
  const firstCheck = $derived(predict ? 2 : 1);
  // The gotcha unlocks once the snippet has run: a predict attempt (now or earlier) or a plain run.
  const ran = $derived(otherRan || !!plainRun || (predict ? (attempts[predict.id]?.count ?? 0) > 0 : false));

  // Mastery gating: open, read only (prompt shown, no answer form) or hidden (only the lock line).
  const access = (q: Question): Access => (progress.snapshot ? questionAccess(progress.snapshot, q) : { kind: 'open' });
  const lockOf = (q: Question) => {
    const x = access(q);
    return x.kind === 'readonly' ? x.requirement : undefined;
  };

  async function init() {
    try {
      await progress.ensure();
      const t = trackOf(router.query.id);
      track.set(t);
      pack = await createContentLoader().loadPack(t);
      const l = pack.lessons.find((x) => x.id === router.query.id);
      if (l) {
        const status = await store.questionStatus(l.questionIds);
        const next: Record<string, QuestionAttempt> = {};
        for (const id of l.questionIds) {
          const q = pack.questions.find((x) => x.id === id);
          if (q) next[id] = new QuestionAttempt(q, store, status[id]);
        }
        attempts = next;
      }
      ready = true;
    } catch (e) {
      console.error('Could not load the lesson:', e);
      error = e instanceof Error ? e.message : String(e);
    }
  }
  init();

  function retryLoad() {
    error = null;
    void progress.refresh();
    init();
  }

  async function runPlain() {
    plainRun = await runSnippet(lesson!.snippet);
  }
</script>

{#snippet predictCard()}
  {#if predict && attempts[predict.id] && lesson}
    <QuestionCard attempt={attempts[predict.id]} lessonSnippet={lesson.snippet} title="Check 1 of {questions.length}: predict, then watch" />
  {/if}
{/snippet}

<TopBar><HeaderProgress /></TopBar>
<main>
  {#if error}
    <div role="alert" class="box" data-testid="load-error">
      <p>Couldn't load this lesson. Check your connection and try again; if it keeps happening, reload the page.</p>
      <div class="box-actions">
        <InkButton variant="secondary" size="sm" onclick={retryLoad}>Retry</InkButton>
        <a href="#/">Back to the start page</a>
      </div>
    </div>
  {:else if !pack || !ready}
    <p class="box" role="status">Loading…</p>
  {:else if !lesson || !concept}
    <PaperPanel title="Lesson not found" level={1}>
      <p class="prose">There is no lesson with this id. <a href="#/">Back to the start page</a>.</p>
    </PaperPanel>
  {:else}
    <header class="lesson-head">
      <p class="kicker">
        {TRACK_LABELS[lang]} · Stage {concept.stage} · {STAGE_TITLES[concept.stage]}{#if chapter} · Chapter {chapter.n}: {chapter.title}{/if} · Lesson
      </p>
      <h1 class="display">{concept.title}</h1>
    </header>

    {#if stepped}
      <StepLesson lesson={stepped} {lang} oncomplete={() => (stepsDone = true)} predict={(lang === 'js' || isNative(lang)) && predict && attempts[predict.id] && access(predict).kind === 'open' ? predictCard : undefined} />
    {:else}
    <PaperPanel title="Mental model" level={2}>
      <p class="prose big"><InlineText text={lesson.mentalModel} /></p>
    </PaperPanel>

    <PaperPanel title="The snippet" level={2}>
      <SnippetView code={lesson.snippet} label="Lesson snippet" runLines={mark} />
    </PaperPanel>

    {#if lang !== 'js'}
      {#if isNative(lang) && predict && attempts[predict.id] && access(predict).kind === 'open'}
        <QuestionCard attempt={attempts[predict.id]} lessonSnippet={lesson.snippet} title="Predict, then run" />
      {/if}
      <PaperPanel title={lang === 'svelte' ? 'Render it' : 'Run it'} level={2} data-testid="snippet-run">
        <SnippetRun language={lang} snippet={lesson.snippet} stdin={lesson.stdin} build={lesson.run} online={(l) => (mark = [l])} onran={() => (otherRan = true)} />
      </PaperPanel>
    {:else if predict && attempts[predict.id] && access(predict).kind === 'open'}
      <QuestionCard attempt={attempts[predict.id]} lessonSnippet={lesson.snippet} title="Predict, then run" />
    {:else}
      <PaperPanel title="Run it" level={2}>
        <div><InkButton onclick={runPlain}>Run the snippet</InkButton></div>
        {#if plainRun}<RunOutput result={plainRun} />{/if}
      </PaperPanel>
    {/if}

    <PaperPanel title="Gotcha" level={2} locked={!ran}>
      {#if ran}
        <p class="prose big" data-testid="gotcha"><InlineText text={lesson.gotcha} /></p>
      {:else}
        <p class="prose">{lang === 'svelte' ? 'Render' : 'Run'} the snippet first; the gotcha appears after you see the real {lang === 'svelte' ? 'result' : 'output'}.</p>
      {/if}
    </PaperPanel>

    {/if}

    <PaperPanel title="Experiment" level={2} data-testid="lesson-console">
      <p class="prose">Change the snippet or try your own idea here before answering the checks. Runs are separate from your answers and never count.</p>
      {#if lang === 'js'}
        <ConsolePanel example={'// try a variation of the snippet\nconsole.log(typeof [])'} />
      {:else}
        <div class="lesson-console"><ConsolePanel language={lang} snippet={lesson.snippet} /></div>
      {/if}
    </PaperPanel>

    <section class="checks" aria-labelledby="checks-h">
      <h2 id="checks-h" class="display section-title">Checks</h2>
      {#if !checksOpen}
        <PaperPanel title="Read the lesson first" level={2} data-testid="checks-waiting">
          <p class="prose">
            {questions.length} checks test what the lesson teaches. They open when you reach the last part of the lesson
            (or after your first answer, when you come back). Your answers here count toward mastery.
          </p>
          <InkButton variant="secondary" onclick={() => (showChecks = true)}>Show the checks now</InkButton>
        </PaperPanel>
      {:else}
      {#each checks as q, j (q.id)}
        {@const i = j + firstCheck - 1}
        {@const acc = access(q)}
        {#if acc.kind === 'hidden'}
          <PaperPanel title="Check {i + 1} of {questions.length}" level={2} locked data-testid="check-{q.id}">
            <LockNote requirement={acc.requirement} />
          </PaperPanel>
        {:else if LESSON_TYPES.has(q.type) && !q.codeRef && attempts[q.id]}
          <QuestionCard attempt={attempts[q.id]} lessonSnippet={lesson.snippet} title="Check {i + 1} of {questions.length}" showLessonSnippet lockedReason={lockOf(q)} />
        {:else if q.codeRef}
          <PaperPanel title="Check {i + 1} of {questions.length}" level={2} locked={acc.kind !== 'open'}>
            <p class="prose"><InlineText text={q.prompt.replace(/```[\s\S]*?```/, '').trim()} /></p>
            {#if acc.kind === 'readonly'}<LockNote requirement={acc.requirement} />{/if}
            <p>
              {#if attempts[q.id]?.solved}<ComicBadge tone="reward">Solved</ComicBadge>{/if}
              <a class="study-link" href="#/ide?repo={q.codeRef.repoId}&q={q.id}">{acc.kind === 'open' ? 'Answer in The Study' : 'Read in The Study'}</a>
            </p>
          </PaperPanel>
        {/if}
      {/each}
      {/if}
    </section>

    <PaperPanel title="Progress" level={2} compact>
      <p class="progress" aria-live="polite" data-testid="lesson-progress">
        <ComicBadge tone={solvedCount === questions.length ? 'reward' : 'plain'}>{solvedCount} of {questions.length} solved</ComicBadge>
        {#if nextLesson}<a href="#/lesson?id={nextLesson.id}" data-testid="next-lesson">Next lesson: {nextLesson.title} →</a>{/if}
        <a href="#/stage?n={concept.stage}">Stage overview</a>
        <a href="#/">Home</a>
      </p>
    </PaperPanel>
  {/if}
</main>

<style>
  main {
    max-width: 860px;
    margin: 0 auto;
    padding: 20px 16px 48px;
    display: flex;
    flex-direction: column;
    gap: 22px;
  }
  .box {
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    padding: 8px 12px;
    margin: 0;
  }
  .box p {
    margin: 0;
  }
  .box-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 16px;
    margin-top: 8px;
  }
  .lesson-head {
    background: var(--panel);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    padding: 10px 14px;
  }
  .kicker {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
  h1 {
    margin: 2px 0 0;
    font-size: 44px;
    line-height: 1.05;
  }
  .big {
    font-size: 18px;
    line-height: 1.55;
    margin: 0;
  }
  .checks {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .section-title {
    margin: 0;
    font-size: 30px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 2px 10px;
    align-self: flex-start;
  }
  .progress {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 16px;
    margin: 0;
  }
  a {
    color: var(--ink);
  }
  .lesson-console {
    min-height: 260px;
  }
  .study-link {
    font-weight: 700;
  }
</style>
