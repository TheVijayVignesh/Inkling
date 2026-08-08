<script lang="ts">
  // Right pane during a fight: the issue, the five objectives (two playable now, three written ones in M7), hints
  // with their rank cost, and End fight. Like questions, nothing here navigates or highlights the answer.
  import type { TraceStep } from '../types';
  import type { Study } from '../ide/study.svelte';
  import type { BossFight } from './fight.svelte';
  import { OBJECTIVES } from './engine';
  import { enclosingSymbols } from '../ide/symbols';
  import { RULES } from '../progress/rules';
  import { ComicBadge, InkButton } from '../ui';
  import ConfirmDialog from '../ui/ConfirmDialog.svelte';

  let { fight, study }: { fight: BossFight; study: Study } = $props();
  const st = $derived(fight.state);
  const B = RULES.boss;

  let steps = $state<TraceStep[]>([]);
  let confirmEnd = $state(false);

  const fnHere = $derived.by(() => {
    if (!study.active) return null;
    const syms = enclosingSymbols(study.repo, study.active, study.cursorLine);
    return syms.length ? syms[syms.length - 1].name : null;
  });
  const stepHere = $derived<TraceStep | null>(study.active ? { file: study.active, ...(fnHere ? { name: fnHere } : {}) } : null);
  const fmt = (s: TraceStep) => (s.name ? `${s.name} (${s.file})` : s.file);
  const pins = $derived(study.pins);
  const lastLoc = $derived(fight.last('files'));
  const lastTrace = $derived(fight.last('dataFlow'));

  function move(i: number, d: -1 | 1) {
    const j = i + d;
    if (j < 0 || j >= steps.length) return;
    const next = [...steps];
    [next[i], next[j]] = [next[j], next[i]];
    steps = next;
  }

  const status = (id: 'files' | 'dataFlow', hp: number) => {
    const best = st.best[id];
    return best === 1 ? `Done · ${hp}/${hp} HP` : best > 0 ? `${Math.round(best * hp)}/${hp} HP so far` : `${hp} HP`;
  };
</script>

