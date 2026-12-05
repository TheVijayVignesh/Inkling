<script lang="ts">
  // The answer form for every question type that is not answered by navigating (those live in The Study's task
  // panel): mcq, multi_select, short_answer, fill_blank, spot_error, predict_output, and free_text (graded by rubric
  // through the grading proxy). Restores the last answer.
  import { onMount, tick } from 'svelte';
  import type { FillBlankKey, McqKey, MultiSelectKey, Repo, ShortAnswerKey, SpotErrorKey } from '../types';
  import type { QuestionAttempt } from '../grading/attempt.svelte';
  import { promptText, questionCode } from '../grading/graders';
  import { BLANK } from '../content/validate';
  import type { RunResult } from '../runner/sandbox';
  import { recordedResult, runForTrack } from '../runner/dispatch';
  import { runnerFor } from '../runner/registry';
  import { trackOf } from '../track.svelte';
  import { hasRuntime, isPython, isRust } from '../types';
  import { InkButton, LockNote } from '../ui';
  import SnippetView from './SnippetView.svelte';
  import InlineText from './InlineText.svelte';
  import Hints from './Hints.svelte';
  import QuestionClarify from './QuestionClarify.svelte';
  import Feedback from './Feedback.svelte';
  import RunOutput from './RunOutput.svelte';

  interface Props {
    attempt: QuestionAttempt;
    /** Lesson snippet: the code for predict/spot questions without their own code block. */
    lessonSnippet?: string;
    /** Repo for predict_output drivers (codeRef questions). */
    repo?: Repo;
    /** Show the lesson snippet again inside the question (false when it is right above). */
    showLessonSnippet?: boolean;
    ongraded?: (correct: boolean) => void;
    /** Read only: the question shows, the answer form is replaced by this unlock requirement. */
    lockedReason?: string;
  }
  let { attempt, lessonSnippet, repo, showLessonSnippet = false, ongraded, lockedReason }: Props = $props();

  // One body per attempt (keyed by the parent), so reading the initial props once is intended.
  // svelte-ignore state_referenced_locally
  const a = attempt;
  const q = a.question;
  // svelte-ignore state_referenced_locally
  const snippet = lessonSnippet;
  const text = promptText(q);
  const ownCode = questionCode(q);
  const code = ownCode ?? (q.type === 'fill_blank' ? undefined : snippet);
  const isDriver = q.type === 'predict_output' && !!q.codeRef;
  const id = `q-${q.id}`;
  const segments = q.type === 'fill_blank' ? (code ?? q.prompt).split(BLANK) : [];

  // Answer fields, restored from the latest attempt.
  const last = a.lastAnswer as unknown;
  let choice = $state<number | null>(q.type === 'mcq' && typeof last === 'number' ? last : null);
  let picks = $state<number[]>(q.type === 'multi_select' && Array.isArray(last) ? [...(last as number[])] : []);
  let text1 = $state(q.type === 'short_answer' && typeof last === 'string' ? last : '');
  let blanks = $state<string[]>(q.type === 'fill_blank' && Array.isArray(last) ? [...(last as string[])] : []);
  let line = $state<number | null>(q.type === 'spot_error' && typeof last === 'number' ? last : null);
  let prediction = $state(q.type === 'predict_output' && typeof last === 'string' ? last : '');
  let explanation = $state(q.type === 'free_text' && typeof last === 'string' ? last : '');
  const MAX_CHARS = 4000;
  const words = $derived((explanation.trim().match(/\S+/g) ?? []).length);
  let run = $state<RunResult | null>(null);
  /** predict_output: where the shown output came from, and why the answer can't be submitted (C, C++ and Python: does not compile or stops with an exception, no way to run). */
  let source = $state<'run' | 'recorded'>('run');
  let blocked = $state<string | null>(null);
  const lang = trackOf(q.id);
  const native = hasRuntime(lang);
  /** predict_output: the code is running (before the attempt is submitted), so the form can't be submitted again. */
  let running = $state(false);
  let formEl = $state<HTMLFormElement>();

  const readOnly = $derived(!!lockedReason);
  const locked = $derived(!!a.result || readOnly);

  const execute = async () => {
    const r = await runForTrack(lang, code ?? '', { modules: isDriver && repo ? repo.files : undefined, expected: q.expectedOutput });
    source = r.source;
    blocked = r.blocked ?? null;
    return r;
  };

  // A restored predict_output result shows the real output again (the run is deterministic). A C or C++ program is only
  // re-run when the toolchain is already loaded (no download or compile on page load); otherwise the recorded output shows.
  onMount(() => {
    if (q.type !== 'predict_output' || !a.result || !code || lockedReason) return;
    if (native && runnerFor(lang)?.status() !== 'ready') {
      if (q.expectedOutput !== undefined) {
        source = 'recorded';
        run = recordedResult(q.expectedOutput);
      }
      return;
    }
    execute().then((r) => (run = r.result));
  });

  async function submit() {
    let g = null;
    if (q.type === 'mcq' && choice !== null) g = await a.submit(choice as never);
    else if (q.type === 'multi_select' && picks.length) g = await a.submit([...picks].sort((x, y) => x - y) as never);
    else if (q.type === 'short_answer') g = await a.submit(text1 as never);
    else if (q.type === 'fill_blank') g = await a.submit(segments.slice(1).map((_, i) => blanks[i] ?? '') as never);
    else if (q.type === 'spot_error' && line !== null) g = await a.submit(line as never);
    else if (q.type === 'predict_output') {
      running = true;
      try {
        const r = await execute();
        run = r.result;
        if (r.actual !== null) g = await a.submit(prediction as never, { actualOutput: r.actual, repo });
      } finally {
        running = false;
      }
    } else if (q.type === 'free_text') g = await a.submitFreeText(explanation);
    if (g) ongraded?.(g.correct);
    // The submit button is gone once a result shows (Feedback takes focus); after a failure it is still there.
    else {
      await tick();
      formEl?.querySelector<HTMLElement>('button[type=submit]:not(:disabled)')?.focus();
    }
  }

  async function retry() {
    a.retry();
    run = null;
    // "Try again" disappears with the result: put focus back on the answer field.
    await tick();
    const el =
      formEl?.querySelector<HTMLElement>('input:checked:not(:disabled)') ??
      formEl?.querySelector<HTMLElement>('input:not(:disabled), textarea:not(:disabled), .cm-content');
    el?.focus();
  }

  const canSubmit = $derived(
    !locked &&
      !a.submitting &&
      !running &&
      (q.type === 'mcq'
        ? choice !== null
        : q.type === 'multi_select'
          ? picks.length > 0
          : q.type === 'short_answer'
            ? text1.trim() !== ''
            : q.type === 'spot_error'
              ? line !== null
              : q.type === 'predict_output'
                ? prediction.trim() !== '' && (!isDriver || !!repo)
                : q.type === 'fill_blank'
                  ? segments.slice(1).every((_, i) => blanks[i]?.trim())
                  : q.type === 'free_text'
                    ? explanation.trim() !== '' && explanation.length <= MAX_CHARS
                    : false),
  );

  const isRight = (i: number) =>
    a.revealed && (q.type === 'mcq' ? i === (q.answerKey as McqKey).correct : (q.answerKey as MultiSelectKey).correct.includes(i));
