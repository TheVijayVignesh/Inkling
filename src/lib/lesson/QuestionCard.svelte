<script lang="ts">
  // A lesson check (stage-1 types). Repo questions (click_line, click_function, ordered_trace) are answered in The Study.
  import type { FillBlankKey, McqKey, Question, SpotErrorKey } from '../types';
  import type { ProgressStore } from '../store/db';
  import { QuestionAttempt } from '../grading/attempt.svelte';
  import { promptText, questionCode } from '../grading/graders';
  import { BLANK } from '../content/validate';
  import { runCode, type RunResult } from '../runner/sandbox';
  import { InkButton, PaperPanel } from '../ui';
  import SnippetView from './SnippetView.svelte';
  import Hints from './Hints.svelte';
  import Feedback from './Feedback.svelte';
  import RunOutput from './RunOutput.svelte';

  interface Props {
    question: Question;
    store: ProgressStore;
    lessonSnippet: string;
    index: number;
    title?: string;
    ongraded?: (correct: boolean) => void;
  }
  let { question, store, lessonSnippet, index, title, ongraded }: Props = $props();

  // Each card is created for one question (keyed by id), so capturing the initial props is intended.
  // svelte-ignore state_referenced_locally
  const q = question;
  // svelte-ignore state_referenced_locally
  const attempt = new QuestionAttempt(q, store);
  // svelte-ignore state_referenced_locally
  const snippet = lessonSnippet;
  const text = promptText(q);
  const code = questionCode(q, q.type === 'fill_blank' ? undefined : snippet);
  const id = `q-${q.id}`;

  let choice = $state<number | null>(null);
  let blanks = $state<string[]>([]);
  let line = $state<number | null>(null);
  let prediction = $state('');
  let run = $state<RunResult | null>(null);

  const locked = $derived(!!attempt.result);
  const segments = q.type === 'fill_blank' ? (code ?? q.prompt).split(BLANK) : [];

  async function submit() {
    let g;
    if (q.type === 'mcq' && choice !== null) g = await attempt.submit(choice);
    else if (q.type === 'fill_blank') g = await attempt.submit(blanks.map((b) => b ?? ''));
    else if (q.type === 'spot_error' && line !== null) g = await attempt.submit(line);
    else if (q.type === 'predict_output') {
      run = await runCode(code ?? '');
      g = await attempt.submit(prediction, { actualOutput: run.output });
    }
    if (g) ongraded?.(g.correct);
  }

  function retry() {
    attempt.retry();
    run = null;
  }

  const canSubmit = $derived(
    !locked &&
      !attempt.submitting &&
      (q.type === 'mcq'
        ? choice !== null
        : q.type === 'spot_error'
          ? line !== null
          : q.type === 'predict_output'
            ? prediction.trim() !== ''
            : q.type === 'fill_blank'
              ? segments.length - 1 === blanks.filter((b) => b?.trim()).length
              : false),
  );
</script>

