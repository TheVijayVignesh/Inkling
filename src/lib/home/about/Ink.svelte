<script lang="ts">
  // A line of copy as whole words, each its own span, so the section can ink them in one by one as they are read
  // (AboutSection.svelte sets --p on every word and on every mark). Marked phrases carry a highlighter sweep, a
  // hand-drawn squiggle or a ring. Without script, or under reduced motion, it is plain text with its marks drawn.
  import { parseInk } from './reveal';

  let { text }: { text: string } = $props();
  const runs = $derived(parseInk(text));
</script>

{#each runs as run, r (r)}{#if run.mark}<span class="mk {run.mark}"
      >{#each run.words as w, i (i)}<span class="w">{w}</span>{#if i < run.words.length - 1}{' '}{/if}{/each}{#if run.mark === 'sq'}<svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"
          ><path pathLength="1" d="M1 6 Q 7 1 14 6 T 28 6 T 42 6 T 56 6 T 70 6 T 84 6 T 99 5" /></svg
        >{:else if run.mark === 'ring'}<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M8 24 C 4 8 38 2 68 4 C 97 6 99 30 70 36 C 40 41 5 38 7 17" /></svg>{/if}</span
    >{:else}{#each run.words as w, i (i)}<span class="w">{w}</span>{#if i < run.words.length - 1}{' '}{/if}{/each}{/if}{#if r < runs.length - 1}{' '}{/if}{/each}

<style>
  .w {
    display: inline-block;
  }
  /* Only while the section is live: a word starts faint and takes ink (--p, 0 to 1) as it is read. */
  :global(.about.live) .w {
    opacity: calc(0.16 + 0.84 * var(--p, 0));
    transform: translateY(calc((1 - var(--p, 0)) * 0.16em));
  }
  :global(.about.live .mk.hl:not(.on)) {
    color: inherit;
  }
  .mk {
    position: relative;
  }
  .hl {
    padding: 0 0.14em;
    margin: 0 -0.14em;
    color: var(--on-fill);
    background: linear-gradient(var(--reward), var(--reward)) no-repeat 0 62% / calc(var(--p, 1) * 100%) 80%;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }
  .sq,
  .ring {
    white-space: nowrap;
  }
  svg {
    position: absolute;
    left: 0;
    bottom: -0.28em;
    width: 100%;
    height: 0.42em;
    overflow: visible;
    pointer-events: none;
  }
  .ring svg {
    left: -0.6em;
    top: -0.5em;
    bottom: auto;
    width: calc(100% + 1.2em);
    height: 2.4em;
  }
  path {
    fill: none;
    stroke: var(--boss);
    stroke-width: 3.5;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
    stroke-dasharray: 1;
    stroke-dashoffset: calc(1 - var(--p, 1));
  }
</style>
