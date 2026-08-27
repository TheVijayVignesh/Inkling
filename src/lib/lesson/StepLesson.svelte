<script lang="ts">
  // A lesson in parts (M10): an optional intro, a warm-up guess (not scored), explanations, watch it run, watch out,
  // recap with further reading. Parts appear one at a time; the guess must be answered before moving on. How far you
  // got (and your guess) is remembered per lesson in this browser, and the lesson reopens at that part.
  import { onMount, type Snippet } from 'svelte';
  import { loadStepProgress, saveStepProgress } from './stepProgress';
  import { PaperPanel, InkButton } from '../ui';
  import InlineText from './InlineText.svelte';
  import GuessStep from './GuessStep.svelte';
  import StepCode from './StepCode.svelte';
  import WatchJs from './WatchJs.svelte';
  import WatchSql from './WatchSql.svelte';
  import SnippetView from './SnippetView.svelte';
  import SnippetRun from './SnippetRun.svelte';
  import type { Language, Lesson, LessonStep } from '../types';

  interface Props {
    lesson: Lesson & { steps: LessonStep[] };
    lang: Language;
    /** Shown just before "Watch it run" (the JS predict-then-run question). */
    predict?: Snippet;
    /** Every step has been reached (the checks follow). */
    oncomplete?: () => void;
  }
  let { lesson, lang, predict, oncomplete }: Props = $props();

  // svelte-ignore state_referenced_locally
  const saved = loadStepProgress(lesson.id);
  const save = () => saveStepProgress(lesson.id, { reached, guess });
  const steps = $derived(lesson.steps);
  const last = $derived(steps.length - 1);
  let reached = $state(saved.reached);
  let guess = $state<number | null>(saved.guess);
  const shown = $derived(steps.slice(0, Math.min(reached, last) + 1));
  const current = $derived(steps[Math.min(reached, last)]);
  const blocked = $derived(current?.kind === 'guess' && guess === null);
  $effect(() => {
    if (reached >= last) oncomplete?.();
  });

  // Resuming: bring the part the learner stopped at into view.
  // svelte-ignore state_referenced_locally
  const resumed = saved.reached > 0 && saved.reached < lesson.steps.length - 1;
  onMount(() => {
    if (resumed) document.getElementById(`step-${lesson.id}-${saved.reached}`)?.scrollIntoView({ block: 'center' });
  });

  function advance(to = reached + 1) {
    reached = Math.min(to, last);
    save();
    // Move focus to the new step's heading so keyboard and screen-reader users land on it.
    queueMicrotask(() => document.getElementById(`step-${lesson.id}-${reached}`)?.focus());
  }

  const CAPTION: Record<LessonStep['kind'], string> = {
    guess: 'Warm-up guess',
    explain: 'How it works',
    watch: 'Watch it run',
    gotcha: 'Watch out',
    recap: 'Recap',
  };
  const titleOf = (s: LessonStep) => (s.kind === 'explain' ? s.title : CAPTION[s.kind]);
</script>

