<script lang="ts">
  // The four stages in a row, for orientation. Each card scrolls to its place on the page: Stage 1 to the concept index,
  // Stages 2 to 4 to their sections under "Coming up". The stage you are in is the yellow one.
  import { STAGE_TITLES } from './model';
  import { RULES } from '../progress/rules';
  import type { Stage } from '../types';

  interface Card {
    stage: Stage;
    unlocked: boolean;
    cleared: boolean;
    /** "5 files · 25 questions" for Stages 2 to 4. */
    summary: string;
  }
  interface Props {
    cards: Card[];
    mastered: number;
    total: number;
    chaptersDone: number;
    chapters: number;
    /** The stage you are in. */
    current: Stage;
    onjump: (n: Stage) => void;
  }
  let { cards, mastered, total, chaptersDone, chapters, current, onjump }: Props = $props();

  const pct = Math.round(RULES.masteryThreshold * 100);
  const opens = (n: Stage) => (n === 2 ? `Opens at ${pct}% on all of Stage 1` : `Opens after Stage ${n - 1}`);
</script>

<nav class="stages" aria-label="Stages">
  {#each cards as c (c.stage)}
    <a
      class="stage"
      class:cur={c.stage === current}
      href="#/stage?n={c.stage}"
      data-testid="stage-{c.stage}"
      aria-current={c.stage === current ? 'true' : undefined}
      onclick={(e) => {
        e.preventDefault();
        onjump(c.stage);
      }}
    >
      <div class="top"><span class="n display">{c.stage}</span><span class="t display">{STAGE_TITLES[c.stage]}</span></div>
      {#if c.stage === 1}
        <div class="bar"><i style:width="{total ? (mastered / total) * 100 : 0}%"></i></div>
        <div class="st">
          <b>{mastered}/{total}</b>{` mastered${chapters ? ` · ${chaptersDone}/${chapters} chapters` : ''}${c.cleared ? ' · Cleared' : ''}`}
        </div>
      {:else}
        <div class="st">{c.summary}</div>
        <div class="st muted">{c.unlocked ? (c.cleared ? 'Cleared' : 'Open') : opens(c.stage)}</div>
      {/if}
    </a>
  {/each}
</nav>

<style>
  .stages {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 14px;
  }
  .stage {
    background: var(--panel);
    border: var(--border) solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    padding: 10px 14px;
    display: block;
    color: inherit;
    text-decoration: none;
    min-width: 0;
  }
  .stage:hover {
    transform: translate(-1px, -1px);
  }
  :global(:root[data-mode='dark']) .stage {
    border-color: #05040a;
    box-shadow: 6px 6px 0 #05040a;
  }
  .stage.cur {
    background: var(--reward);
    color: #111;
  }
  .stage.cur .muted {
    color: #3d3a30;
  }
  .stage.cur :global(.bar) {
    background: #fff8;
    border-color: #111;
  }
  .top {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .n {
    font-size: 30px;
    line-height: 1;
  }
  .t {
    font-size: 22px;
    letter-spacing: 0.02em;
  }
  .stage :global(.bar) {
    margin-top: 6px;
  }
  .st {
    font-size: 14px;
    margin-top: 4px;
  }
  @media (max-width: 1000px) {
    .stages {
      grid-template-columns: repeat(2, 1fr);
    }
  }
</style>
