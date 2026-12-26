<script lang="ts">
  // Skill map page: the metro map (also on the home page) and the achievements.
  import { PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import TourButton from '../lib/tour/TourButton.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import MetroMap from '../lib/skills/MetroMap.svelte';
  import { progress } from '../lib/progress/progress.svelte';

  progress.ensure();
  const snap = $derived(progress.snapshot);
  const dateText = (ts: number) => new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
</script>

<TopBar><HeaderProgress /></TopBar>
<main>
  <h1 class="display">Skill map</h1>
  <TourButton />
  {#if progress.error && !snap}
    <p role="alert" class="box">Could not load progress: {progress.error}</p>
  {:else if !snap}
    <p class="box" role="status">Loading…</p>
  {:else}
    <PaperPanel title="Concepts" level={2} data-tour="skills-concepts">
      <MetroMap />
    </PaperPanel>

    <PaperPanel title="Achievements" level={2} data-testid="achievements">
      <ul class="achievements">
        {#each snap.achievements as a (a.id)}
          <li class:got={a.at !== null}>
            <span class="mark" aria-hidden="true">{a.at !== null ? '★' : '☐'}</span>
            <span>
              <strong>{a.title}</strong>
              <span class="small">{a.at !== null ? `Unlocked ${dateText(a.at)}` : `Not yet: ${a.description}`}</span>
            </span>
          </li>
        {/each}
      </ul>
    </PaperPanel>
  {/if}
</main>

<style>
  main {
    max-width: 2800px;
    margin: 0 auto;
    padding: 20px 16px 48px;
    display: flex;
    flex-direction: column;
    gap: 22px;
  }
  h1 {
    margin: 0;
    font-size: 44px;
    line-height: 1.05;
    align-self: flex-start;
    color: var(--ink);
    background: var(--panel);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    padding: 4px 14px;
  }
  .box {
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    padding: 8px 12px;
    margin: 0;
  }
  .achievements {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr));
    gap: 10px;
  }
  .achievements li {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    padding: 8px 10px;
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
    color: var(--ink);
    background: var(--locked);
  }
  .achievements li.got {
    border-style: solid;
    color: var(--on-fill);
    background: var(--reward);
  }
  .achievements li > span:last-child {
    display: flex;
    flex-direction: column;
  }
  .mark {
    font-size: 20px;
    line-height: 1;
  }
</style>
