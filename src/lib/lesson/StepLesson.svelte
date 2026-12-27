<script lang="ts">
  // A lesson in parts (M10), all on one page and grouped into phases: Learn (intro, warm-up guess, explanations), See it
  // (watch it run, watch out, the experiment) and Check (recap, self-checks, the checks). An outline beside the parts
  // (a dropdown on narrow screens) lists every part and jumps to it. A part counts as read once it has filled a good
  // share of the screen for a moment; guesses and self-checks count once answered. The warm-up guess is the one gate:
  // the parts after it stay dimmed until it is answered or skipped. Progress is remembered per lesson in this browser.
  // On wide screens (see focusLayout) the lesson reads one part at a time instead: the outline in a rail on the left,
  // the part in the middle with Back and Next, the parts coming up and the next lesson on the right.
  import { onMount, tick, type Snippet } from 'svelte';
  import { loadStepProgress, saveStepProgress } from './stepProgress';
  import { tour } from '../tour/tour.svelte';
  import { PaperPanel, InkButton } from '../ui';
  import InlineText from './InlineText.svelte';
  import GuessStep from './GuessStep.svelte';
  import StepCode from './StepCode.svelte';
  import WatchJs from './WatchJs.svelte';
  import WatchSql from './WatchSql.svelte';
  import SnippetView from './SnippetView.svelte';
  import SnippetRun from './SnippetRun.svelte';
  import { hasRuntime, type Language, type Lesson, type LessonStep } from '../types';
  import { focusLayout } from './focusLayout.svelte';

  interface Props {
    /** A lesson with steps, or a primer (no snippet; its self-checks are answered like guesses). */
    lesson: Pick<Lesson, 'id' | 'sources' | 'run' | 'stdin'> & { steps: LessonStep[]; snippet?: string };
    lang: Language;
    /** The line under the recap. */
    doneNote?: string;
    /** A button after the last part that marks the reading finished (the primer); none on lessons. */
    finishLabel?: string;
    /** Shown just before "Watch it run" (the JS predict-then-run question). */
    predict?: Snippet;
    /** The experiment panel, at the end of See it. */
    experiment?: Snippet;
    /** The scored checks, at the end of Check; `checksLabel` names them in the outline. */
    checks?: Snippet;
    checksLabel?: string;
    /** The last part has been read (or the reading finished). */
    oncomplete?: () => void;
    /** One part at a time: the top of the rail (where the lesson sits, its title). */
    rail?: Snippet;
    /** One part at a time: the foot of the rail (the chapter's lessons). */
    lessons?: Snippet;
    /** One part at a time: the next lesson, always one click away on the right. */
    next?: { href: string; title: string; where: string; about: string };
  }
  let {
    lesson,
    lang,
    predict,
    experiment,
    checks,
    checksLabel = 'Checks',
    oncomplete,
    doneNote = "That's the lesson. The checks below are where your answers count.",
    finishLabel,
    rail,
    lessons,
    next,
  }: Props = $props();

  type Phase = 'learn' | 'see' | 'check';
  const PHASES: Record<Phase, { name: string; color: string }> = {
    learn: { name: 'Learn', color: 'var(--info)' },
    see: { name: 'See it', color: 'var(--reward)' },
    check: { name: 'Check', color: 'var(--boss)' },
  };
  const CAPTION: Record<LessonStep['kind'], string> = {
    guess: 'Warm-up guess',
    explain: 'How it works',
    watch: 'Watch it run',
    gotcha: 'Watch out',
    recap: 'Recap',
    selfcheck: 'Self-check',
  };
  const titleOf = (s: LessonStep) => (s.kind === 'explain' ? s.title : CAPTION[s.kind]);
  const asks = (s: LessonStep | undefined) => s?.kind === 'guess' || s?.kind === 'selfcheck';

  // svelte-ignore state_referenced_locally
  const saved = loadStepProgress(lesson.id);
  const steps = $derived(lesson.steps);
  const last = $derived(steps.length - 1);
  /** Which phase each part is in: watch and gotcha (and anything after them) are See it; recap and self-checks Check. */
  const phaseOf = $derived.by(() => {
    let seen = false;
    return steps.map((s): Phase => {
      if (s.kind === 'recap' || s.kind === 'selfcheck') return 'check';
      if (s.kind === 'watch' || s.kind === 'gotcha') seen = true;
      return seen ? 'see' : 'learn';
    });
  });
  const groups = $derived(
    (['learn', 'see', 'check'] as Phase[])
      .map((p) => ({ p, parts: steps.map((_, i) => i).filter((i) => phaseOf[i] === p) }))
      .filter((g) => g.parts.length || (g.p === 'see' && experiment) || (g.p === 'check' && checks)),
  );
  const blurb = (p: Phase) =>
    p === 'learn'
      ? 'What it is and how it works.'
      : p === 'see'
        ? `Watch it run, then the trap to avoid.${experiment ? ' Try your own variations before the checks.' : ''}`
        : `What to remember${checks ? ', then the checks that count toward mastery' : ''}.`;

  /** How far the gate has been passed (older saves: the furthest part shown); the reading finished sets it to the end. */
  let reached = $state(saved.reached);
  // The answer picked on each guess or self-check part, by part index (older saves kept only the warm-up guess).
  // svelte-ignore state_referenced_locally
  let guesses = $state<Record<number, number>>({ ...saved.guesses });
  // svelte-ignore state_referenced_locally
  const firstAt = lesson.steps.findIndex((s) => s.kind === 'guess');
  if (firstAt >= 0 && guesses[firstAt] === undefined && saved.guess !== null) guesses[firstAt] = saved.guess;
  const firstGuess = () => (firstAt >= 0 ? (guesses[firstAt] ?? null) : null);
  /** Parts read: a guess or self-check when answered, any other part once it has been on screen for a moment. */
  let done = $state(new Set<number>(saved.done));
  /** C and C++ watch parts: the line a clicked compiler message points to, by part index. */
  let marks = $state<Record<number, number[]>>({});
  /** The learner's edits to a "Watch it run" snippet, by part; that code is what Run runs. */
  let edited = $state<Record<number, string>>({});
  const doneCount = $derived([...done].filter((i) => i <= last).length);
  const save = () => saveStepProgress(lesson.id, { reached, guess: firstGuess(), guesses, done: [...done] });

  /** The warm-up gate: open once the guess is answered or skipped (or there is none). */
  const gateOpen = $derived(firstAt < 0 || guesses[firstAt] !== undefined || reached > firstAt);
  const gated = (i: number) => !gateOpen && i > firstAt;

  function markRead(i: number) {
    if (done.has(i)) return;
    done = new Set([...done, i]);
    reached = Math.max(reached, i);
    save();
  }
  function skipGate() {
    reached = Math.max(reached, firstAt + 1);
    save();
    if (focus) goTo(String(firstAt + 1));
    else focusPart(firstAt + 1);
  }
  function finishReading() {
    markRead(last);
    reached = last;
    save();
  }
  $effect(() => {
    if (done.has(last) || reached >= last) oncomplete?.();
  });

  // Resuming: the first part not yet read after the furthest one read, brought into view.
  // svelte-ignore state_referenced_locally
  const resumeAt = saved.done.length && saved.done.length < lesson.steps.length ? Math.min(Math.max(...saved.done) + 1, lesson.steps.length - 1) : -1;

  const partId = (i: number | 'experiment' | 'checks' | 'predict') => `step-${lesson.id}-${i}`;
  function focusPart(i: number | 'experiment' | 'checks') {
    const el = document.getElementById(partId(i));
    if (!el) return;
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    // Focus the heading so keyboard and screen-reader users land on the part, without a second jump.
    (el.querySelector('.step-title') as HTMLElement | null)?.focus({ preventScroll: true });
  }
  let outlineOpen = $state(false);
  function jump(i: number | 'experiment' | 'checks') {
    outlineOpen = false;
    if (focus) goTo(String(i));
    else focusPart(i);
  }

  /** One part at a time on wide screens; every part on one page elsewhere. */
  const focus = $derived(focusLayout.on);
  type Slot = { key: string; kind: 'part' | 'predict' | 'experiment' | 'checks'; i: number; p: Phase };
  /** What the middle shows, in reading order: the parts, the predict card before "Watch it run", the experiment and the checks. */
  const slots = $derived.by(() => {
    const out: Slot[] = [];
    for (const g of groups) {
      for (const i of g.parts) {
        if (steps[i].kind === 'watch' && predict && !gated(i)) out.push({ key: 'predict', kind: 'predict', i, p: g.p });
        out.push({ key: String(i), kind: 'part', i, p: g.p });
      }
      if (g.p === 'see' && experiment) out.push({ key: 'experiment', kind: 'experiment', i: -1, p: 'see' });
      if (g.p === 'check' && checks) out.push({ key: 'checks', kind: 'checks', i: -1, p: 'check' });
    }
    return out;
  });
  // svelte-ignore state_referenced_locally
  let at = $state(resumeAt > 0 ? String(resumeAt) : '0');
  const atIdx = $derived(Math.max(0, slots.findIndex((x) => x.key === at)));
  const slot = $derived(slots[atIdx]);
  const slotLocked = (x: Slot) => x.kind === 'part' && gated(x.i);
  const slotTitle = (x: Slot) =>
    x.kind === 'part' ? titleOf(steps[x.i]) : x.kind === 'predict' ? 'Predict, then watch' : x.kind === 'experiment' ? 'Experiment (optional)' : checksLabel;
  const after = $derived(slots[atIdx + 1]);
  const before = $derived(slots[atIdx - 1]);
  /** At the last part or past it: the lesson's reading is done and the next lesson comes first. */
  const atEnd = $derived(!!slot && (slot.kind === 'checks' || (slot.kind === 'part' && slot.i === last)));
  let fmain = $state<HTMLElement>();
  function goTo(key: string) {
    const x = slots.find((y) => y.key === key);
    if (!x || slotLocked(x)) return;
    at = key;
    tick().then(() => {
      if (fmain && fmain.getBoundingClientRect().top < 0) fmain.scrollIntoView({ block: 'start' });
      (fmain?.querySelector('.step-title, h2, h3') as HTMLElement | null)?.focus({ preventScroll: true });
    });
  }
  // Arrow keys move between parts, unless typing in a field or using a control that takes arrows.
  function turnKey(e: KeyboardEvent) {
    if (!focus || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable], .cm-editor, [role=radiogroup], [role=tablist]')) return;
    const to = e.key === 'ArrowRight' ? after : before;
    if (!to || slotLocked(to)) return;
    goTo(to.key);
    e.preventDefault();
  }
  const plain = (t: string) => t.replace(/`/g, '');

  // Reading: a part counts once it fills most of itself (or half the screen, for long parts) for 1.2 seconds.
  const DWELL_MS = 1200;
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  const nodes = new Set<HTMLElement>();
  let io: IntersectionObserver | undefined;
  function onSeen(entries: IntersectionObserverEntry[]) {
    // The tour only shows the lesson: a part lit by its spotlight is not a part read.
    if (tour.active) return;
    for (const e of entries) {
      const i = Number((e.target as HTMLElement).dataset.part);
      const s = steps[i];
      const enough =
        e.isIntersecting &&
        e.intersectionRect.width >= e.boundingClientRect.width * 0.8 &&
        e.intersectionRect.height >= Math.min(e.boundingClientRect.height * 0.6, innerHeight * 0.45);
      if (enough && !asks(s) && !gated(i) && !done.has(i)) {
        if (!timers.has(i)) timers.set(i, setTimeout(() => (timers.delete(i), markRead(i)), DWELL_MS));
      } else if (timers.has(i)) {
        clearTimeout(timers.get(i));
        timers.delete(i);
      }
    }
  }
  function readable(node: HTMLElement, i: number) {
    node.dataset.part = String(i);
    nodes.add(node);
    io?.observe(node);
    return {
      destroy() {
        nodes.delete(node);
        io?.unobserve(node);
        // A part leaving the page (one at a time: Next pressed) before its dwell is up has not been read.
        clearTimeout(timers.get(i));
        timers.delete(i);
      },
    };
  }
  // When the gate opens, parts already on screen are looked at again (observing anew reports where they are now).
  $effect(() => {
    if (gateOpen && io) for (const n of nodes) (io.unobserve(n), io.observe(n));
  });

  // The outline marks the part nearest the top of the reading area.
  let current = $state(0);
  let frame = 0;
  function spy() {
    if (focus) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      let at = 0;
      for (const n of nodes) if (n.getBoundingClientRect().top < 180) at = Math.max(at, Number(n.dataset.part));
      current = at;
    });
  }

  $effect(() => {
    if (focus) return;
    if (resumeAt > 0) tick().then(() => document.getElementById(partId(resumeAt))?.scrollIntoView({ block: 'start', inline: 'start' }));
  });

  onMount(() => {
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(onSeen, { threshold: [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1] });
      for (const n of nodes) io.observe(n);
    }
    addEventListener('scroll', spy, { passive: true });
    spy();
    return () => {
      io?.disconnect();
      for (const t of timers.values()) clearTimeout(t);
      removeEventListener('scroll', spy);
      cancelAnimationFrame(frame);
    };
  });
</script>

<svelte:window onkeydown={turnKey} />

{#snippet partContent(s: LessonStep, i: number)}
    <p class="ptag" aria-hidden="true">
      <span>{s.kind === 'explain' ? 'How it works' : asks(s) ? 'Not scored' : ''}</span>
      {#if done.has(i)}<span class="readmark">✓ Read</span>{/if}
    </p>
    <h3 class="display step-title" tabindex="-1"><InlineText text={titleOf(s)} /></h3>
    {#if s.kind === 'guess' || s.kind === 'selfcheck'}
      {#if s.kind === 'guess'}
        <p class="prose unscored">Not scored: nobody expects you to know yet. Pick what feels right; the answer explains itself.</p>
      {:else}
        <p class="prose unscored">Not scored: a check for yourself. If you miss it, the answer says what to reread.</p>
      {/if}
      <GuessStep
        prompt={s.prompt}
        code={s.code}
        choices={s.choices}
        correct={s.correct}
        reveal={s.reveal}
        {lang}
        initial={guesses[i] ?? null}
        onguess={(c) => {
          guesses[i] = c;
          markRead(i);
        }}
      />
    {:else if s.kind === 'explain'}
      <p class="prose text"><InlineText text={s.text} /></p>
      {#if s.code}<StepCode code={s.code} {lang} files={s.files} run={s.run} stdin={s.stdin} label="Example: {s.title}" />{/if}
    {:else if s.kind === 'watch'}
      <p class="prose text"><InlineText text={s.text} /></p>
      {#if lang === 'js' && s.trace}
        <WatchJs code={s.code ?? lesson.snippet ?? ''} trace={s.trace} />
      {:else if lang === 'sql'}
        <WatchSql code={s.code ?? lesson.snippet ?? ''} />
      {:else if hasRuntime(lang)}
        <!-- C, C++ and Python: the code with its Run (output, diagnostics or traceback, stdin); no stepper yet. -->
        {@const original = s.code ?? lesson.snippet ?? ''}
        {@const changed = edited[i] !== undefined && edited[i] !== original}
        <SnippetView code={original} label="Lesson snippet (editable)" {lang} runLines={marks[i] ?? []} editable onedit={(c) => (edited[i] = c)} />
        <SnippetRun
          language={lang}
          snippet={changed ? edited[i] : original}
          stdin={s.stdin ?? (s.code === undefined ? lesson.stdin : undefined)}
          build={changed ? undefined : (s.run ?? (s.code === undefined ? lesson.run : undefined))}
          online={(l) => (marks[i] = [l])}
          onran={() => {}}
        />
      {:else}
        <SnippetView code={s.code ?? lesson.snippet ?? ''} label="Lesson snippet" {lang} />
        <SnippetRun language={lang === 'svelte' || lang === 'react' ? lang : 'sql'} snippet={s.code ?? lesson.snippet ?? ''} onran={() => {}} />
      {/if}
    {:else if s.kind === 'gotcha'}
      <p class="prose text big"><InlineText text={s.text} /></p>
      {#if s.code}<StepCode code={s.code} {lang} run={s.run} stdin={s.stdin} label="Example of the gotcha" />{/if}
    {:else if s.kind === 'recap'}
      <ul class="prose recap">
        {#each s.points as p, j (j)}<li><InlineText text={p} /></li>{/each}
      </ul>
      {#if lesson.sources?.length}
        <div class="sources" data-testid="lesson-sources">
          <h4 class="display">Learn more</h4>
          <ul class="prose">
            {#each lesson.sources as src (src.url)}
              <li><a href={src.url} target="_blank" rel="noopener noreferrer">{src.title}<span class="visually-hidden"> (opens in a new tab)</span></a></li>
            {/each}
          </ul>
        </div>
      {/if}
      {#if !focus}<p class="prose done-note">{doneNote}</p>{/if}
    {/if}
{/snippet}

{#snippet gateBar()}
  <div class="gatebar" role="status" data-testid="gate">
    <span>Answer the warm-up to unlock the rest of the lesson. It isn't scored.</span>
    <button type="button" class="link" onclick={skipGate} data-testid="gate-skip">Skip the warm-up</button>
  </div>
{/snippet}

{#snippet outline()}
  {#each groups as g (g.p)}
    <p class="ophase display" style:--pc={PHASES[g.p].color}>{PHASES[g.p].name}</p>
    <ol class="oparts">
      {#each g.parts as i (i)}
        <li>
          <button
            type="button"
            class="oitem"
            class:read={done.has(i)}
            class:cur={focus ? at === String(i) : current === i}
            class:dim={gated(i)}
            aria-current={(focus ? at === String(i) : current === i) ? 'step' : undefined}
            onclick={() => jump(i)}
          >
            <span class="tick" aria-hidden="true">{done.has(i) ? '✓' : ''}</span>
            <span><InlineText text={titleOf(steps[i])} /><span class="visually-hidden">{done.has(i) ? ' (read)' : ''}</span></span>
          </button>
        </li>
      {/each}
      {#if g.p === 'see' && experiment}
        <li><button type="button" class="oitem extra" class:cur={focus && at === 'experiment'} onclick={() => jump('experiment')}><span class="tick" aria-hidden="true"></span><span>Experiment (optional)</span></button></li>
      {/if}
      {#if g.p === 'check' && checks}
        <li><button type="button" class="oitem extra" class:cur={focus && at === 'checks'} data-tour={focus ? 'lesson-checks' : undefined} onclick={() => jump('checks')}><span class="tick square" aria-hidden="true"></span><span>{checksLabel}</span></button></li>
      {/if}
    </ol>
  {/each}
{/snippet}

<div class="steps" class:focus data-testid="lesson-steps" data-tour="lesson-steps">
  {#if focus}
  <div class="fgrid">
    <nav class="rail" aria-label="Lesson outline">
      {#if rail}{@render rail()}{/if}
      <p class="count" data-testid="parts-done" data-tour="lesson-progress">{doneCount} of {steps.length} parts read</p>
      <div class="obar" aria-hidden="true"><span style:width="{(doneCount / Math.max(1, steps.length)) * 100}%"></span></div>
      {@render outline()}
      {#if lessons}<div class="rlessons">{@render lessons()}</div>{/if}
    </nav>

    <div class="fmain" bind:this={fmain}>
      {#if resumeAt > 0 && at === String(resumeAt)}<p class="resume prose" data-testid="resume-note">Welcome back: carrying on from part {resumeAt + 1}, {titleOf(steps[resumeAt])}.</p>{/if}
      {#key at}
        <div class="fpanel" style:--pc={PHASES[slot.p].color} data-testid="focus-panel">
          {#if slot.kind === 'part'}
            {@const s = steps[slot.i]}
            <div class="part" id={partId(slot.i)} data-tour={slot.i === firstAt ? 'lesson-guess' : undefined} use:readable={slot.i}>
              <PaperPanel level={3} class="step step-{s.kind}" data-testid="step-{s.kind}">
                {@render partContent(s, slot.i)}
                {#if slot.i === firstAt && !gateOpen}{@render gateBar()}{/if}
                {#if slot.i === last}
                  <div class="endcard" data-testid="lesson-end">
                    {#if finishLabel}
                      {#if done.has(last) && reached >= last}<p class="done-tag">✓ Finished</p>{:else}<InkButton onclick={finishReading} disabled={!gateOpen}>{finishLabel}</InkButton>{/if}
                    {:else}
                      <div>
                        <h4 class="display">End of the lesson</h4>
                        <p class="prose">{checks ? 'The checks come next. They stay here, so you can move on now and come back to them.' : 'That is every part of this lesson.'}</p>
                      </div>
                      {#if checks}<InkButton variant="secondary" size="sm" onclick={() => goTo('checks')}>Do the checks</InkButton>{/if}
                    {/if}
                  </div>
                {/if}
              </PaperPanel>
            </div>
          {:else if slot.kind === 'predict' && predict}
            <div class="part extra" id={partId('predict')}>{@render predict()}</div>
          {:else if slot.kind === 'experiment' && experiment}
            <div class="part extra" id={partId('experiment')}>{@render experiment()}</div>
          {:else if slot.kind === 'checks' && checks}
            <div class="part extra" id={partId('checks')}>{@render checks()}</div>
          {/if}
          <div class="ffoot">
            <span class="where">
              {slot.kind === 'part' ? `Part ${slot.i + 1} of ${steps.length}` : slotTitle(slot).replace(/`/g, '')}
              <span class="keys" aria-hidden="true">· <kbd>←</kbd> <kbd>→</kbd> to move</span>
            </span>
            <span class="fnav">
              {#if before}<InkButton variant="secondary" size="sm" onclick={() => goTo(before.key)}>◀ Back</InkButton>{/if}
              {#if atEnd && next}
                {#if after}<InkButton variant="secondary" size="sm" onclick={() => goTo(after.key)}>Next: <InlineText text={slotTitle(after)} /></InkButton>{/if}
                <a class="golink" href={next.href} data-testid="next-lesson-go">Next lesson: <InlineText text={next.title} /> ▶</a>
              {:else if after && !slotLocked(after)}
                <InkButton size="sm" onclick={() => goTo(after.key)} data-testid="next-part">Next: <InlineText text={slotTitle(after)} /> ▶</InkButton>
              {/if}
            </span>
          </div>
        </div>
      {/key}
    </div>

    <aside class="peek" aria-label="Coming up">
      {#if slots.length > atIdx + 1}
        <h2 class="display plbl">Up next in this lesson</h2>
        <ol class="minis">
          {#each slots.slice(atIdx + 1, atIdx + 5) as x (x.key)}
            <li>
              <button type="button" class="mini" class:locked={slotLocked(x)} style:--pc={PHASES[x.p].color} disabled={slotLocked(x)} onclick={() => goTo(x.key)}>
                <span class="mk">{x.kind === 'part' ? `Part ${x.i + 1}` : PHASES[x.p].name}{slotLocked(x) ? ' · opens after the warm-up' : ''}</span>
                <span class="mt display"><InlineText text={slotTitle(x)} /></span>
              </button>
            </li>
          {/each}
        </ol>
      {:else}
        <h2 class="display plbl">You've reached the end</h2>
      {/if}
      {#if next}
        <a class="nextl" class:soft={!atEnd} href={next.href} data-testid="next-lesson-card">
          <span class="nk"><span>Next lesson · {next.where}</span>{#if !atEnd}<span>skip ahead</span>{/if}</span>
          <span class="nt display"><InlineText text={next.title} /> <span aria-hidden="true">▶</span></span>
          <span class="na">{next.about}</span>
        </a>
      {/if}
    </aside>
  </div>
  {:else}
  <div class="mobile-outline">
    <details bind:open={outlineOpen}>
      <summary><span class="sum-count">{doneCount} of {steps.length} read</span> · <InlineText text={titleOf(steps[current] ?? steps[0])} /></summary>
      <nav aria-label="Lesson outline">{@render outline()}</nav>
    </details>
  </div>

  <div class="layout">
    <nav class="outline" aria-label="Lesson outline">
      <div class="otop">
        <strong class="display">In this lesson</strong>
        <span class="count" data-testid="parts-done">{doneCount} of {steps.length} parts read</span>
      </div>
      <div class="obar" aria-hidden="true"><span style:width="{(doneCount / Math.max(1, steps.length)) * 100}%"></span></div>
      {@render outline()}
    </nav>

    <div class="parts">
      {#if resumeAt > 0}<p class="resume prose" data-testid="resume-note">Welcome back: carrying on from part {resumeAt + 1}, {titleOf(steps[resumeAt])}.</p>{/if}
      {#each groups as g (g.p)}
        <section class="phase" style:--pc={PHASES[g.p].color} aria-labelledby="{lesson.id}-phase-{g.p}">
          <div class="phead">
            <h2 class="display" id="{lesson.id}-phase-{g.p}">{PHASES[g.p].name}</h2>
            <p class="prose">{blurb(g.p)}</p>
          </div>
          {#each g.parts as i (i)}
            {@const s = steps[i]}
            {#if s.kind === 'watch' && predict && !gated(i)}{@render predict()}{/if}
            <div class="part" class:gated={gated(i)} inert={gated(i)} id={partId(i)} data-tour={i === firstAt ? 'lesson-guess' : undefined} use:readable={i}>
              <PaperPanel level={3} class="step step-{s.kind}" data-testid="step-{s.kind}">
                {@render partContent(s, i)}
              </PaperPanel>
            </div>
            {#if i === firstAt && !gateOpen}{@render gateBar()}{/if}
          {/each}
          {#if g.p === 'see' && experiment}
            <!-- Optional and never scored, so the warm-up doesn't hold it back. -->
            <div class="part extra" id={partId('experiment')}>{@render experiment()}</div>
          {/if}
          {#if g.p === 'check' && checks}
            <div class="part extra" id={partId('checks')}>{@render checks()}</div>
          {/if}
        </section>
      {/each}
      {#if finishLabel}
        <div class="finish">
          {#if done.has(last) && reached >= last}
            <p class="done-tag">✓ Finished</p>
          {:else}
            <InkButton onclick={finishReading} disabled={!gateOpen}>{finishLabel}</InkButton>
          {/if}
        </div>
      {/if}
    </div>
  </div>
  {/if}
</div>

<style>
  .steps {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .layout {
    display: grid;
    grid-template-columns: 250px minmax(0, 960px);
    gap: 22px;
    align-items: start;
  }
  .parts {
    display: flex;
    flex-direction: column;
    gap: 22px;
    min-width: 0;
  }

  /* Outline */
  .outline {
    position: sticky;
    top: 14px;
    max-height: calc(100vh - 28px);
    overflow-y: auto;
    background: var(--panel);
    color: var(--ink);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    padding: 12px;
  }
  .otop {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }
  .otop strong {
    font-size: 20px;
    font-weight: 400;
  }
  .count {
    font-size: 13px;
  }
  .obar {
    height: 10px;
    border: 2px solid var(--line);
    border-radius: 2px;
    margin: 6px 0 10px;
    background: var(--panel);
    overflow: hidden;
  }
  .obar span {
    display: block;
    height: 100%;
    background: var(--read);
    transition: width 300ms;
  }
  .ophase {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 10px 0 4px;
    font-size: 16px;
  }
  .ophase::before {
    content: '';
    width: 12px;
    height: 12px;
    border: 2px solid var(--line);
    background: var(--pc);
  }
  .oparts {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .oitem {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    width: 100%;
    text-align: left;
    font-family: var(--font-text);
    font-size: 14px;
    line-height: 1.3;
    color: var(--ink);
    background: none;
    border: 0;
    border-left: 3px solid transparent;
    padding: 4px 6px;
    cursor: pointer;
  }
  .oitem:hover {
    background: var(--locked);
  }
  .oitem.cur {
    border-left-color: var(--boss);
    font-weight: 700;
    background: var(--locked);
  }
  .oitem.dim {
    color: var(--muted);
  }
  .tick {
    flex: none;
    width: 16px;
    height: 16px;
    margin-top: 1px;
    display: grid;
    place-items: center;
    font-size: 10px;
    color: var(--on-fill);
    border: 2px solid var(--line);
    border-radius: 50%;
  }
  .read .tick {
    background: var(--read);
  }
  .extra .tick {
    border-style: dashed;
  }
  .tick.square {
    border-style: solid;
    border-radius: 2px;
  }
  .mobile-outline {
    display: none;
  }

  /* Phases and parts */
  .phase {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .phead {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
  }
  .phead h2 {
    margin: 0;
    font-size: 30px;
    color: var(--on-fill);
    background: var(--pc);
    border: var(--border-thin) solid var(--line);
    box-shadow: 3px 3px 0 var(--line);
    padding: 0 10px;
  }
  .phead p {
    margin: 0;
    font-size: 15px;
    color: var(--ink);
    background: var(--panel);
    padding: 0 6px;
    border-radius: var(--radius);
  }
  .part {
    scroll-margin-top: 16px;
    transition: opacity 250ms;
  }
  .part.extra {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .part.gated {
    opacity: 0.35;
    filter: grayscale(0.6);
  }
  .ptag {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    margin: 0;
    font-size: 13px;
    color: var(--muted);
  }
  .readmark {
    font-weight: 700;
    color: var(--ink);
  }
  .step-title {
    margin: 4px 0 8px;
    font-size: 28px;
    line-height: 1.1;
  }
  .step-title:focus {
    outline: none;
  }
  .step-title:focus-visible {
    outline: 3px solid var(--ink);
  }
  .gatebar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 14px;
    align-items: center;
    color: var(--panel);
    background: var(--ink);
    border-radius: var(--radius);
    padding: 8px 12px;
    font-family: var(--font-text);
  }
  .gatebar .link {
    color: var(--panel);
  }
  .link {
    font: inherit;
    font-size: 15px;
    background: none;
    border: 0;
    text-decoration: underline;
    cursor: pointer;
    padding: 0;
  }
  .unscored,
  .done-note {
    margin: 0;
    font-size: 15px;
  }
  .resume {
    margin: 0;
    align-self: flex-start;
    font-size: 15px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 4px 10px;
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
  .sources h4 {
    margin: 8px 0 4px;
    font-size: 20px;
    font-weight: 400;
  }
  .sources ul {
    margin: 0;
    padding-left: 20px;
  }
  .sources a {
    color: var(--ink);
  }
  .finish {
    display: flex;
  }
  .done-tag {
    margin: 0;
    font-size: 15px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 4px 10px;
  }

  /* One part at a time */
  .fgrid {
    display: grid;
    grid-template-columns: 280px minmax(0, 1fr) minmax(300px, 0.6fr);
    gap: 22px;
    align-items: start;
    max-width: 2400px;
    margin: 0 auto;
    width: 100%;
  }
  .rail {
    position: sticky;
    top: 14px;
    max-height: calc(100vh - 28px);
    overflow-y: auto;
    background: var(--panel);
    color: var(--ink);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    padding: 12px 14px;
  }
  .rail .count {
    margin: 8px 0 0;
  }
  .rlessons {
    border-top: 2px solid var(--line);
    margin-top: 12px;
    padding-top: 10px;
  }
  .fmain {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
    scroll-margin-top: 14px;
  }
  .fpanel {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .fpanel > .part:not(.extra) > :global(.paper-panel) {
    border-top: 12px solid var(--pc);
    min-height: min(560px, calc(100vh - 220px));
  }
  .fpanel .step-title {
    font-size: 40px;
  }
  .fpanel .text,
  .fpanel .recap {
    font-size: 19px;
    line-height: 1.65;
    max-width: 70ch;
  }
  .fpanel .part.extra {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .endcard {
    margin-top: 18px;
    display: flex;
    flex-wrap: wrap;
    gap: 10px 20px;
    align-items: center;
    justify-content: space-between;
    background: var(--inset);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    padding: 12px 16px;
  }
  .endcard h4 {
    margin: 0;
    font-size: 26px;
    font-weight: 400;
  }
  .endcard p {
    margin: 0;
    font-size: 16px;
  }
  .ffoot {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px 16px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    padding: 8px 12px;
  }
  .where {
    font-size: 14px;
  }
  .keys {
    color: var(--muted);
  }
  .keys kbd {
    font: inherit;
    border: 1px solid var(--muted);
    border-radius: 3px;
    padding: 0 4px;
  }
  .fnav {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin-left: auto;
  }
  .golink {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 6px 16px;
    font-size: 17px;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border) solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    text-decoration: none;
  }
  .golink:hover {
    transform: translate(-1px, -1px);
  }
  .peek {
    position: sticky;
    top: 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .plbl {
    margin: 0;
    font-size: 22px;
    color: var(--ink);
  }
  .minis {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .mini {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    width: 100%;
    text-align: left;
    font: inherit;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--line);
    border-left: 8px solid var(--pc);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    padding: 8px 14px;
    cursor: pointer;
  }
  .mini:hover:not(:disabled) {
    background: var(--inset);
  }
  .mini.locked {
    cursor: default;
    color: var(--muted);
    background: var(--locked);
  }
  .mk {
    font-size: 13px;
    color: var(--muted);
  }
  .mt {
    font-size: 22px;
    line-height: 1.1;
    font-weight: 400;
  }
  .nextl {
    display: flex;
    flex-direction: column;
    gap: 2px;
    text-decoration: none;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border) solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    padding: 12px 16px;
  }
  .nextl.soft {
    color: var(--ink);
    background: var(--panel);
    border-width: var(--border-thin);
    box-shadow: var(--shadow-small);
  }
  .nk {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: 13px;
  }
  .nt {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: 30px;
    line-height: 1.05;
    font-weight: 400;
  }
  .nextl.soft .nt {
    font-size: 24px;
  }
  .na {
    font-family: var(--font-text);
    font-weight: 400;
    font-size: 15px;
  }

  @media (max-width: 860px) {
    .layout {
      grid-template-columns: minmax(0, 1fr);
    }
    .outline {
      display: none;
    }
    .mobile-outline {
      display: block;
      position: sticky;
      top: 0;
      z-index: 5;
    }
    .mobile-outline details {
      color: var(--ink);
      background: var(--panel);
      border: var(--border-thin) solid var(--line);
      border-radius: var(--radius);
      box-shadow: var(--shadow-small);
      padding: 8px 12px;
      max-height: 70vh;
      overflow-y: auto;
    }
    .mobile-outline summary {
      cursor: pointer;
      font-weight: 700;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .part,
    .obar span {
      transition: none;
    }
  }
</style>
