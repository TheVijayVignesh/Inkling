<script lang="ts">
  // "Watch it run" for JavaScript (M10): plays back a trace recorded at publish time (content/tools/trace.mjs) by
  // running the lesson code. Each step is the line about to run, the variables visible there and the output so far.
  // Nothing runs in the browser; the trace is the real run.
  import { onDestroy } from 'svelte';
  import SnippetView from './SnippetView.svelte';
  import type { JsTrace } from '../types';

  let { code, trace }: { code: string; trace: JsTrace } = $props();

  let i = $state(0);
  let playing = $state(false);
  let timer: ReturnType<typeof setInterval> | undefined;
  const PLAY_MS = 1100;

  const last = $derived(trace.steps.length - 1);
  const step = $derived(trace.steps[i]);
  const prev = $derived(i > 0 ? trace.steps[i - 1] : null);
  const finished = $derived(step.line === 0);
  const lineText = (n: number) => code.split('\n')[n - 1]?.trim() ?? '';
  const output = $derived(trace.output.slice(0, step.out));
  /** Per variable: changed since the previous step (with the old value), or new. */
  const rows = $derived(
    step.vars.map(([name, value]) => {
      const before = prev?.vars.find(([n]) => n === name)?.[1];
      const state = !prev ? 'same' : before === undefined ? 'new' : before !== value ? 'changed' : 'same';
      return { name, value, before, state };
    }),
  );

  function go(n: number) {
    i = Math.max(0, Math.min(last, n));
    if (i === last) stop();
  }
  function stop() {
    playing = false;
    clearInterval(timer);
  }
  function play() {
    if (i === last) i = 0;
    playing = true;
    timer = setInterval(() => go(i + 1), PLAY_MS);
  }
  onDestroy(stop);

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') (stop(), go(i + 1), e.preventDefault());
    if (e.key === 'ArrowLeft') (stop(), go(i - 1), e.preventDefault());
  }
</script>

<div class="watch" data-testid="watch-js">
  <SnippetView {code} label="Lesson code, with the line about to run marked" lang="js" runLines={finished ? [] : [step.line]} />

  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div class="controls" role="toolbar" aria-label="Step through the run" tabindex="-1" {onkeydown}>
    <button type="button" onclick={() => (stop(), go(0))} disabled={i === 0}>⏮ Restart</button>
    <button type="button" onclick={() => (stop(), go(i - 1))} disabled={i === 0}>◀ Back</button>
    <button type="button" class="primary" onclick={() => (stop(), go(i + 1))} disabled={i === last} data-testid="watch-step">Step ▶</button>
    <button type="button" onclick={() => (playing ? stop() : play())} aria-pressed={playing}>{playing ? '⏸ Pause' : '▶ Play'}</button>
    <span class="count">Step {i + 1} of {trace.steps.length}</span>
  </div>
  <input
    class="scrub"
    type="range"
    min="0"
    max={last}
    value={i}
    aria-label="Step"
    oninput={(e) => (stop(), go(Number((e.currentTarget as HTMLInputElement).value)))}
  />

  <p class="status" aria-live="polite" data-testid="watch-status">
    {#if finished}
      <strong>Finished.</strong> The program has run to the end.
    {:else}
      <strong>Line {step.line} is next:</strong> <code>{lineText(step.line)}</code>
    {/if}
  </p>

  <div class="panes">
    <div class="pane">
      <h4>Variables</h4>
      {#if rows.length}
        <table data-testid="watch-vars">
          <thead><tr><th scope="col">Name</th><th scope="col">Value</th></tr></thead>
          <tbody>
            {#each rows as r (r.name)}
              <tr class={r.state}>
                <th scope="row"><code>{r.name}</code></th>
                <td>
                  <code>{r.value}</code>
                  {#if r.state === 'changed'}<span class="tag">changed, was <code>{r.before}</code></span>{:else if r.state === 'new'}<span class="tag">new here</span>{/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      {:else}
        <p class="empty">No variables here.</p>
      {/if}
    </div>
    <div class="pane">
      <h4>Output so far</h4>
      {#if output.length}
        <pre data-testid="watch-output">{output.join('\n')}</pre>
      {:else}
        <p class="empty">Nothing printed yet.</p>
      {/if}
    </div>
  </div>
  {#if trace.truncated && finished}<p class="empty">This run has more steps than are shown.</p>{/if}
</div>

<style>
  .watch {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .controls button {
    font: inherit;
    font-size: 15px;
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    box-shadow: 3px 3px 0 var(--line);
    padding: 4px 12px;
    cursor: pointer;
  }
  .controls button.primary {
    background: var(--reward);
  }
  .controls button:disabled {
    background: var(--locked);
    color: var(--ink);
    border-style: dashed;
    box-shadow: none;
    cursor: default;
  }
  .count {
    margin-left: auto;
    font-size: 14px;
  }
  .scrub {
    width: 100%;
    accent-color: var(--ink);
  }
  .status {
    margin: 0;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 6px 10px;
    font-size: 15px;
  }
  .panes {
    display: grid;
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
    gap: 12px;
  }
  @media (max-width: 640px) {
    .panes {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  .pane {
    min-width: 0;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    background: var(--panel);
    padding: 8px 10px;
  }
  h4 {
    margin: 0 0 6px;
    font-family: var(--font-display);
    font-weight: 400;
    letter-spacing: 0.5px;
    font-size: 18px;
  }
  table {
    border-collapse: collapse;
    width: 100%;
    font-size: 14px;
  }
  th,
  td {
    text-align: left;
    vertical-align: top;
    padding: 3px 6px;
    border-top: 1px solid var(--locked);
    overflow-wrap: anywhere;
  }
  thead th {
    border-top: 0;
    font-size: 12px;
    color: var(--muted);
  }
  tr.changed td,
  tr.new td {
    background: var(--blank);
  }
  .tag {
    display: inline-block;
    margin-left: 6px;
    font-size: 12px;
    border: 1px solid var(--ink);
    border-radius: 3px;
    padding: 0 4px;
  }
  code {
    font-family: var(--font-code);
    font-size: 13px;
  }
  pre {
    margin: 0;
    font-family: var(--font-code);
    font-size: 13px;
    white-space: pre-wrap;
    background: var(--code-background);
    padding: 6px 8px;
    border-radius: 3px;
  }
  .empty {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
</style>