<PaperPanel title={title ?? `Check ${index}`} level={2} data-testid="check-{q.id}">
  <form
    onsubmit={(e) => {
      e.preventDefault();
      if (canSubmit) submit();
    }}
  >
    {#if q.type === 'mcq'}
      <fieldset disabled={locked}>
        <legend class="prose">{text}</legend>
        {#each q.choices ?? [] as c, i}
          <label class="choice" class:right={attempt.revealed && i === (q.answerKey as McqKey).correct}>
            <input type="radio" name={id} value={i} bind:group={choice} />
            <span>{c}</span>
            {#if attempt.revealed && i === (q.answerKey as McqKey).correct}<span class="tag">answer</span>{/if}
          </label>
        {/each}
      </fieldset>
    {:else if q.type === 'fill_blank'}
      <p class="prose">{text}</p>
      <pre class="template">{#each segments as seg, i}{seg}{#if i < segments.length - 1}<input
              class="blank"
              aria-label="Blank {i + 1}"
              size="6"
              autocomplete="off"
              spellcheck="false"
              disabled={locked}
              bind:value={blanks[i]}
            />{/if}{/each}</pre>
    {:else if q.type === 'spot_error'}
      <p class="prose">{text}</p>
      <p class="hint-text">Click a line (or move to it with the arrow keys), then submit.</p>
      <SnippetView
        code={code ?? ''}
        label="Code for check {index}"
        pickLine={locked ? undefined : (l) => (line = l)}
        markLines={attempt.revealed ? (q.answerKey as SpotErrorKey).lines : []}
      />
      <p class="picked" aria-live="polite">{line === null ? 'No line selected.' : `Selected line ${line}.`}</p>
    {:else if q.type === 'predict_output'}
      <p class="prose">{text}</p>
      {#if code !== snippet}<SnippetView code={code ?? ''} label="Code for check {index}" />{/if}
      <label class="pred-label" for="{id}-pred">Your prediction</label>
      <textarea id="{id}-pred" rows="3" bind:value={prediction} disabled={locked} spellcheck="false"></textarea>
    {/if}

    <Hints {attempt} />

    {#if !locked}
      <div class="submit-row">
        <InkButton type="submit" disabled={!canSubmit}>{q.type === 'predict_output' ? 'Lock in and run' : 'Check'}</InkButton>
      </div>
    {/if}
  </form>

  {#if run}
    <div class="real">
      <p class="out-label">Real output</p>
      <RunOutput result={run} label="Real output" />
    </div>
  {/if}

  <Feedback {attempt} onretry={retry}>
    {#snippet answer()}
      {#if q.type === 'fill_blank'}
        <p class="prose">
          Accepted: {(q.answerKey as FillBlankKey).blanks.map((b, i) => `blank ${i + 1}: ${b.join(' or ')}`).join('; ')}
        </p>
      {:else if q.type === 'spot_error'}
        <p class="prose">The answer is marked in the code: line {(q.answerKey as SpotErrorKey).lines.join(', ')}.</p>
      {:else if q.type === 'mcq'}
        <p class="prose">The answer is marked above.</p>
      {:else if q.type === 'predict_output'}
        <p class="prose">The actual output is shown above.</p>
      {/if}
    {/snippet}
  </Feedback>
</PaperPanel>

<style>
  form {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  fieldset {
    border: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  legend {
    margin-bottom: 6px;
    padding: 0;
  }
  .choice {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    padding: 6px 8px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    cursor: pointer;
    font-family: var(--font-text);
    font-weight: 400;
  }
  .choice:has(input:checked) {
    background: var(--reward);
  }
  .choice.right {
    border-width: var(--border);
  }
  .choice input {
    margin-top: 3px;
  }
  .tag {
    margin-left: auto;
    font-family: var(--font-ui);
    font-weight: 700;
    font-size: 12px;
    text-transform: uppercase;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 0 6px;
    background: var(--panel);
  }
  .template {
    margin: 0;
    padding: 10px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    background: #ffffff;
    font-family: var(--font-code);
    font-weight: 400;
    font-size: var(--code-size);
    line-height: 1.8;
    white-space: pre;
    overflow-x: auto;
  }
  .blank {
    font: inherit;
    border: none;
    border-bottom: var(--border-thin) solid var(--ink);
    background: #fff1a8;
    padding: 0 4px;
    width: 6ch;
    color: #111111;
  }
  .hint-text,
  .picked {
    margin: 0;
    font-size: 14px;
  }
  .real {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .out-label,
  .pred-label {
    font-size: 14px;
  }
  textarea {
    font-family: var(--font-code);
    font-weight: 400;
    font-size: var(--code-size);
    padding: 8px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    resize: vertical;
    color: #111111;
  }
  .submit-row {
    display: flex;
    gap: 8px;
  }
  p {
    margin: 0;
  }
</style>