</script>

<form
  class="question-body"
  bind:this={formEl}
  onsubmit={(e) => {
    e.preventDefault();
    if (canSubmit) submit();
  }}
>
  {#if q.type === 'mcq' || q.type === 'multi_select'}
    {#if ownCode}<SnippetView code={ownCode} label="Code for this question" />{/if}
    <fieldset disabled={locked}>
      <legend class="prose">
        <InlineText {text} />
        {#if q.type === 'multi_select'}<span class="sub">Select all that apply.</span>{/if}
      </legend>
      {#each q.choices ?? [] as c, i}
        <label class="choice" class:right={isRight(i)}>
          {#if q.type === 'mcq'}
            <input type="radio" name={id} value={i} bind:group={choice} />
          {:else}
            <input type="checkbox" name={id} value={i} bind:group={picks} />
          {/if}
          <span><InlineText text={c} /></span>
          {#if isRight(i)}<span class="tag">answer</span>{/if}
        </label>
      {/each}
    </fieldset>
  {:else if q.type === 'short_answer'}
    <p class="prose"><InlineText {text} /></p>
    {#if ownCode}<SnippetView code={ownCode} label="Code for this question" />{/if}
    <label class="field-label" for="{id}-short">Your answer</label>
    <input id="{id}-short" class="short" type="text" bind:value={text1} disabled={locked} autocomplete="off" spellcheck="false" />
  {:else if q.type === 'fill_blank'}
    <p class="prose"><InlineText {text} /></p>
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
    <p class="prose"><InlineText {text} /></p>
    <p class="how">Click a line (or move to it with the arrow keys), then check.</p>
    <SnippetView
      code={code ?? ''}
      label="Code for this question"
      pickLine={locked ? undefined : (l) => (line = l)}
      initialPick={line}
      markLines={a.revealed ? (q.answerKey as SpotErrorKey).lines : []}
    />
    <p class="how" aria-live="polite">{line === null ? 'No line selected.' : `Selected line ${line}.`}</p>
  {:else if q.type === 'predict_output'}
    <p class="prose"><InlineText {text} /></p>
    {#if ownCode || showLessonSnippet}<SnippetView code={code ?? ''} label={isDriver ? 'Code that runs against the repo' : 'Code for this question'} />{/if}
    {#if isDriver}<p class="how">This runs against the repo's real files. Read the code to predict what it prints.</p>{/if}
    {#if native && !isDriver && !blocked}<p class="how" data-testid="predict-native-note">{isRust(lang) ? 'Your answer is checked against what this exact program printed when rustc compiled and ran it for the lesson.' : `${isPython(lang) ? 'The program is run for real' : 'The program is compiled and run for real'} when you lock in your answer.`}</p>{/if}
    <label class="field-label" for="{id}-pred">Your prediction</label>
    <textarea id="{id}-pred" rows="3" bind:value={prediction} disabled={locked} spellcheck="false"></textarea>
  {:else if q.type === 'free_text'}
    <p class="prose"><InlineText {text} /></p>
    {#if ownCode}<SnippetView code={ownCode} label="Code for this question" />{/if}
    {#if q.codeRef && !ownCode}<p class="how">Explore the code in the editor, then explain it in your own words.</p>{/if}
    <label class="field-label" for="{id}-text">Your explanation</label>
    <textarea id="{id}-text" class="explain" rows="7" maxlength={MAX_CHARS} bind:value={explanation} disabled={locked} aria-describedby="{id}-count"></textarea>
    <p class="how" id="{id}-count">
      {words} word{words === 1 ? '' : 's'}. Explain the why, not just the what; a few sentences is enough. Graded against a rubric by an AI grader.
    </p>
  {/if}

  {#if readOnly}
    <LockNote requirement={lockedReason ?? ''} />
  {:else}
    <Hints attempt={a} />
    <QuestionClarify attempt={a} />
  {/if}

  {#if !locked}
    <div class="submit-row">
      <InkButton type="submit" disabled={!canSubmit}>
        {q.type === 'predict_output' ? (running ? 'Running…' : isRust(lang) ? 'Lock in and check' : 'Lock in and run') : q.type === 'free_text' ? (a.busy === 'grading' ? 'Grading…' : 'Submit for grading') : 'Check'}
      </InkButton>
    </div>
  {/if}
</form>

{#if blocked}<p class="blocked" role="alert" data-testid="predict-blocked">{blocked}</p>{/if}
{#if run}
  <div class="real">
    <p class="field-label">{source === 'recorded' ? 'Expected output (recorded when the lesson was built)' : 'Real output'}</p>
    <RunOutput result={run} label={source === 'recorded' ? 'Expected output' : 'Real output'} />
  </div>
{/if}

{#if !readOnly}
<Feedback attempt={a} onretry={retry}>
  {#snippet answer()}
    {#if q.type === 'fill_blank'}
      <p class="prose">Accepted: {(q.answerKey as FillBlankKey).blanks.map((b, i) => `blank ${i + 1}: ${b.join(' or ')}`).join('; ')}</p>
    {:else if q.type === 'short_answer'}
      <p class="prose">Accepted: {(q.answerKey as ShortAnswerKey).accept.join(' or ')}</p>
    {:else if q.type === 'spot_error'}
      <p class="prose">Marked in the code: line {(q.answerKey as SpotErrorKey).lines.join(', ')}.</p>
    {:else if q.type === 'mcq' || q.type === 'multi_select'}
      <p class="prose">Marked above.</p>
    {:else if q.type === 'predict_output'}
      <p class="prose">The real output is shown above.</p>
    {:else if q.type === 'free_text'}
      <p class="field-label">A full answer covers:</p>
      <ul class="rubric">
        {#each q.rubric ?? [] as r (r.id)}<li class="prose"><InlineText text={r.point} /></li>{/each}
      </ul>
    {/if}
  {/snippet}
</Feedback>
{/if}

<style>
  .blocked {
    margin: 0;
    font-size: 15px;
    border-left: 4px solid var(--boss);
    padding: 2px 8px;
  }
  .question-body {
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
  .sub {
    display: block;
    font-family: var(--font-ui);
    font-weight: 700;
    font-size: 14px;
    margin-top: 2px;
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
    color: var(--ink);
    background: var(--panel);
  }
  .choice:has(input:checked) {
    color: var(--on-fill);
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
    color: var(--ink);
    background: var(--panel);
  }
  .template {
    margin: 0;
    padding: 10px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    background: var(--code-background);
    color: var(--code-text);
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
    background: var(--blank);
    padding: 0 4px;
    width: 6ch;
    color: var(--ink);
  }
  .how {
    margin: 0;
    font-size: 14px;
  }
  .field-label {
    font-size: 14px;
    margin: 0;
  }
  textarea,
  .short {
    font-family: var(--font-code);
    font-weight: 400;
    font-size: var(--code-size);
    padding: 8px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    color: var(--ink);
    background: var(--field);
  }
  textarea {
    resize: vertical;
  }
  .explain {
    font-family: var(--font-text);
    font-size: 16px;
    line-height: 1.5;
  }
  .rubric {
    margin: 4px 0 0;
    padding-left: 20px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .real {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .submit-row {
    display: flex;
    gap: 8px;
  }
  p {
    margin: 0;
  }
</style>
