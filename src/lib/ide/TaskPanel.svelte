<script lang="ts">
  // Right pane: questions about the open repo. Opening a question never moves the editor, selects or highlights
  // anything: finding the code is the exercise. (Only an explicit "Show answer" after a wrong attempt navigates.)
  // Navigation types take the answer from where you are; every other type uses the shared question form.
  import { untrack } from 'svelte';
  import type { ClickFunctionKey, ClickLineKey, OrderedTraceKey, Question, TraceStep } from '../types';
  import type { ProgressStore, QuestionStatus } from '../store/db';
  import type { Study } from './study.svelte';
  import { QuestionAttempt } from '../grading/attempt.svelte';
  import { promptText } from '../grading/graders';
  import { TYPE_LABEL } from '../content/labels';
  import { enclosingSymbols } from './symbols';
  import Hints from '../lesson/Hints.svelte';
  import QuestionClarify from '../lesson/QuestionClarify.svelte';
  import Feedback from '../lesson/Feedback.svelte';
  import QuestionBody from '../lesson/QuestionBody.svelte';
  import { ComicBadge, InkButton, LockNote } from '../ui';
  import { progress } from '../progress/progress.svelte';
  import { questionAccess, type Access } from '../progress/engine';

  interface Props {
    study: Study;
    store: ProgressStore;
    questions: Question[]; // this repo's questions
    selectedId: string | null;
    onselect: (id: string | null) => void;
    /** Reopens the repo's briefing (repos without one: no button). */
    onbriefing?: () => void;
  }
  let { study, store, questions, selectedId, onselect, onbriefing }: Props = $props();

  const NAV_TYPES = new Set(['click_line', 'click_function', 'ordered_trace']);

  // Easiest first: stage, then difficulty.
  const ordered = $derived([...questions].sort((x, y) => x.stage - y.stage || x.difficulty - y.difficulty));
  const question = $derived(questions.find((q) => q.id === selectedId) ?? null);

  // Mastery gating: the next locked stage is readable but not answerable; later stages show only the lock line.
  progress.ensure();
  const accessOf = (q: Question): Access => (progress.snapshot ? questionAccess(progress.snapshot, q) : { kind: 'open' });
  const acc = $derived(question ? accessOf(question) : ({ kind: 'open' } as Access));

  let status = $state<Record<string, QuestionStatus>>({});
  let attempt = $state<QuestionAttempt | null>(null);
  let steps = $state<TraceStep[]>([]);
  let loadedFor = $state<string | null>(null);

  // Saved status for the picker (refreshed when coming back to the list).
  $effect(() => {
    if (selectedId) return;
    const ids = questions.map((q) => q.id);
    store.questionStatus(ids).then((s) => (status = s));
  });

  // Build the attempt for the selected question from its saved status. Deliberately no navigation.
  $effect(() => {
    const q = question;
    untrack(async () => {
      attempt = null;
      loadedFor = null;
      steps = [];
      if (!q) return;
      const st = (await store.questionStatus([q.id]))[q.id];
      if (question?.id !== q.id) return; // selection changed meanwhile
      attempt = new QuestionAttempt(q, store, st);
      if (q.type === 'ordered_trace' && Array.isArray(st?.last.answer)) steps = [...(st.last.answer as TraceStep[])];
      loadedFor = q.id;
    });
  });

  const fnHere = $derived.by(() => {
    if (!study.active) return null;
    const syms = enclosingSymbols(study.repo, study.active, study.cursorLine);
    return syms.length ? { file: study.active, name: syms[syms.length - 1].name } : null;
  });
  const stepHere = $derived<TraceStep | null>(study.active ? { file: study.active, ...(fnHere ? { name: fnHere.name } : {}) } : null);
  const fmt = (s: TraceStep) => (s.name ? `${s.name} (${s.file})` : s.file);

  /** What a locked (answered) navigation question shows as "your answer". */
  const submitted = $derived.by(() => {
    const ans = attempt?.result ? (attempt.lastAnswer as unknown) : undefined;
    if (!ans || !question) return null;
    if (question.type === 'click_line') {
      const a = ans as { file: string; line: number };
      return `${a.file}, line ${a.line}`;
    }
    if (question.type === 'click_function') {
      const a = ans as { file: string; name: string };
      return `${a.name} (${a.file})`;
    }
    return null;
  });

  function move(i: number, d: -1 | 1) {
    const j = i + d;
    if (j < 0 || j >= steps.length) return;
    const next = [...steps];
    [next[i], next[j]] = [next[j], next[i]];
    steps = next;
  }

  async function submit() {
    if (!attempt || !question) return;
    if (question.type === 'click_line' && study.active) await attempt.submit({ file: study.active, line: study.cursorLine });
    else if (question.type === 'click_function' && fnHere) await attempt.submit(fnHere, { repo: study.repo });
    else if (question.type === 'ordered_trace' && steps.length) await attempt.submit(steps);
  }

  // "Show answer" (only offered after a wrong attempt) is the one place that navigates.
  $effect(() => {
    if (attempt?.revealed) untrack(showAnswer);
  });

  function showAnswer() {
    if (!question) return;
    if (question.type === 'click_line') {
      const k = question.answerKey as ClickLineKey;
      study.goTo({ file: k.file, line: k.range[0], toLine: k.range[1] });
    } else if (question.type === 'click_function') {
      const k = question.answerKey as ClickFunctionKey;
      const s = study.repo.symbolIndex.files[k.file]?.symbols.find((x) => x.name === k.name);
      if (s) study.goTo({ file: k.file, line: s.range[0] });
    }
  }
