<script lang="ts">
  // Dev-only preview of the new home map (#/dev/map), loaded only in dev builds (App.svelte). A small control bar
  // switches the sample learner, light and dark, motion (on, reduced, fast) and the pace of the way into a track
  // (0.75x, 1x, 1.25x) without touching saved settings; the same choices can be given in the hash
  // (#/dev/map?learner=mixed&mode=dark&motion=still&pace=0.75) for screenshots.
  import { onDestroy } from 'svelte';
  import TopBar from '../lib/ui/TopBar.svelte';
  import MainlandMap from '../lib/home/world/MainlandMap.svelte';
  import PhoneMap from '../lib/home/world/PhoneMap.svelte';
  import TopStrip from '../lib/home/world/TopStrip.svelte';
  import { SAMPLES } from '../lib/home/world/samples';
  import { doorway } from '../lib/home/world/doorway.svelte';
  import { DOOR_PACES } from '../lib/home/world/doors';
  import { router } from '../lib/router.svelte';
  import { applyPalette, theme, type Mode } from '../lib/theme/theme.svelte';
  import { paletteById } from '../lib/theme/palettes';
  import type { MascotPose } from '../lib/home/model';
  import type { Travel } from '../lib/home/world/travel';

  type Motion = 'on' | 'still' | 'fast';
  let learner = $state(SAMPLES[router.query.learner] ? router.query.learner : 'mixed');
  let mode = $state<Mode>(router.query.mode === 'dark' ? 'dark' : router.query.mode === 'light' ? 'light' : theme.mode);
  let motion = $state<Motion>((['on', 'still', 'fast'] as const).find((m) => m === router.query.motion) ?? 'on');
  let open = $state(router.query.bar !== 'hide');
  let pace = $state<number>(DOOR_PACES.find((p) => String(p) === router.query.pace) ?? 1);

  let width = $state(typeof innerWidth === 'number' ? innerWidth : 1280);
  /** Phones get the board's scrolling portrait map. */
  const phone = $derived(width < 700);
  const sample = $derived(SAMPLES[learner]);
  const pose = $derived<MascotPose>(learner === 'all' ? 'cheering' : 'idle');

  $effect(() => {
    applyPalette(paletteById(theme.paletteId), mode);
    const q = new URLSearchParams({ learner, mode, motion, ...(pace !== 1 ? { pace: String(pace) } : {}), ...(open ? {} : { bar: 'hide' }) });
    history.replaceState(null, '', `#/dev/map?${q}`);
  });
  // Leave the saved theme as it was.
  onDestroy(() => applyPalette(paletteById(theme.paletteId), theme.mode));

  // The map starts its travel into the island's door and the door layer follows it (or goes straight in when skipped).
  const select = (id: string, how: { skipped: boolean; travel?: Travel }) => doorway.enter(id, `#/track?track=${id}`, { instant: how.skipped, travel: how.travel });
</script>

<svelte:window bind:innerWidth={width} />

<TopBar>
  {#if sample.summary.streak > 0}
    <span class="streak" data-testid="streak"
      ><svg viewBox="-8 -22 16 23" width="14" height="20" aria-hidden="true"
        ><path d="M0 0 C-8 0 -9 -8 -5 -13 C-4 -9 -2 -9 -2 -10 C-3 -15 0 -19 3 -21 C3 -15 8 -13 7 -6 C7 -2 4 0 0 0 Z" fill="#ef6c3c" stroke="#111" stroke-width="2" stroke-linejoin="round" /></svg
      >Streak {sample.summary.streak} {sample.summary.streak === 1 ? 'day' : 'days'}</span
    >
  {/if}
</TopBar>

<main class="home" class:phone>
  <h1 class="visually-hidden">Your map</h1>
  <TopStrip tracks={sample.tracks} currentId={sample.currentId} summary={sample.summary} />
  <div class="frame">
    {#if phone}
      <PhoneMap tracks={sample.tracks} currentId={sample.currentId} {pose} still={motion === 'still'} speed={motion === 'fast' ? 4 : 1} {pace} onselect={select} />
    {:else}
      <MainlandMap tracks={sample.tracks} currentId={sample.currentId} {pose} still={motion === 'still'} speed={motion === 'fast' ? 4 : 1} {pace} onselect={select} />
    {/if}
  </div>
</main>

<aside class="dev" class:open aria-label="Map preview controls">
  <button type="button" class="toggle" aria-expanded={open} onclick={() => (open = !open)}>{open ? 'Hide' : 'Preview'}</button>
  {#if open}
    <label
      >Learner
      <select bind:value={learner} data-testid="dev-learner">
        {#each Object.entries(SAMPLES) as [id, s] (id)}<option value={id}>{s.label}</option>{/each}
      </select>
    </label>
    <div class="seg" role="group" aria-label="Mode">
      {#each ['light', 'dark'] as const as m (m)}<button type="button" aria-pressed={mode === m} onclick={() => (mode = m)}>{m === 'light' ? 'Light' : 'Dark'}</button>{/each}
    </div>
    <div class="seg" role="group" aria-label="Motion">
      {#each [['on', 'Motion'], ['still', 'Reduced'], ['fast', 'Fast ×4']] as const as [m, label] (m)}<button type="button" aria-pressed={motion === m} onclick={() => (motion = m)}>{label}</button>{/each}
    </div>
    <div class="seg" role="group" aria-label="Pace of the way into a track" title="Plays the way into a track (zoom, door) at this rate">
      <span class="seg-label">Door</span>
      {#each DOOR_PACES as p (p)}<button type="button" aria-pressed={pace === p} data-testid="dev-pace-{p}" onclick={() => (pace = p)}>{p}×</button>{/each}
    </div>
  {/if}
</aside>

<style>
  .home {
    display: flex;
    flex-direction: column;
    height: calc(100dvh - 60px);
    min-height: 480px;
    box-sizing: border-box;
    padding: 0 18px 18px 12px;
  }
  .home.phone {
    height: auto;
    padding: 0;
  }
  .home.phone .frame {
    border-width: 4px 0 0;
    box-shadow: none;
  }
  .frame {
    flex: 1;
    min-height: 0;
    display: flex;
    border: 4px solid #111;
    box-shadow: 6px 6px 0 #111;
  }
  .frame > :global(*) {
    flex: 1;
    min-width: 0;
  }
  .streak {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 15px;
  }
  .dev {
    position: fixed;
    left: 10px;
    bottom: 10px;
    z-index: 50;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    max-width: calc(100vw - 20px);
    padding: 6px 8px;
    font-size: 13px;
    color: var(--ink);
    background: var(--panel);
    border: 2px solid #111;
    box-shadow: 3px 3px 0 #111;
    opacity: 0.94;
  }
  .dev:not(.open) {
    padding: 0;
  }
  .dev label {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .dev select,
  .dev button {
    font: inherit;
    color: var(--ink);
    background: var(--panel);
    border: 2px solid #111;
    padding: 2px 8px;
    cursor: pointer;
  }
  .seg {
    display: flex;
  }
  .seg button + button {
    border-left: 0;
  }
  .seg-label {
    align-self: center;
    margin-right: 6px;
  }
  .seg button[aria-pressed='true'] {
    background: var(--reward);
    color: #111;
  }
  .toggle {
    font-weight: 700;
  }
</style>