<div class="boss-panel">
  <section class="issue" aria-labelledby="issue-h">
    <h3 id="issue-h" class="visually-hidden">The issue</h3>
    <p class="prose issue-text" data-testid="issue-text">{fight.issue.text}</p>
  </section>

  <section aria-labelledby="obj-h">
    <h3 id="obj-h" class="display">Objectives</h3>
    <ol class="objectives">
      <li class:done={st.best.files === 1} data-testid="objective-files">
        <p class="head"><strong>1. {OBJECTIVES[0].title}</strong> <span class="hp">{status('files', OBJECTIVES[0].hp)}</span></p>
        {#if st.best.files < 1}
          <p class="how">
            Pin the lines that cause the bug (select them, then Alt+P), up to {B.maxPins} pins, and submit. A pin in the wrong place costs 1
            stamina.
          </p>
          {#if pins.length}
            <ul class="pins" aria-label="Your pins">
              {#each pins as p (p.id)}
                <li>{p.file}, line{p.range[0] === p.range[1] ? ` ${p.range[0]}` : `s ${p.range[0]}–${p.range[1]}`}{p.note ? ` · ${p.note}` : ''}</li>
              {/each}
            </ul>
          {:else}
            <p class="how">No pins yet.</p>
          {/if}
          {#if pins.length > B.maxPins}<p class="how warn">Too many pins: remove some in the Pins tab (max {B.maxPins}).</p>{/if}
          <div>
            <InkButton disabled={st.over || !pins.length || pins.length > B.maxPins} onclick={() => fight.submitLocation(pins)}>Submit location</InkButton>
          </div>
        {/if}
        {#if lastLoc}
          <p class="feedback" aria-live="polite" data-testid="feedback-files">
            {lastLoc.feedback}{#if lastLoc.staminaCost}{' '}<strong>−1 stamina.</strong>{/if}
          </p>
        {/if}
      </li>

      <li class:done={st.best.dataFlow === 1} data-testid="objective-dataFlow">
        <p class="head"><strong>2. {OBJECTIVES[1].title}</strong> <span class="hp">{status('dataFlow', OBJECTIVES[1].hp)}</span></p>
        <p class="prose">{fight.issue.tracePrompt}</p>
        {#if st.best.dataFlow < 1}
          <p class="how">Go to each function in the order it runs and press "Add step". A trace under {Math.round(B.traceStaminaBelow * 100)}% costs 1 stamina.</p>
          <div>
            <button type="button" class="small" disabled={!stepHere || st.over} onclick={() => stepHere && (steps = [...steps, stepHere])}>
              Add step: {stepHere ? fmt(stepHere) : '—'}
            </button>
          </div>
          {#if steps.length}
            <ol class="steps" aria-label="Your trace">
              {#each steps as s, i (i)}
                <li>
                  <span>{fmt(s)}</span>
                  <button type="button" class="icon" aria-label="Move {fmt(s)} up" disabled={i === 0} onclick={() => move(i, -1)}>↑</button>
                  <button type="button" class="icon" aria-label="Move {fmt(s)} down" disabled={i === steps.length - 1} onclick={() => move(i, 1)}>↓</button>
                  <button type="button" class="icon" aria-label="Remove {fmt(s)}" onclick={() => (steps = steps.filter((_, j) => j !== i))}>×</button>
                </li>
              {/each}
            </ol>
          {/if}
          <div>
            <InkButton disabled={st.over || !steps.length} onclick={() => fight.submitTrace(steps)}>Submit trace</InkButton>
          </div>
        {/if}
        {#if lastTrace}
          <p class="feedback" aria-live="polite" data-testid="feedback-dataFlow">
            {lastTrace.feedback}{#if lastTrace.staminaCost}{' '}<strong>−1 stamina.</strong>{/if}
          </p>
        {/if}
      </li>

      {#each OBJECTIVES.slice(2) as o, i (o.id)}
        <li class="written" data-testid="objective-{o.id}">
          <p class="head"><strong>{i + 3}. {o.title}</strong> <span class="hp">{o.hp} HP</span></p>
          <p class="how">A written answer in your own words. <ComicBadge tone="plain">Placeholder · M7</ComicBadge></p>
        </li>
      {/each}
    </ol>
  </section>

  {#if fight.issue.hints.length}
    <section aria-labelledby="hints-h">
      <h3 id="hints-h" class="display">Hints</h3>
      {#if fight.run.hintsUsed}
        <ol class="hints">
          {#each fight.issue.hints.slice(0, fight.run.hintsUsed) as h}<li class="prose">{h}</li>{/each}
        </ol>
      {/if}
      {#if fight.run.hintsUsed < fight.issue.hints.length && !st.over}
        <button type="button" class="hint-btn" onclick={() => fight.showHint()}>
          Show hint ({fight.issue.hints.length - fight.run.hintsUsed} left · −{B.rankHintPenalty} rank points)
        </button>
      {/if}
    </section>
  {/if}

  {#if fight.error}<p class="error" role="alert">{fight.error}</p>{/if}

  {#if !st.over}
    <div class="end">
      <button type="button" class="end-btn" onclick={() => (confirmEnd = true)}>End fight…</button>
    </div>
  {/if}
</div>

<ConfirmDialog
  bind:open={confirmEnd}
  title="End the fight now?"
  message="The damage you've dealt counts toward your rank, and the debrief shows the intended solution. You can fight again any time."
  confirmLabel="End fight"
  onconfirm={() => {
    confirmEnd = false;
    fight.end();
  }}
/>

<style>
  .boss-panel {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  h3 {
    margin: 0 0 6px;
    font-size: 20px;
  }
  p {
    margin: 0;
  }
  .issue-text {
    white-space: pre-line;
    font-size: 15px;
  }
  .objectives {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .objectives > li {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }
  .objectives > li.done {
    border-width: var(--border);
    padding: 6px;
  }
  .objectives > li.written {
    background: var(--locked);
    border-style: dashed;
  }
  .head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 4px 8px;
  }
  .hp {
    font-size: 13px;
  }
  .how,
  .pins {
    font-size: 14px;
  }
  .warn {
    font-weight: 700;
  }
  .pins {
    margin: 0;
    padding-left: 20px;
  }
  .feedback {
    font-size: 14px;
    border-left: var(--border) solid var(--ink);
    padding-left: 8px;
  }
  .steps,
  .hints {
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
  .icon {
    padding: 0 6px;
    margin-left: 2px;
  }
  .small:disabled,
  .icon:disabled {
    color: var(--ink);
    background: var(--panel);
    border-style: dashed;
    cursor: not-allowed;
  }
  .hint-btn,
  .end-btn {
    font: inherit;
    font-size: 14px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
    padding: 3px 10px;
    cursor: pointer;
  }
  .end {
    border-top: var(--border-thin) solid var(--ink);
    padding-top: 10px;
  }
  .end-btn {
    border-style: solid;
  }
  .error {
    padding: 6px 8px;
    border: var(--border-thin) solid var(--ink);
    background: var(--error-fill);
  }
</style>