</script>

<div class="task">
  {#if !question}
    {#if onbriefing}
      <button type="button" class="back" onclick={onbriefing}>Briefing</button>
    {/if}
    {#if ordered.length}
      <p class="prose intro">Questions about this repo, easiest first. Explore the code to answer them.</p>
      <ul class="picker" aria-label="Questions">
        {#each ordered as q (q.id)}
          {@const a = accessOf(q)}
          <li>
            {#if a.kind === 'hidden'}
              <div class="hidden-item" data-testid="locked-{q.id}">
                <span class="meta">
                  <span class="kind">{TYPE_LABEL[q.type] ?? q.type}</span>
                  <span class="level">Difficulty {q.difficulty}/5</span>
                </span>
                <LockNote requirement={a.requirement} />
              </div>
            {:else}
              <button type="button" class:readonly={a.kind === 'readonly'} onclick={() => onselect(q.id)}>
                <span class="meta">
                  <span class="kind">{TYPE_LABEL[q.type] ?? q.type}</span>
                  <span class="level">Difficulty {q.difficulty}/5</span>
                  {#if a.kind === 'readonly'}<span class="tried">Locked · read only</span>
                  {:else if status[q.id]?.solved}<ComicBadge tone="reward">Solved</ComicBadge>
                  {:else if status[q.id]}<span class="tried">Tried</span>{/if}
                </span>
                <span class="prose">{promptText(q)}</span>
              </button>
            {/if}
          </li>
        {/each}
      </ul>
    {:else}
      <p class="prose">No questions for this repo yet.</p>
    {/if}
  {:else}
    <div class="nav">
      <button type="button" class="back" onclick={() => onselect(null)}>← All questions</button>
      {#if onbriefing}<button type="button" class="back" onclick={onbriefing}>Briefing</button>{/if}
    </div>
    <p class="meta">
      <span class="kind">{TYPE_LABEL[question.type] ?? question.type}</span>
      <span class="level">Difficulty {question.difficulty}/5</span>
      {#if attempt?.solved}<ComicBadge tone="reward">Solved</ComicBadge>{/if}
    </p>

    {#if acc.kind === 'hidden'}
      <LockNote requirement={acc.requirement} />
    {:else if !attempt || loadedFor !== question.id}
      <p class="prose">Loading…</p>
    {:else if !NAV_TYPES.has(question.type)}
      {#key attempt}
        <QuestionBody {attempt} repo={study.repo} lockedReason={acc.kind === 'readonly' ? acc.requirement : undefined} />
      {/key}
    {:else if acc.kind === 'readonly'}
      <p class="prose prompt" data-testid="task-prompt">{promptText(question)}</p>
      <LockNote requirement={acc.requirement} />
    {:else}
      <p class="prose prompt" data-testid="task-prompt">{promptText(question)}</p>

      {#if question.type === 'click_line' || question.type === 'click_function'}
        <p class="answer-now" aria-live="polite">
          {#if submitted}
            Answered: <strong>{submitted}</strong>
          {:else if question.type === 'click_line'}
            Your answer: <strong>{study.active ? `${study.active}, line ${study.cursorLine}` : 'open a file'}</strong>
          {:else}
            Your answer: <strong>{fnHere ? `${fnHere.name} (${fnHere.file})` : 'put the cursor inside a function'}</strong>
          {/if}
        </p>
        {#if !attempt.result}
          <p class="how">
            {question.type === 'click_line'
              ? 'Find the line in the code, click it (or move the cursor to it), then submit.'
              : 'Find the function, put the cursor inside it, then submit.'}
          </p>
        {/if}
      {:else if question.type === 'ordered_trace'}
        {#if !attempt.result}
          <p class="how">Go to each function in the order it runs and press “Add step”.</p>
          <div>
            <button type="button" class="small" disabled={!stepHere} onclick={() => stepHere && (steps = [...steps, stepHere])}>
              Add step: {stepHere ? fmt(stepHere) : '—'}
            </button>
          </div>
        {/if}
        {#if steps.length}
          <ol class="steps" aria-label="Your path">
            {#each steps as s, i (i)}
              <li>
                <span>{fmt(s)}</span>
                {#if !attempt.result}
                  <button type="button" class="icon" aria-label="Move {fmt(s)} up" disabled={i === 0} onclick={() => move(i, -1)}>↑</button>
                  <button type="button" class="icon" aria-label="Move {fmt(s)} down" disabled={i === steps.length - 1} onclick={() => move(i, 1)}
                    >↓</button
                  >
                  <button type="button" class="icon" aria-label="Remove {fmt(s)}" onclick={() => (steps = steps.filter((_, j) => j !== i))}>×</button>
                {/if}
              </li>
            {/each}
          </ol>
        {:else}
          <p class="how">No steps yet.</p>
        {/if}
      {/if}

      <Hints {attempt} />
      <QuestionClarify {attempt} />

      {#if !attempt.result}
        <div>
          <InkButton
            onclick={submit}
            disabled={attempt.submitting ||
              (question.type === 'click_function' && !fnHere) ||
              (question.type === 'ordered_trace' && !steps.length) ||
              !study.active}>Submit answer</InkButton
          >
        </div>
      {/if}

      <Feedback {attempt}>
        {#snippet answer()}
          {#if question.type === 'ordered_trace'}
            <ol class="steps">
              {#each (question.answerKey as OrderedTraceKey).steps as s}<li><span>{fmt(s)}</span></li>{/each}
            </ol>
          {:else}
            <p class="prose">Shown in the editor (selected).</p>
          {/if}
        {/snippet}
      </Feedback>
    {/if}
  {/if}
</div>

<style>
  .task {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  p {
    margin: 0;
  }
  .intro,
  .how {
    font-size: 14px;
  }
  .picker {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .picker button {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
    text-align: left;
    font: inherit;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 6px 8px;
    cursor: pointer;
  }
  .picker button.readonly,
  .hidden-item {
    color: var(--ink);
    background: var(--locked);
    border-style: dashed;
  }
  .hidden-item {
    display: flex;
    flex-direction: column;
    gap: 4px;
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
    padding: 6px 8px;
  }
  .picker button:hover {
    border-width: var(--border);
    padding: 4px 6px;
  }
  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .kind {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .level,
  .tried {
    font-size: 12px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 0 5px;
  }
  .tried {
    border-style: dashed;
  }
  .prompt {
    font-size: 16px;
  }
  .back,
  .small,
  .icon {
    font: inherit;
    font-size: 13px;
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 2px 8px;
    cursor: pointer;
  }
  .back {
    align-self: flex-start;
    color: var(--ink);
    background: var(--panel);
  }
  .small:disabled,
  .icon:disabled {
    color: var(--ink);
    background: var(--panel);
    border-style: dashed;
    cursor: not-allowed;
  }
  .nav {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .steps {
    margin: 0;
    padding-left: 22px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 14px;
  }
  .steps li span {
    margin-right: 6px;
  }
  .icon {
    padding: 0 6px;
    margin-left: 2px;
  }
</style>
