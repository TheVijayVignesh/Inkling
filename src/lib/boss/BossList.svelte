<script lang="ts">
  // Bosses with their best (provisional) rank and a way in: Fight / Continue fight, or the lock.
  import { InkButton, LockNote, ComicBadge } from '../ui';
  import { bestRank } from './engine';
  import { stageRequirement } from '../progress/engine';
  import { createProgressStore, type StoredBossRun } from '../store/db';
  import type { Issue } from '../types';

  let { issues, unlocked }: { issues: Issue[]; unlocked: boolean } = $props();
  let runs = $state<Record<string, StoredBossRun[]>>({});

  $effect(() => {
    const store = createProgressStore();
    Promise.all(issues.map(async (i) => [i.id, await store.bossRuns(i.id)] as const)).then((r) => (runs = Object.fromEntries(r)));
  });
</script>

<ul class="bosses">
  {#each issues as b (b.id)}
    {@const mine = runs[b.id] ?? []}
    {@const active = mine.some((r) => r.endedAt === null)}
    <li data-testid="boss-{b.id}">
      <strong class="display name">{b.title}</strong>
      <span>Best rank {bestRank(mine, b) ?? '—'}{#if bestRank(mine, b)} <ComicBadge tone="plain">Provisional</ComicBadge>{/if}</span>
      {#if unlocked}
        <div>
          <InkButton onclick={() => (location.hash = `#/boss?id=${b.id}`)}>{active ? 'Continue fight' : mine.length ? 'Fight again' : 'Fight'}</InkButton>
        </div>
      {:else}
        <LockNote requirement={stageRequirement(4)} />
      {/if}
    </li>
  {/each}
</ul>

<style>
  .bosses {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .bosses li {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }
  .name {
    font-size: 22px;
  }
</style>
