<script lang="ts">
  // Dev-only alignment check for mascot v3 (#/gallery/avatar): every wardrobe item on every pose, at home size and
  // larger, plus a few full outfits. Theme and mode switches here change the app's saved theme, like Settings.
  import TopBar from '../lib/ui/TopBar.svelte';
  import { PaperPanel } from '../lib/ui';
  import Character from '../lib/avatar/art/Character.svelte';
  import Shadow from '../lib/avatar/shadow/Shadow.svelte';
  import { SHADOW_CATALOG, type ShadowOutfit } from '../lib/avatar/shadow/catalog';
  import { attackFrames, attackPoseAt } from '../lib/avatar/shadow/poses';
  import type { ShadowPose } from '../lib/avatar/shadow/rig';
  import { POSES } from '../lib/avatar/art/rig';
  import { CATALOG, SLOT_LABELS, isPortraitSlot, type Outfit } from '../lib/avatar/catalog';
  import Portrait from '../lib/avatar/art/portrait/Portrait.svelte';
  import { PALETTES } from '../lib/theme/palettes';
  import { theme, MODE_PREFS } from '../lib/theme/theme.svelte';
  import { router } from '../lib/router.svelte';
  import { SHADOW_SETS, SET_NAMES, type ShadowSet } from '../lib/avatar/shadow/catalog';

  // `?only=mounts` shows just the mount panel (fast to load for screenshots); `&mount=dragon` narrows it to one mount,
  // `&size=280` sets the pose row's size, `&variants=1` adds the mount recolours (off by default: the filmstrip e2e
  // screenshots this page on a 30 s budget).
  const only = $derived(router.query.only);
  // `?only=items&slot=hat` shows just one slot's rows of the item table.
  const slotFilter = $derived(router.query.slot);
  const mountFilter = $derived(router.query.mount as ShadowSet | undefined);
  let size = $state(96);
  const mountSize = $derived(Number(router.query.size) || 160);
  const OUTFITS: { name: string; outfit: Outfit }[] = [
    { name: 'Reader', outfit: { hat: 'hat-newsboy', eyes: 'eyes-spectacles', neck: 'neck-stripes', held: 'held-pencil' } },
    { name: 'Detective', outfit: { eyes: 'eyes-monocle', neck: 'neck-polka', gloves: 'gloves-stars', shoes: 'shoes-spats', held: 'held-magnifier' } },
    { name: 'Show-off', outfit: { hat: 'hat-propeller', eyes: 'eyes-stars', gloves: 'gloves-boxing', shoes: 'shoes-skates' } },
    { name: 'Champion', outfit: { hat: 'hat-crown', neck: 'neck-scarf', gloves: 'gloves-striped', shoes: 'shoes-hightops', held: 'held-quill' } },
  ];
  const METAL_OUTFIT: Outfit = { hat: 'hat-tophat', eyes: 'eyes-monocle', neck: 'neck-medal', gloves: 'gloves-striped', shoes: 'shoes-spats', held: 'held-wand', pattern: 'pattern-stars', companion: 'companion-owl' };
  const full = (set: string, weapon: string): ShadowOutfit => ({ head: `${set}-helm`, armour: `${set}-armour`, gauntlets: `${set}-gauntlets`, boots: `${set}-boots`, weapon });
  const SHADOW_OUTFITS: { name: string; outfit: ShadowOutfit }[] = [
    { name: 'Bare', outfit: {} },
    { name: 'Azure Sovereign + longsword', outfit: full('dragon', 'sword') },
    { name: 'Maledictus + scythe', outfit: full('devil', 'scythe') },
    { name: 'Kagekiri + twin daggers', outfit: full('ninja', 'daggers') },
    { name: 'Heavenbreaker + staff', outfit: full('wukong', 'staff') },
    { name: 'Azure Sovereign + sword + River Dragon', outfit: { ...full('dragon', 'sword'), mount: 'dragon-mount' } },
    { name: 'Maledictus + scythe + Bone Chariot', outfit: { ...full('devil', 'scythe'), mount: 'devil-mount' } },
    { name: 'Kagekiri + daggers + Shadow Fox', outfit: { ...full('ninja', 'daggers'), mount: 'ninja-mount' } },
    { name: 'Heavenbreaker + staff + Somersault', outfit: { ...full('wukong', 'staff'), mount: 'wukong-cloud' } },
    ...SHADOW_CATALOG.filter((i) => i.slot === 'weapon').map((i) => ({ name: i.name, outfit: { weapon: i.id } })),
  ];
  const SHADOW_PIECES = SHADOW_CATALOG.filter((i) => i.slot !== 'weapon' && i.slot !== 'mount' && i.slot !== 'scene' && i.slot !== 'frame').map((i) => ({ name: i.name, outfit: { [i.slot]: i.id } as ShadowOutfit }));
  const ATTACK_ROWS: { name: string; outfit: ShadowOutfit }[] = [
    { name: 'Fists', outfit: {} },
    ...SHADOW_CATALOG.filter((i) => i.slot === 'weapon').map((i) => ({ name: i.name, outfit: { weapon: i.id } })),
    { name: 'Azure Sovereign set (aura flares)', outfit: full('dragon', 'sword') },
    { name: 'River Dragon + sword', outfit: { ...full('dragon', 'sword'), mount: 'dragon-mount' } },
    { name: 'Bone Chariot + scythe', outfit: { ...full('devil', 'scythe'), mount: 'devil-mount' } },
    { name: 'Shadow Fox + daggers', outfit: { ...full('ninja', 'daggers'), mount: 'ninja-mount' } },
    { name: 'Somersault + staff', outfit: { ...full('wukong', 'staff'), mount: 'wukong-cloud' } },
  ];
  const MOUNT_OF: Record<ShadowSet, string> = { dragon: 'dragon-mount', devil: 'devil-mount', ninja: 'ninja-mount', wukong: 'wukong-cloud' };
  const SET_WEAPON: Record<ShadowSet, string> = { dragon: 'sword', devil: 'scythe', ninja: 'daggers', wukong: 'staff' };
  const WEAPONS = ['', 'sword', 'scythe', 'daggers', 'staff', 'hammer', 'halberd'];
  const mounted = (s: ShadowSet, weapon = SET_WEAPON[s]): ShadowOutfit => ({ ...full(s, weapon), mount: MOUNT_OF[s], ...(weapon ? {} : { weapon: undefined }) });
  const MOUNT_SETS = $derived(SHADOW_SETS.filter((s) => !mountFilter || s === mountFilter));
  /** The strike frame (largest arm swing) of an attack, for the weapons row. */
  const strike = (o: ShadowOutfit) => {
    const f = attackFrames(o);
    return f[Math.min(f.length - 2, Math.ceil((f.length - 1) / 2))].pose;
  };
  /** Even time samples through one attack (filmstrip). */
  function film(o: ShadowOutfit, n = 10): ShadowPose[] {
    const total = attackFrames(o).reduce((a, f) => a + f.ms, 0);
    return Array.from({ length: n }, (_, i) => attackPoseAt(o, (total * i) / (n - 1)).pose);
  }
  // Live preview: one attack, played with requestAnimationFrame.
  let playing = $state<{ row: number; pose: ShadowPose } | null>(null);
  function play(row: number) {
    const start = performance.now();
    const tick = (now: number) => {
      const { pose, done } = attackPoseAt(ATTACK_ROWS[row].outfit, now - start);
      playing = done ? null : { row, pose };
      if (!done) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
</script>

<TopBar />
<main data-testid="avatar-gallery">
  <h1 class="display">Mascot v3 and wardrobe</h1>

  <div class="controls" role="group" aria-label="Preview settings">
    <label>Size <select bind:value={size}><option value={96}>96 (home)</option><option value={160}>160</option><option value={40}>40 (boss bar collapsed)</option></select></label>
    <label>Theme <select value={theme.paletteId} onchange={(e) => theme.set(e.currentTarget.value)}>{#each PALETTES as p}<option value={p.id}>{p.name}</option>{/each}</select></label>
    <label>Mode <select value={theme.modePref} onchange={(e) => theme.setMode(e.currentTarget.value as (typeof MODE_PREFS)[number])}>{#each MODE_PREFS as m}<option value={m}>{m}</option>{/each}</select></label>
  </div>

  {#if !only || only === 'metals'}
  <!-- `?only=metals`: gold and silver ink (sheen, glint, sparkles) bare, dressed and holding things, at every size. -->
  <PaperPanel title="Precious metals: gold and silver ink">
    {#each ['body-gold', 'body-silver'] as body (body)}
      <section class="mount" data-testid="metal-{body}">
        <div class="row" data-row="sizes">
          {#each [40, 60, 96, 160, 236] as s (s)}<figure><Character pose="idle" size={s} outfit={{ body }} /><figcaption>{s}</figcaption></figure>{/each}
        </div>
        <div class="row" data-row="dressed">
          {#each POSES as pose (pose)}<figure><Character {pose} size={160} outfit={{ ...METAL_OUTFIT, body }} /><figcaption>{pose}</figcaption></figure>{/each}
        </div>
      </section>
    {/each}
  </PaperPanel>
  {/if}

  {#if !only || only === 'mounts'}
  <PaperPanel title="Shadow: mounts (every pose, every weapon, sizes)">
    {#each MOUNT_SETS as s (s)}
      <section class="mount" data-mount={s} data-testid="mount-{s}">
        <h2>{SET_NAMES[s]} · {SHADOW_CATALOG.find((i) => i.id === MOUNT_OF[s])?.name}</h2>
        <div class="row" data-row="poses">{#each POSES as pose}<figure><Shadow {pose} size={mountSize} outfit={mounted(s)} /><figcaption>{pose}</figcaption></figure>{/each}</div>
        <!-- The pose filmstrip does not need to build dozens of other filtered SVGs off screen. -->
        {#if router.query.row !== 'poses'}
          <div class="row" data-row="weapons">
            {#each WEAPONS as w}<figure><Shadow pose="idle" size={96} outfit={mounted(s, w)} /><Shadow pose="fighting" size={96} outfit={mounted(s, w)} /><Shadow size={96} outfit={mounted(s, w)} frame={strike(mounted(s, w))} flare /><Shadow pose="thinking" size={96} outfit={mounted(s, w)} /><figcaption>{w || 'fists'}: idle, fighting, strike, thinking</figcaption></figure>{/each}
          </div>
          {#if router.query.variants}<div class="row" data-row="variants">{#each SHADOW_CATALOG.filter((i) => i.variantOf === MOUNT_OF[s]) as v (v.id)}<figure><Shadow pose="idle" size={mountSize} outfit={{ ...mounted(s), mount: v.id }} /><Shadow pose="fighting" size={96} outfit={{ ...mounted(s), mount: v.id }} /><figcaption>{v.name}</figcaption></figure>{/each}</div>{/if}
          <div class="row" data-row="film">{#each film(mounted(s)) as f}<Shadow size={72} outfit={mounted(s)} frame={f} />{/each}</div>
          <div class="row" data-row="sizes"><Shadow pose="idle" size={40} outfit={mounted(s)} /><Shadow pose="fighting" size={96} outfit={mounted(s)} /><Shadow pose="idle" size={280} outfit={mounted(s)} /></div>
        {/if}
      </section>
    {/each}
  </PaperPanel>

  {/if}

  {#if !only}
  <PaperPanel title="Shadow">
    <table data-testid="shadow-table">
      <thead><tr><th scope="col">Outfit</th>{#each POSES as pose}<th scope="col">{pose}</th>{/each}</tr></thead>
      <tbody>
        {#each SHADOW_OUTFITS as o}
          <tr><th scope="row">{o.name}</th>{#each POSES as pose}<td><Shadow {pose} {size} outfit={o.outfit} /></td>{/each}</tr>
        {/each}
      </tbody>
    </table>
  </PaperPanel>

  <PaperPanel title="Shadow: attacks (keyframes, then live)">
    <table data-testid="shadow-attacks">
      <tbody>
        {#each ATTACK_ROWS as r, i}
          <tr>
            <th scope="row">{r.name}</th>
            {#each attackFrames(r.outfit).slice(0, -1) as f, k}<td><Shadow {size} outfit={r.outfit} frame={f.pose} flare={k > 0} /></td>{/each}
            <td>
              <button type="button" onclick={() => play(i)}>Play</button>
              <Shadow pose="fighting" {size} outfit={r.outfit} frame={playing?.row === i ? playing.pose : undefined} flare={playing?.row === i} />
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </PaperPanel>

  <PaperPanel title="Shadow: attack filmstrips (even time steps)">
    <table data-testid="shadow-film">
      <tbody>
        {#each ATTACK_ROWS as r}
          <tr>
            <th scope="row">{r.name}</th>
            {#each film(r.outfit) as f}<td class="film"><Shadow size={72} outfit={r.outfit} frame={f} /></td>{/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </PaperPanel>

  <PaperPanel title="Shadow: every armour piece alone">
    <table>
      <thead><tr><th scope="col">Piece</th>{#each POSES as pose}<th scope="col">{pose}</th>{/each}</tr></thead>
      <tbody>
        {#each SHADOW_PIECES as o}
          <tr><th scope="row">{o.name}</th>{#each POSES as pose}<td><Shadow {pose} {size} outfit={o.outfit} /></td>{/each}</tr>
        {/each}
      </tbody>
    </table>
  </PaperPanel>

  <PaperPanel title="Outfits">
    <table>
      <thead><tr><th scope="col">Outfit</th>{#each POSES as pose}<th scope="col">{pose}</th>{/each}</tr></thead>
      <tbody>
        <tr><th scope="row">Default</th>{#each POSES as pose}<td><Character {pose} {size} /></td>{/each}</tr>
        {#each OUTFITS as o}
          <tr><th scope="row">{o.name}</th>{#each POSES as pose}<td><Character {pose} {size} outfit={o.outfit} /></td>{/each}</tr>
        {/each}
      </tbody>
    </table>
  </PaperPanel>

  {/if}
  {#if !only || only === 'portraits'}
  <PaperPanel title="Shadow-only scenes and frames">
    <div class="row">
      {#each SHADOW_CATALOG.filter((i) => i.slot === 'scene' || i.slot === 'frame') as item (item.id)}
        <figure data-item={item.id}>
          <Portrait scene={item.slot === 'scene' ? item.id : undefined} frame={item.slot === 'frame' ? item.id : undefined} width={200}><Shadow pose="idle" size={156} outfit={full('ninja', 'daggers')} /></Portrait>
          <Portrait scene={item.slot === 'scene' ? item.id : undefined} frame={item.slot === 'frame' ? item.id : undefined} width={96}><Shadow pose="fighting" size={75} /></Portrait>
          <figcaption>{item.name}</figcaption>
        </figure>
      {/each}
    </div>
  </PaperPanel>
  {/if}
  {#if !only || only === 'items'}
  <PaperPanel title="Every item on every pose">
    <table>
      <thead><tr><th scope="col">Item</th>{#each POSES as pose}<th scope="col">{pose}</th>{/each}</tr></thead>
      <tbody>
        {#each CATALOG.filter((i) => !slotFilter || i.slot === slotFilter) as item (item.id)}
          <tr data-item={item.id}>
            <th scope="row">{item.name}<br /><span class="caption">{SLOT_LABELS[item.slot].name} · {item.unlock.kind === 'shop' ? `${item.unlock.price} Ink Drops` : item.unlock.kind === "achievement" ? `earned: ${item.unlock.achievement}` : `set reward: ${item.unlock.set}`}</span></th>
            {#each POSES as pose}
              <td>
                {#if isPortraitSlot(item.slot)}
                  <Portrait scene={item.slot === 'scene' ? item.id : undefined} frame={item.slot === 'frame' ? item.id : undefined} width={size}><Character {pose} size={size * 0.78} /></Portrait>
                {:else}<Character {pose} {size} outfit={{ [item.slot]: item.id }} />{/if}
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </PaperPanel>
  {/if}
</main>

<style>
  main {
    padding: 16px;
    display: grid;
    gap: 16px;
  }
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
  }
  table {
    border-collapse: collapse;
  }
  th,
  td {
    padding: 6px 10px;
    text-align: left;
    vertical-align: middle;
    border-bottom: 1px dashed var(--muted);
  }
  td.film {
    padding: 0 2px;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 6px;
  }
  .mount .row {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 6px;
    margin-bottom: 10px;
  }
  .mount figure {
    margin: 0;
    text-align: center;
  }
  .mount figcaption {
    color: var(--muted);
    font-size: 0.8rem;
  }
  .caption {
    color: var(--muted);
    font-size: 0.85rem;
  }
</style>
