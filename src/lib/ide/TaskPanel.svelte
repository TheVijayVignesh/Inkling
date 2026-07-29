<script lang="ts">
  // Right pane: repo questions answered by navigating (click_line, click_function, ordered_trace).
  // The answer comes from where you are: cursor line, the function around the cursor, or a list of visited functions.
  import { untrack } from 'svelte';
  import type { ClickFunctionKey, ClickLineKey, OrderedTraceKey, Question, TraceStep } from '../types';
  import type { ProgressStore } from '../store/db';
  import type { Study } from './study.svelte';
  import { QuestionAttempt } from '../grading/attempt.svelte';
  import { enclosingSymbols } from './symbols';
  import Hints from '../lesson/Hints.svelte';
  import Feedback from '../lesson/Feedback.svelte';
  import { InkButton } from '../ui';

  interface Props {
    study: Study;
    store: ProgressStore;
    questions: Question[]; // already filtered to this repo
    selectedId: string | null;
    onselect: (id: string | null) => void;
  }
  let { study, store, questions, selectedId, onselect }: Props = $props();

  const TYPE_LABEL: Record<string, string> = {
    click_line: 'Find the line',
    click_function: 'Find the function',
    ordered_trace: 'Trace the path',
  };

  const question = $derived(questions.find((q) => q.id === selectedId) ?? null);
  let attempt = $state<QuestionAttempt | null>(null);
  let steps = $state<TraceStep[]>([]);

  // New attempt whenever the selected question changes (only then); open its file.
  $effect(() => {
    const q = question;
    untrack(() => {
      attempt = q ? new QuestionAttempt(q, store) : null;
      steps = [];
      if (q?.codeRef && study.active !== q.codeRef.file) study.goTo({ file: q.codeRef.file, line: q.codeRef.range?.[0] ?? 1 });
    });
  });

  // "Show answer" on a click question jumps the editor to it.
  $effect(() => {
    if (attempt?.revealed) untrack(showAnswer);
  });

  const fnHere = $derived.by(() => {
    if (!study.active) return null;
    const syms = enclosingSymbols(study.repo, study.active, study.cursorLine);
    return syms.length ? { file: study.active, name: syms[syms.length - 1].name } : null;
  });
  const stepHere = $derived<TraceStep | null>(study.active ? { file: study.active, ...(fnHere ? { name: fnHere.name } : {}) } : null);
  const fmt = (s: TraceStep) => (s.name ? `${s.name} (${s.file})` : s.file);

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
    {#if questions.length}
      <p class="prose intro">Questions about this repo. Pick one; you answer by moving around the code.</p>
      <ul class="picker" aria-label="Questions">
        {#each questions as q (q.id)}
          <li>
            <button type="button" onclick={() => onselect(q.id)}>
              <span class="kind">{TYPE_LABEL[q.type] ?? q.type}</span>
              <span class="prose">{q.prompt}</span>
            </button>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="prose">No questions for this repo yet.</p>
    {/if}
  {:else if attempt}
    <button type="button" class="back" onclick={() => onselect(null)}>← All questions</button>
    <p class="kind">{TYPE_LABEL[question.type] ?? question.type}</p>
    <p class="prose prompt" data-testid="task-prompt">{question.prompt}</p>

    {#if question.type === 'click_line'}
      <p class="answer-now" aria-live="polite">
        Your answer: <strong>{study.active ? `${study.active}, line ${study.cursorLine}` : 'open a file'}</strong>
      </p>
      <p class="how">Click the line (or move the cursor to it), then submit.</p>
    {:else if question.type === 'click_function'}
      <p class="answer-now" aria-live="polite">
        Your answer: <strong>{fnHere ? `${fnHere.name} (${fnHere.file})` : 'put the cursor inside a function'}</strong>
      </p>
      <p class="how">Put the cursor inside the function, then submit.</p>
    {:else if question.type === 'ordered_trace'}
      <p class="how">Go to each function in the order it runs and press “Add step”.</p>
      <div>
        <button type="button" class="small" disabled={!stepHere || !!attempt.result} onclick={() => stepHere && (steps = [...steps, stepHere])}>
          Add step: {stepHere ? fmt(stepHere) : '—'}
        </button>
      </div>
      {#if steps.length}
        <ol class="steps" aria-label="Your path">
          {#each steps as s, i (i)}
            <li>
              <span>{fmt(s)}</span>
              {#if !attempt.result}
                <button type="button" class="icon" aria-label="Move {fmt(s)} up" disabled={i === 0} onclick={() => move(i, -1)}>↑</button>
                <button type="button" class="icon" aria-label="Move {fmt(s)} down" disabled={i === steps.length - 1} onclick={() => move(i, 1)}>↓</button>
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
    gap: 2px;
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
  .picker button:hover {
    background: var(--reward);
  }
  .kind {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .prompt {
    font-size: 16px;
  }
  .back,
  .small,
  .icon {
    font: inherit;
    font-size: 13px;
    color: var(--ink);
    background: var(--info);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 2px 8px;
    cursor: pointer;
  }
  .back {
    align-self: flex-start;
    background: var(--panel);
  }
  .small:disabled,
  .icon:disabled {
    background: var(--panel);
    border-style: dashed;
    cursor: not-allowed;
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