<div class="steps" data-testid="lesson-steps">
  <div class="pips" aria-label="Lesson progress">
    {#each steps as s, i (i)}
      <span class="pip" class:on={i <= reached} title={titleOf(s)}></span>
    {/each}
    <span class="pips-text">Lesson part {Math.min(reached, last) + 1} of {steps.length}</span>
    {#if reached < last}
      <button type="button" class="link" onclick={() => advance(last)}>Show all parts</button>
    {/if}
  </div>
  {#if resumed}<p class="resume prose" data-testid="resume-note">Welcome back: you stopped at part {saved.reached + 1}.</p>{/if}

  {#each shown as s, i (i)}
    {#if s.kind === 'watch' && predict}{@render predict()}{/if}
    <PaperPanel level={2} class="step step-{s.kind}" data-testid="step-{s.kind}">
      <p class="cap" aria-hidden="true"><span class="num">{i + 1}</span>{#if s.kind === 'explain'}How it works{/if}</p>
      <h2 class="display step-title" id="step-{lesson.id}-{i}" tabindex="-1"><InlineText text={titleOf(s)} /></h2>
      {#if s.kind === 'guess'}
        <p class="prose unscored">Not scored: nobody expects you to know yet. Pick what feels right; the answer explains itself.</p>
        <GuessStep
          prompt={s.prompt}
          code={s.code}
          choices={s.choices}
          correct={s.correct}
          reveal={s.reveal}
          {lang}
          initial={guess}
          onguess={(c) => {
            guess = c;
            save();
          }}
        />
      {:else if s.kind === 'explain'}
        <p class="prose text"><InlineText text={s.text} /></p>
        {#if s.code}<StepCode code={s.code} {lang} label="Example: {s.title}" />{/if}
      {:else if s.kind === 'watch'}
        <p class="prose text"><InlineText text={s.text} /></p>
        {#if lang === 'js' && s.trace}
          <WatchJs code={s.code ?? lesson.snippet} trace={s.trace} />
        {:else if lang === 'sql'}
          <WatchSql code={s.code ?? lesson.snippet} />
        {:else}
          <SnippetView code={s.code ?? lesson.snippet} label="Lesson snippet" {lang} />
          <SnippetRun language={lang === 'svelte' ? 'svelte' : 'sql'} snippet={s.code ?? lesson.snippet} onran={() => {}} />
        {/if}
      {:else if s.kind === 'gotcha'}
        <p class="prose text big"><InlineText text={s.text} /></p>
        {#if s.code}<StepCode code={s.code} {lang} label="Example of the gotcha" />{/if}
      {:else if s.kind === 'recap'}
        <ul class="prose recap">
          {#each s.points as p, j (j)}<li><InlineText text={p} /></li>{/each}
        </ul>
        {#if lesson.sources?.length}
          <div class="sources" data-testid="lesson-sources">
            <h3 class="display">Learn more</h3>
            <ul class="prose">
              {#each lesson.sources as src (src.url)}
                <li><a href={src.url} target="_blank" rel="noopener noreferrer">{src.title}<span class="visually-hidden"> (opens in a new tab)</span></a></li>
              {/each}
            </ul>
          </div>
        {/if}
        <p class="prose done-note">That's the lesson. The checks below are where your answers count.</p>
      {/if}
      {#if i === reached && i < last}
        <div class="next">
          <InkButton onclick={() => advance()} disabled={blocked} data-testid="step-next">
            {blocked ? 'Pick an answer first' : `Next: ${CAPTION[steps[i + 1].kind]} ▶`}
          </InkButton>
        </div>
      {/if}
    </PaperPanel>
  {/each}
</div>

<style>
  .unscored,
  .resume,
  .done-note {
    margin: 0;
    font-size: 15px;
  }
  .resume {
    align-self: flex-start;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 4px 10px;
  }
  .sources h3 {
    margin: 8px 0 4px;
    font-size: 20px;
  }
  .sources ul {
    margin: 0;
    padding-left: 20px;
  }
  .sources a {
    color: var(--ink);
  }
  .steps {
    display: flex;
    flex-direction: column;
    gap: 22px;
  }
  .pips {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 6px 10px;
    align-self: flex-start;
  }
  .pip {
    width: 26px;
    height: 10px;
    border: 2px solid var(--line);
    border-radius: 2px;
    background: var(--panel);
  }
  .pip.on {
    background: var(--reward);
  }
  .pips-text {
    font-size: 14px;
    margin-left: 4px;
  }
  .link {
    font: inherit;
    font-size: 14px;
    background: none;
    border: 0;
    color: var(--ink);
    text-decoration: underline;
    cursor: pointer;
    padding: 0 4px;
  }
  .cap {
    margin: 0;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-family: var(--font-display);
    letter-spacing: 0.6px;
    font-size: 15px;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border-thin) solid var(--line);
    padding: 0 8px 0 0;
  }
  :global(.step-gotcha) .cap {
    background: var(--boss);
  }
  .num {
    background: var(--ink);
    color: var(--panel);
    padding: 0 6px;
  }
  .step-title {
    margin: 6px 0 8px;
    font-size: 28px;
    line-height: 1.1;
  }
  .step-title:focus {
    outline: none;
  }
  .step-title:focus-visible {
    outline: 3px solid var(--ink);
  }
  .text {
    margin: 0 0 10px;
    font-size: 17px;
    line-height: 1.55;
  }
  .big {
    font-size: 18px;
  }
  .recap {
    margin: 0;
    padding-left: 22px;
    font-size: 17px;
    line-height: 1.55;
  }
  .next {
    margin-top: 14px;
  }
</style>
