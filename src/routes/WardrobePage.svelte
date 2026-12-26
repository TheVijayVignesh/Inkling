<script lang="ts">
  // The Wardrobe and its Market (docs/DECISIONS.md "The Market"). Left: your character on its pedestal or in its scene,
  // what it wears, and saved outfits. Right: the Market, by category, with filters (affordable, owned, not owned,
  // locked) and tiers. Tap an item for its card: story, Try (preview only), Buy, Wear. Ink Drops are 1 per 10 XP in
  // any track; nothing here changes XP, levels, grading or unlocks. State is said in words, never colour alone.
  import { InkButton, Mascot, PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import TourButton from '../lib/tour/TourButton.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import { wardrobe } from '../lib/avatar/wardrobe.svelte';
  import {
    ALL_ITEMS,
    CHARACTERS,
    CHARACTER_NAMES,
    SAVED_OUTFIT_SLOTS,
    SET_PIECE_SLOTS,
    meets,
    ownsFullSet,
    requirementText,
    shopItem,
    type Character,
    type ShopItem,
  } from '../lib/avatar/wardrobe';
  import { INK_SETS, INK_SET_INFO, PORTRAIT_SLOTS, SLOTS, SLOT_LABELS, TIERS, TIER_NAMES, type InkSet, type Tier } from '../lib/avatar/catalog';
  import { SET_NAMES, SHADOW_CATALOG, shadowItem, type Attack, type ShadowSet, type ShadowSlot } from '../lib/avatar/shadow/catalog';
  import { LORE } from '../lib/avatar/lore';
  import { playAttack, strikePose } from '../lib/avatar/shadow/strike';
  import { mountSet } from '../lib/avatar/shadow/poses';
  import Portrait from '../lib/avatar/art/portrait/Portrait.svelte';
  import type { ShadowOutfit } from '../lib/avatar/shadow/catalog';
  import type { ShadowPose } from '../lib/avatar/shadow/rig';
  import { onDestroy, tick } from 'svelte';
  import type { MascotPose } from '../lib/home/model';
  import { currentOpener, returnFocus } from '../lib/ui/opener';
  import { router } from '../lib/router.svelte';

  progress.ensure();
  wardrobe.ensure();

  const active = $derived(wardrobe.active);
  const owned = $derived(wardrobe.owned);
  const balance = $derived(wardrobe.balance);
  const standing = $derived(wardrobe.standing);

  const POSES: { id: MascotPose; label: string }[] = [
    { id: 'idle', label: 'Idle' },
    { id: 'cheering', label: 'Victory' },
    { id: 'thinking', label: 'Think' },
    { id: 'sleeping', label: 'Rest' },
    { id: 'fighting', label: 'Fight' },
  ];
  let pose = $state<MascotPose>('idle');
  // Fight plays the real attack: Shadow's weapon attack from its stance, Inkling's punch. Click again to replay.
  let frame = $state<ShadowPose | undefined>();
  let flare = $state(false);
  let punch = $state(0);
  let swing: { cancel: () => void } | null = null;
  const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function pick(p: MascotPose) {
    swing?.cancel();
    pose = p;
    if (p !== 'fighting') return;
    if (active === 'inkling') punch++;
    else if (still()) {
      frame = strikePose(shown as ShadowOutfit);
      flare = true;
      setTimeout(() => ((frame = undefined), (flare = false)), 400);
    } else {
      flare = true;
      const a = playAttack(shown as ShadowOutfit, (f) => (frame = f));
      swing = a;
      a.done.then(() => ((flare = false), swing === a && (swing = null)));
    }
  }
  onDestroy(() => swing?.cancel());

  const SHADOW_SLOT_LABELS: Record<ShadowSlot, { name: string; none: string }> = {
    head: { name: 'Head', none: 'Bare head' },
    armour: { name: 'Armour', none: 'Bare chest' },
    gauntlets: { name: 'Gauntlets', none: 'Bare hands' },
    boots: { name: 'Boots', none: 'Bare feet' },
    weapon: { name: 'Weapon', none: 'Fists' },
    mount: { name: 'Mount', none: 'On foot' },
  };
  const SHADOW_SLOT_ORDER: ShadowSlot[] = ['head', 'armour', 'gauntlets', 'boots', 'weapon', 'mount'];
  const ATTACK_NAMES: Record<Attack, string> = { punch: 'punch', slash: 'slash', thrust: 'thrust', smash: 'smash', cleave: 'cleave', 'double-stab': 'double stab', sweep: 'sweep' };
  const labelOf = (slot: string) => (slot in SLOT_LABELS ? SLOT_LABELS[slot as keyof typeof SLOT_LABELS] : SHADOW_SLOT_LABELS[slot as ShadowSlot]);
  const slotName = (it: ShopItem) => labelOf(it.slot).name;

  const worn = $derived(wardrobe.state.equipped[active] as Record<string, string | undefined>);
  const wearing = $derived(
    (active === 'inkling' ? [...SLOTS, ...PORTRAIT_SLOTS] : [...SHADOW_SLOT_ORDER, ...PORTRAIT_SLOTS]).map((s) => ({ slot: s as string, label: labelOf(s).name, none: labelOf(s).none })),
  );

  // ---- trying on (preview only: nothing is bought or worn) ----
  let trial = $state<Record<string, string>>({});
  let stage: HTMLElement | undefined = $state();
  const trialIds = $derived(Object.values(trial));
  const shown = $derived({ ...worn, ...trial } as Record<string, string | undefined>);
  const shownKey = $derived(JSON.stringify(shown) + active);
  /** Ink Drops needed to buy everything being tried that you don't own (and can buy now). */
  const trialCost = $derived(trialIds.filter((id) => !owned.has(id)).reduce((a, id) => a + (shopItem(id)?.price ?? 0), 0));
  /** A worn mount with its own ground (river, hell, the fox's shadow) replaces the pedestal; the cloud floats above it. */
  const ownGround = $derived.by(() => {
    if (active !== 'shadow') return false;
    const s = mountSet(shown as ShadowOutfit);
    return !!s && s !== 'wukong';
  });
  const toStage = () => stage?.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
  function toggleTry(item: ShopItem) {
    if (trial[item.slot] === item.id) {
      const { [item.slot]: _, ...rest } = trial;
      trial = rest;
    } else trial = { ...trial, [item.slot]: item.id };
    toStage();
  }
  function trySet(set: ShadowSet) {
    const next = { ...trial };
    for (const it of SHADOW_CATALOG.filter((i) => i.set === set && !i.variantOf)) next[it.slot] = it.id;
    trial = next;
    toStage();
  }
  const setTried = (set: ShadowSet) => SHADOW_CATALOG.filter((i) => i.set === set && !i.variantOf).every((i) => trial[i.slot] === i.id);
  function tryInkSet(set: InkSet) {
    const ids = [...INK_SET_INFO[set].pieces, INK_SET_INFO[set].reward].filter((id) => shopItem(id));
    const on = ids.every((id) => trial[shopItem(id)!.slot] === id);
    const next = { ...trial };
    for (const id of ids) {
      const slot = shopItem(id)!.slot;
      if (on) delete next[slot];
      else next[slot] = id;
    }
    trial = next;
    toStage();
  }
  const inkSetTried = (set: InkSet) => [...INK_SET_INFO[set].pieces, INK_SET_INFO[set].reward].filter((id) => shopItem(id)).every((id) => trial[shopItem(id)!.slot] === id);
  const stopTrying = () => (trial = {});

  // A mount can be tried only with all four pieces of its set on (worn, or being tried); one you own is never blocked.
  const fullSetOn = (set: ShadowSet) => {
    const on = shown as Record<string, string | undefined>;
    return SET_PIECE_SLOTS.every((slot) => SHADOW_CATALOG.some((i) => i.set === set && i.slot === slot && i.id === on[slot]));
  };
  const setOf = (item: ShopItem) => shadowItem(item.id)?.set;
  const tryBlocked = (item: ShopItem) => {
    const set = item.slot === 'mount' && active === 'shadow' ? setOf(item) : undefined;
    return !!set && trial[item.slot] !== item.id && !owned.has(item.id) && !fullSetOn(set);
  };
  /** Buying a mount needs all four pieces of its set owned (the rule is enforced in buy()). */
  const buyBlocked = (item: ShopItem) => {
    const set = item.slot === 'mount' ? setOf(item) : undefined;
    return !!set && !ownsFullSet(set, owned);
  };
  // Shown inline above the card's buttons until the next action.
  let notice = $state('');
  let status = $state('');
  function onTry(item: ShopItem) {
    if (tryBlocked(item)) {
      const set = SET_NAMES[setOf(item)!];
      notice = `To preview ${item.name}, wear or try all four ${set} pieces first. Use "Try the whole set" in the ${set} section.`;
      return;
    }
    notice = '';
    const on = trial[item.slot] === item.id;
    toggleTry(item);
    // The figure is behind the open card: close it so the preview shows, and say so.
    status = on ? `Stopped trying ${item.name}.` : `Trying on ${item.name}. Nothing is bought until you choose Buy.`;
    if (!on) dialog.close();
  }
  function untry(slot: string) {
    const { [slot]: _, ...rest } = trial;
    trial = rest;
  }

  // ---- items: state, lock reasons, pictures ----
  type CardState = 'equipped' | 'owned' | 'buyable' | 'short' | 'locked';
  const wornBy = (item: ShopItem) => (item.character === 'any' ? active : item.character);
  function stateOf(item: ShopItem): CardState {
    if ((wardrobe.state.equipped[wornBy(item)] as Record<string, string | undefined>)[item.slot] === item.id) return 'equipped';
    if (owned.has(item.id)) return 'owned';
    if (item.price === null || !meets(item.needs, standing)) return 'locked';
    return balance >= item.price ? 'buyable' : 'short';
  }
  /** Why a locked item is locked, as something to do. */
  function lockReason(item: ShopItem): string {
    if (item.rewardOf) return `Own every piece of ${INK_SET_INFO[item.rewardOf].name} to earn it free`;
    if (item.price === null) return item.description;
    return item.needs ? requirementText(item.needs) : '';
  }
  // A mount shows only with its set's armour, so its picture wears that armour too.
  const thumb = (item: ShopItem) => (item.requires ? { armour: item.requires, [item.slot]: item.id } : { [item.slot]: item.id });
  const thumbChar = (item: ShopItem): Character => (item.character === 'any' ? active : item.character);

  // ---- categories and filters ----
  interface Section {
    key: string;
    title: string;
    items: ShopItem[];
    inkSet?: InkSet;
    shadowSet?: ShadowSet;
  }
  const forChar = (c: Character) => ALL_ITEMS.filter((i) => i.character === c || i.character === 'any');
  const slotSections = (c: Character): Section[] => {
    const slots = c === 'inkling' ? [...SLOTS, ...PORTRAIT_SLOTS] : ['weapon', ...PORTRAIT_SLOTS];
    return slots
      .map((s) => ({ key: s, title: c === 'shadow' && s === 'weapon' ? 'Weapons' : labelOf(s).name, items: forChar(c).filter((i) => i.slot === s) }))
      .filter((s) => s.items.length);
  };
  // Heavenbreaker (Wukong) comes last, and its fifth item is the Somersault (the cloud).
  const SET_ORDER: ShadowSet[] = ['dragon', 'devil', 'ninja', 'wukong'];
  const shadowSets: Section[] = SET_ORDER.map((s) => ({ key: `set-${s}`, title: SET_NAMES[s], shadowSet: s, items: SHADOW_CATALOG.filter((i) => i.set === s).map((i) => shopItem(i.id)!) }));
  const inkSets: Section[] = INK_SETS.map((s) => ({
    key: `set-${s}`,
    title: INK_SET_INFO[s].name,
    inkSet: s,
    items: [...INK_SET_INFO[s].pieces, INK_SET_INFO[s].reward].map((id) => shopItem(id)).filter((i): i is ShopItem => !!i),
  })).filter((s) => s.items.length);

  /** Category chips: All, then one per slot (Inkling) or set (Shadow), then Sets (Inkling). */
  const categories = $derived(
    active === 'inkling'
      ? [{ key: 'all', label: 'All' }, ...slotSections('inkling').map((s) => ({ key: s.key, label: s.title })), { key: 'sets', label: 'Sets' }]
      : [{ key: 'all', label: 'All' }, ...shadowSets.map((s) => ({ key: s.key, label: s.title })), ...slotSections('shadow').map((s) => ({ key: s.key, label: s.title }))],
  );
  let category = $state('all');
  const FILTERS = [
    { key: 'all', label: 'Everything' },
    { key: 'affordable', label: 'Can buy now' },
    { key: 'owned', label: 'Owned' },
    { key: 'not-owned', label: 'Not owned' },
    { key: 'locked', label: 'Locked' },
  ] as const;
  type FilterKey = (typeof FILTERS)[number]['key'];
  let filter = $state<FilterKey>('all');
  let sort = $state<'tier' | 'price-up' | 'price-down'>('tier');
  const passes = (item: ShopItem, f: FilterKey) => {
    const st = stateOf(item);
    if (f === 'affordable') return st === 'buyable' && !buyBlocked(item);
    if (f === 'owned') return st === 'owned' || st === 'equipped';
    if (f === 'not-owned') return st !== 'owned' && st !== 'equipped';
    if (f === 'locked') return st === 'locked';
    return true;
  };
  const allSections = $derived(active === 'inkling' ? [...slotSections('inkling'), ...inkSets] : [...shadowSets, ...slotSections('shadow')]);
  const visibleSections = $derived.by(() => {
    const base =
      category === 'all'
        ? active === 'inkling'
          ? slotSections('inkling')
          : [...shadowSets, ...slotSections('shadow')]
        : category === 'sets'
          ? inkSets
          : allSections.filter((s) => s.key === category);
    const order = (i: ShopItem) => (sort === 'tier' ? TIERS.indexOf(i.tier) * 10000 + (i.price ?? 5000) : sort === 'price-up' ? (i.price ?? 1e6) : -(i.price ?? -1));
    return base
      .map((s) => ({ ...s, items: s.inkSet || s.shadowSet ? s.items.filter((i) => passes(i, filter)) : s.items.filter((i) => passes(i, filter)).sort((a, b) => order(a) - order(b)) }))
      .filter((s) => s.items.length || ((s.inkSet || s.shadowSet) && filter === 'all'));
  });
  const countFor = (f: FilterKey) => forChar(active).filter((i) => passes(i, f)).length;
  const ownedCount = $derived(forChar(active).filter((i) => owned.has(i.id)).length);
  $effect(() => {
    // A category that the other character doesn't have falls back to All.
    if (!categories.some((c) => c.key === category)) category = 'all';
  });
  // #/market opens the page with the Market in view.
  let market: HTMLElement | undefined = $state();
  $effect(() => {
    if (router.path === '/market' && market && wardrobe.loaded) market.scrollIntoView({ block: 'start', behavior: 'auto' });
  });

  // ---- the item card ----
  let openId = $state<string | null>(null);
  const card = $derived(openId ? shopItem(openId)! : null);
  const cardState = $derived(card ? stateOf(card) : null);
  let confirming = $state(false);
  let cardError = $state<string | null>(null);
  let busy = $state(false);
  /** After a purchase: what was bought and what it unlocked (set rewards). */
  let bought = $state<{ id: string; earned: string[] } | null>(null);
  let dialog: HTMLDialogElement;
  let opener: HTMLElement | null = null;
  function openCard(item: ShopItem) {
    opener = currentOpener();
    openId = item.id;
    confirming = false;
    cardError = null;
    bought = null;
    notice = '';
    dialog.showModal();
  }
  async function confirmBuy() {
    if (!card) return;
    busy = true;
    const before = new Set(wardrobe.state.earned);
    const r = await wardrobe.buy(card.id).catch(() => null);
    busy = false;
    if (r?.ok) {
      confirming = false;
      const earned = wardrobe.state.earned.filter((id) => !before.has(id));
      bought = { id: card.id, earned };
      status = `Bought ${card.name}. ${wardrobe.balance} Ink Drops left.`;
      progress.toast(`Bought ${card.name}!`);
      for (const id of earned) progress.toast(`Set complete! ${shopItem(id)?.name ?? id} added free.`);
      // Focus moves to the button that replaced Buy, so keyboard users are not dropped on <body>.
      await tick();
      dialog.querySelector<HTMLElement>('[data-testid="card-wear"]')?.focus();
    } else
      cardError = r
        ? r.reason === 'poor'
          ? 'Not enough Ink Drops.'
          : r.reason === 'locked'
            ? `Locked: ${card.needs ? requirementText(card.needs) : ''}.`
            : r.reason === 'needs-set'
              ? 'Own the whole set first.'
              : 'You already own this.'
        : 'Could not save the purchase.';
  }
  async function wear(item: ShopItem) {
    await wardrobe.wear(item.id);
    // What you wear replaces what you were only trying in that slot.
    const { [item.slot]: _, ...rest } = trial;
    trial = rest;
    status = `${item.name} equipped.`;
  }
  async function takeOff(slot: string, name: string) {
    await wardrobe.takeOff(active, slot);
    status = `${name} taken off.`;
  }
  async function choose(c: Character) {
    await wardrobe.setActive(c);
    swing?.cancel();
    pose = 'idle';
    trial = {};
    status = `${CHARACTER_NAMES[c]} is now in use.`;
  }

  // ---- saved outfits ----
  const saved = $derived(Array.from({ length: SAVED_OUTFIT_SLOTS }, (_, i) => wardrobe.state.saved?.[active]?.[i] ?? null));
  let names = $state<string[]>(['', '', '']);
  async function saveLook(i: number) {
    await wardrobe.saveOutfit(i, names[i] || saved[i]?.name || `Outfit ${i + 1}`);
    names[i] = '';
    status = `Saved as ${wardrobe.state.saved?.[active]?.[i]?.name}.`;
  }
  async function wearLook(i: number) {
    await wardrobe.wearOutfit(i);
    trial = {};
    status = `Wearing ${saved[i]?.name}.`;
  }
  async function deleteLook(i: number) {
    const n = saved[i]?.name;
    await wardrobe.deleteOutfit(i);
    status = `${n} deleted.`;
  }

  const tierBadge = (t: Tier) => TIER_NAMES[t];
  const setProgress = (s: Section) => {
    const pieces = s.inkSet ? INK_SET_INFO[s.inkSet].pieces : SHADOW_CATALOG.filter((i) => i.set === s.shadowSet && !i.variantOf).map((i) => i.id);
    return { have: pieces.filter((id) => owned.has(id)).length, of: pieces.length };
  };
</script>

{#snippet figure(c: Character, outfit: Record<string, string | undefined>, size: number, p: MascotPose = 'idle')}
  {#if outfit.scene || outfit.frame}
    <Portrait scene={outfit.scene} frame={outfit.frame} width={size}><Mascot character={c} pose={p} {outfit} size={size * 0.78} /></Portrait>
  {:else}
    <Mascot character={c} pose={p} {outfit} {size} />
  {/if}
{/snippet}

{#snippet tile(item: ShopItem)}
  {@const st = stateOf(item)}
  <li>
    <button
      type="button"
      class="tile tier-{item.tier}"
      class:worn={st === 'equipped'}
      class:locked={st === 'locked'}
      class:trying={trial[item.slot] === item.id}
      data-testid="item-{item.id}"
      data-state={st}
      data-tier={item.tier}
      data-trying={trial[item.slot] === item.id}
      aria-label="{item.name}, {tierBadge(item.tier)}: {st === 'equipped' ? 'equipped' : st === 'owned' ? 'owned' : st === 'locked' ? `locked. ${lockReason(item)}` : `${item.price} Ink Drops`}"
      onclick={() => openCard(item)}
    >
      <span class="badge" data-tier={item.tier}>{tierBadge(item.tier)}</span>
      <span class="pic">{@render figure(thumbChar(item), thumb(item), 84)}</span>
      <span class="name">{item.name}</span>
      <span class="state">
        {#if st === 'equipped'}<strong>Equipped</strong>
        {:else if st === 'owned'}<strong>Owned</strong>
        {:else if st === 'locked'}<strong>Locked</strong><br /><span class="why">{lockReason(item)}</span>
        {:else}{item.price} Ink Drops{/if}
        {#if st === 'short'}<br />Need {item.price! - balance} more{/if}
        {#if trial[item.slot] === item.id}<br /><em>Trying</em>{/if}
      </span>
    </button>
  </li>
{/snippet}

<TopBar><HeaderProgress /></TopBar>
<main data-testid="wardrobe">
  <h1 class="display">Wardrobe</h1>
  <TourButton />
  <p class="lead">Dress up your character, save outfits, and shop in the Market. Earn 1 Ink Drop for every 10 XP, in any track. Looks only: XP, levels, unlocks and grading never change.</p>

  <div class="layout">
    <div class="aside">
      <div class="switch" role="radiogroup" aria-label="Character" data-tour="wardrobe-characters">
        {#each CHARACTERS as c (c)}
          <label class="choice" class:selected={active === c}>
            <input type="radio" name="wardrobe-character" value={c} checked={active === c} data-testid="char-{c}" onchange={() => choose(c)} />
            <span class="cname">{CHARACTER_NAMES[c]}</span>
            <span class="sub">{active === c ? 'In use' : c === 'inkling' ? 'The ink-drop mascot' : 'The silhouette fighter'}</span>
          </label>
        {/each}
      </div>
      <section class="center" aria-label="Preview" bind:this={stage}>
        <div class="stage" class:scened={!!shown.scene} data-testid="wardrobe-preview" data-tour="wardrobe-preview">
          {#if wardrobe.loaded}
            {#key shownKey}
              <div class="figure">
                {#key punch}
                  <div class:punch={punch > 0 && pose === 'fighting'}>
                    {#if shown.scene || shown.frame}
                      <Portrait scene={shown.scene} frame={shown.frame} width={300}><Mascot character={active} {pose} outfit={shown} size={236} {frame} {flare} /></Portrait>
                    {:else}
                      <Mascot character={active} {pose} outfit={shown} size={280} {frame} {flare} />
                    {/if}
                  </div>
                {/key}
              </div>
            {/key}
          {/if}
          {#if !ownGround && !shown.scene && !shown.frame}<div class="pedestal" aria-hidden="true"><div class="rim"></div><div class="top"></div></div>{/if}
        </div>
        <div class="poses" role="group" aria-label="Preview pose">
          {#each POSES as p (p.id)}
            <button type="button" class="pose" aria-pressed={pose === p.id} data-testid="pose-{p.id}" onclick={() => pick(p.id)}>{p.label}</button>
          {/each}
        </div>
        {#if trialIds.length}
          <div class="trying" data-testid="trying">
            <p>Trying on: {trialIds.map((id) => shopItem(id)?.name).join(', ')}.{#if trialCost}{' '}The ones you don’t own cost {trialCost} Ink Drops.{/if}</p>
            <InkButton variant="secondary" data-testid="stop-trying" onclick={stopTrying}>Stop trying</InkButton>
          </div>
        {/if}
      </section>

      {#if wardrobe.error}
        <p class="error" role="alert">Your wardrobe couldn’t load. Reload the page to try again.</p>
      {:else if !wardrobe.loaded}
        <p class="loading" role="status">Loading your wardrobe…</p>
      {:else}
        <PaperPanel title="Wearing" level={2}>
          <ul class="wearing" data-testid="wearing">
            {#each wearing as w (w.slot)}
              <li data-slot={w.slot}>
                <span class="slot">{w.label}</span>
                {#if trial[w.slot]}
                  <span>{shopItem(trial[w.slot])?.name} <em class="tag">Trying</em></span>
                  <InkButton variant="secondary" size="sm" aria-label="Stop trying {shopItem(trial[w.slot])?.name}" data-testid="untry-{w.slot}" onclick={() => untry(w.slot)}>Remove</InkButton>
                {:else if worn[w.slot] && shopItem(worn[w.slot]!)}
                  <span>{shopItem(worn[w.slot]!)?.name}</span>
                  <InkButton variant="secondary" size="sm" aria-label="Take off {shopItem(worn[w.slot]!)?.name}" data-testid="takeoff-{w.slot}" onclick={() => takeOff(w.slot, shopItem(worn[w.slot]!)?.name ?? w.label)}>Take off</InkButton>
                {:else}
                  <span class="none">{w.none}</span>
                {/if}
              </li>
            {/each}
          </ul>
        </PaperPanel>
        <PaperPanel title="Saved outfits" level={2}>
          <p class="hint">Save what {CHARACTER_NAMES[active]} wears now, and put it back on in one tap. Only items you own are saved.</p>
          <ol class="looks" data-testid="saved-outfits">
            {#each saved as look, i (i)}
              <li data-testid="outfit-{i}">
                <span class="lookpic">{#if look}<Mascot character={active} pose="idle" outfit={look.outfit} size={44} />{/if}</span>
                <label class="lookname">
                  <span class="sr-only">Name for outfit {i + 1}</span>
                  <input type="text" maxlength="24" placeholder={look?.name ?? `Outfit ${i + 1} (empty)`} bind:value={names[i]} data-testid="outfit-name-{i}" />
                </label>
                <span class="lookbtns">
                  <InkButton variant="secondary" size="sm" data-testid="outfit-save-{i}" onclick={() => saveLook(i)}>{look ? 'Replace' : 'Save'}</InkButton>
                  {#if look}
                    <InkButton size="sm" data-testid="outfit-wear-{i}" aria-label="Wear {look.name}" onclick={() => wearLook(i)}>Wear</InkButton>
                    <InkButton variant="secondary" size="sm" data-testid="outfit-delete-{i}" aria-label="Delete {look.name}" onclick={() => deleteLook(i)}>Delete</InkButton>
                  {/if}
                </span>
              </li>
            {/each}
          </ol>
        </PaperPanel>
      {/if}
      <p class="sr" role="status" aria-live="polite" data-testid="wardrobe-status">{status}</p>
    </div>

    <div class="shop" bind:this={market} id="market" data-tour="market">
      {#if wardrobe.error || !wardrobe.loaded}
        <PaperPanel title="Market" level={2}><p class="loading">{wardrobe.error ? 'Items are unavailable.' : 'Loading items…'}</p></PaperPanel>
      {:else}
        <PaperPanel title="Market" level={2}>
          <div class="wallet" data-tour="market-balance">
            <p class="balance" data-testid="wardrobe-balance"><strong>{balance}</strong> Ink Drops to spend</p>
            <p class="owned-count" data-testid="owned-count">{ownedCount} of {forChar(active).length} {CHARACTER_NAMES[active]} items owned</p>
          </div>
          <nav class="cats" aria-label="Market categories">
            {#each categories as c (c.key)}
              <button type="button" class="chip" aria-pressed={category === c.key} data-testid="cat-{c.key}" onclick={() => (category = c.key)}>{c.label}</button>
            {/each}
          </nav>
          <div class="filters">
            <div class="chips" role="group" aria-label="Show">
              {#each FILTERS as f (f.key)}
                <button type="button" class="chip small" aria-pressed={filter === f.key} data-testid="filter-{f.key}" onclick={() => (filter = f.key)}>{f.label} ({countFor(f.key)})</button>
              {/each}
            </div>
            <label class="sort">Sort
              <select bind:value={sort} data-testid="sort">
                <option value="tier">By tier</option>
                <option value="price-up">Price, low to high</option>
                <option value="price-down">Price, high to low</option>
              </select>
            </label>
          </div>

          {#each visibleSections as g (g.key)}
            <section class="group" aria-labelledby="sec-{g.key}" data-testid="section-{g.key}">
              <div class="grouphead">
                <h3 id="sec-{g.key}" class="display">{g.title}</h3>
                {#if g.inkSet || g.shadowSet}
                  {@const p = setProgress(g)}
                  <span class="setprog" data-testid="setprog-{g.key}">{p.have} of {p.of} pieces owned</span>
                  {#if g.shadowSet}
                    <InkButton variant="secondary" size="sm" data-testid="tryset-{g.shadowSet}" aria-pressed={setTried(g.shadowSet)} onclick={() => trySet(g.shadowSet!)}>
                      {setTried(g.shadowSet) ? 'Trying the set' : 'Try the whole set'}
                    </InkButton>
                  {:else if g.inkSet}
                    <InkButton variant="secondary" size="sm" data-testid="tryset-{g.inkSet}" aria-pressed={inkSetTried(g.inkSet)} onclick={() => tryInkSet(g.inkSet!)}>
                      {inkSetTried(g.inkSet) ? 'Trying the set' : 'Try the whole set'}
                    </InkButton>
                  {/if}
                {/if}
              </div>
              {#if g.inkSet}<p class="hint">Own all {INK_SET_INFO[g.inkSet].pieces.length} pieces and {shopItem(INK_SET_INFO[g.inkSet].reward)?.name} is added free.</p>{/if}
              {#if g.items.length}
                <ul class="tiles">{#each g.items as item (item.id)}{@render tile(item)}{/each}</ul>
              {:else}
                <p class="hint">Nothing in this set matches the filter.</p>
              {/if}
            </section>
          {:else}
            <p class="empty" data-testid="market-empty">Nothing here matches “{FILTERS.find((f) => f.key === filter)?.label}”. Try another filter.</p>
          {/each}
        </PaperPanel>
      {/if}
    </div>
  </div>
</main>

<dialog
  bind:this={dialog}
  aria-labelledby="card-title"
  data-testid="item-card"
  onclose={() => {
    notice = '';
    openId = null;
    confirming = false;
    bought = null;
    returnFocus(opener);
  }}
>
  {#if card}
    <div class="cardhead">
      <span class="cardpic">{@render figure(thumbChar(card), thumb(card), 120)}</span>
      <div>
        <h2 id="card-title" class="display">{card.name}</h2>
        <p class="meta">
          <span class="badge" data-tier={card.tier} data-testid="card-tier">{tierBadge(card.tier)}</span>
          {slotName(card)}{#if shadowItem(card.id)?.set} · {SET_NAMES[shadowItem(card.id)!.set!]}{/if}{#if card.set} · Part of {INK_SET_INFO[card.set].name}{/if}
          {#if shadowItem(card.id)?.attack} · Attack: {ATTACK_NAMES[shadowItem(card.id)!.attack!]}{/if}
          {#if card.character === 'any'} · For either character{/if}
        </p>
        <p class="stateline" data-testid="card-state">
          {#if cardState === 'equipped'}<strong>Equipped</strong>
          {:else if cardState === 'owned'}<strong>Owned</strong>
          {:else if cardState === 'locked'}<strong>Locked</strong>{#if card.price !== null}{' · '}{card.price} Ink Drops{/if}
          {:else}<strong>{card.price} Ink Drops</strong>{#if cardState === 'short'}{' · '}Need {card.price! - balance} more{/if}{/if}
        </p>
      </div>
    </div>
    <p class="lore" data-testid="card-lore">{LORE[card.id] ?? card.description}</p>
    {#if card.slot === 'mount'}
      <p class="req" id="mount-note" data-testid="card-mount-note">Own all four {SET_NAMES[setOf(card)!]} pieces (head piece, armour, gauntlets and boots) to buy this mount. To preview it, wear or try the whole set first.</p>
    {:else if card.requires}<p class="req" data-testid="card-needs">Needs the {shadowItem(card.requires)?.name} to show.</p>{/if}
    {#if cardState === 'locked'}<p class="req lockline" data-testid="card-lock">Locked: {lockReason(card)}.{#if card.needs}{' '}You can still try it on.{/if}</p>{/if}

    {#if bought}
      <div class="bought" role="status" data-testid="bought">
        <p><strong>Bought!</strong> {card.name} is yours. {balance} Ink Drops left.</p>
        {#each bought.earned as id (id)}<p data-testid="set-reward"><strong>Set complete!</strong> {shopItem(id)?.name} added free.</p>{/each}
      </div>
    {/if}
    {#if confirming}
      <p class="prose" data-testid="buy-text" role="alert">Buy {card.name} for {card.price} Ink Drops? You have {balance}; after buying you will have {balance - (card.price ?? 0)}.</p>
      {#if cardError}<p class="error" role="alert">{cardError}</p>{/if}
      <div class="actions">
        <!-- svelte-ignore a11y_autofocus -->
        <InkButton variant="secondary" autofocus disabled={busy} onclick={() => (confirming = false)}>Not yet</InkButton>
        <InkButton disabled={busy} data-testid="card-confirm" onclick={confirmBuy}>{busy ? 'Buying…' : `Buy for ${card.price}`}</InkButton>
      </div>
    {:else}
      <p class="notice" id="try-notice" role="status" data-testid="try-notice">{notice}</p>
      <div class="actions">
        <InkButton variant="secondary" data-testid="card-close" onclick={() => dialog.close()}>Close</InkButton>
        <InkButton variant="secondary" class="try" aria-pressed={trial[card.slot] === card.id} aria-disabled={tryBlocked(card)} aria-describedby={tryBlocked(card) ? 'try-notice' : undefined} data-testid="card-try" onclick={() => onTry(card!)}>
          {trial[card.slot] === card.id ? 'Stop trying' : 'Try on'}
        </InkButton>
        {#if cardState === 'buyable' || cardState === 'short'}
          <InkButton
            disabled={cardState === 'short' || buyBlocked(card)}
            aria-describedby={buyBlocked(card) ? 'mount-note' : undefined}
            data-testid="card-buy"
            onclick={() => ((confirming = true), (notice = ''))}>Buy</InkButton>
        {:else if cardState === 'owned'}
          <InkButton data-testid="card-wear" onclick={() => wear(card!)}>{bought ? 'Wear it now' : 'Wear'}</InkButton>
        {:else if cardState === 'equipped'}
          <InkButton data-testid="card-takeoff" onclick={() => takeOff(card!.slot, card!.name)}>Take off</InkButton>
        {/if}
      </div>
    {/if}
  {/if}
</dialog>

<style>
  main {
    max-width: 1560px;
    margin: 0 auto;
    padding: 20px 16px 48px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  h1 {
    margin: 0;
  }
  .lead {
    margin: 0;
    max-width: 62ch;
    padding: 6px 10px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }
  .switch {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    width: 100%;
  }
  .choice {
    position: relative;
    flex: 1 1 150px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px 12px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    cursor: pointer;
    min-height: 44px;
  }
  .choice:hover {
    box-shadow: 2px 2px 0 var(--line);
  }
  .choice.selected {
    color: var(--on-fill);
    background: var(--reward);
    border-width: var(--border);
    padding: 6px 10px;
    box-shadow: var(--shadow-small);
  }
  .choice:has(input:focus-visible) {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
  .choice input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    margin: 0;
  }
  .cname {
    font-weight: 700;
    font-size: 18px;
  }
  .sub {
    font-size: 14px;
  }

  /* Two columns: the character on its pedestal (stays in view while you browse) and the store beside it. */
  .layout {
    display: grid;
    grid-template-columns: minmax(340px, 440px) minmax(0, 1fr);
    gap: 20px;
    align-items: start;
  }
  .aside {
    position: sticky;
    top: 12px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-height: calc(100vh - 24px);
    overflow-y: auto;
    padding: 2px 6px 8px 2px;
  }
  .shop {
    min-width: 0;
  }
  .center {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }
  .stage {
    position: relative;
    width: 100%;
    max-width: 380px;
    height: 380px;
    display: flex;
    justify-content: center;
    align-items: flex-end;
  }
  .figure {
    position: relative;
    z-index: 2;
    margin-bottom: 50px;
    animation: change 380ms ease-out;
  }
  /* A quick pop when the outfit changes, like stepping out from behind a curtain. */
  @keyframes change {
    0% {
      transform: scale(0.94);
      filter: brightness(2.2);
    }
    100% {
      transform: none;
      filter: none;
    }
  }
  .punch {
    transform-origin: 50% 90%;
    animation: punch 360ms ease-out;
  }
  @keyframes punch {
    0% {
      transform: none;
    }
    35% {
      transform: translateX(22px) rotate(8deg) scale(1.06);
    }
    100% {
      transform: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .figure,
    .punch {
      animation: none;
    }
  }
  .pedestal {
    position: absolute;
    left: 50%;
    bottom: 0;
    width: 300px;
    height: 96px;
    transform: translateX(-50%);
  }
  .pedestal .top {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: 56px;
    border-radius: 50%;
    background:
      radial-gradient(var(--halftone) 20%, transparent 22%) 0 0 / 8px 8px,
      var(--reward);
    border: var(--border) solid var(--ink);
    z-index: 1;
  }
  .pedestal .rim {
    position: absolute;
    left: 0;
    right: 0;
    top: 28px;
    height: 56px;
    border-radius: 0 0 50% 50% / 0 0 100% 100%;
    background: var(--panel);
    border: var(--border) solid var(--ink);
    box-shadow: var(--shadow-small);
    z-index: 0;
  }
  .poses {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
  }
  .pose {
    font: inherit;
    font-weight: 700;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 6px 14px;
    min-height: 44px;
    cursor: pointer;
  }
  .pose[aria-pressed='true'] {
    color: var(--on-fill);
    background: var(--info);
    border-width: var(--border);
    padding: 4px 12px;
  }
  .pose:hover {
    box-shadow: 2px 2px 0 var(--line);
  }
  .pose:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
  .trying {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin: 0;
    padding: 6px 10px;
    text-align: center;
    background: var(--panel);
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
  }
  .loading {
    margin: 0;
    padding: 6px 8px;
    background: var(--locked);
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
  }
  .balance {
    margin: 0;
    font-size: 18px;
  }
  .wearing {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
  }
  .wearing li {
    display: grid;
    grid-template-columns: 84px 1fr auto;
    align-items: center;
    gap: 8px;
    padding: 4px 0;
    border-bottom: 1px dashed var(--muted);
    min-height: 48px;
  }
  .tag {
    font-size: 13px;
    font-style: normal;
    font-weight: 700;
    padding: 0 6px;
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
  }
  .slot,
  .none {
    color: var(--muted);
    font-size: 14px;
  }
  .sr {
    margin: 0;
    font-size: 14px;
    min-height: 1em;
  }

  .group {
    margin-bottom: 14px;
  }
  /* Inkling has few items per slot: lay the slots out in columns so the store fills the width. */
  .slotgrid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 440px), 1fr));
    column-gap: 24px;
  }
  .grouphead {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .group h3 {
    margin: 8px 0 4px;
    font-size: 22px;
  }
  .tiles {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 10px;
  }
  .tile {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 8px 6px;
    font: inherit;
    color: var(--ink);
    text-align: center;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    cursor: pointer;
  }
  .tile:hover {
    box-shadow: var(--shadow-small);
  }
  .tile:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
  .tile.worn {
    border-width: var(--border);
    padding: 6px 4px;
    box-shadow: var(--shadow-small);
  }
  .tile.trying {
    border-style: dashed;
    border-width: var(--border);
    padding: 6px 4px;
  }
  .tile.locked {
    background: var(--locked);
    border-style: dashed;
  }
  .name {
    font-weight: 700;
    font-size: 15px;
    line-height: 1.15;
  }
  .state {
    font-size: 14px;
    color: var(--muted);
  }

  dialog {
    background: var(--panel);
    color: var(--ink);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    padding: 16px 20px;
    width: min(480px, calc(100vw - 32px));
  }
  dialog::backdrop {
    background: var(--backdrop);
  }
  .cardhead {
    display: flex;
    gap: 14px;
    align-items: center;
  }
  .cardhead h2 {
    margin: 0;
    font-size: 26px;
  }
  .meta,
  .stateline {
    margin: 2px 0 0;
    font-size: 14px;
    color: var(--muted);
  }
  .stateline {
    color: var(--ink);
    font-size: 16px;
  }
  .lore {
    margin: 12px 0 8px;
    font-size: 16px;
    line-height: 1.45;
  }
  dialog :global(.ink-button.try[aria-disabled='true']) {
    cursor: not-allowed;
    color: var(--ink);
    background: var(--panel);
    border-style: dashed;
  }
  .notice {
    margin: 8px 0 0;
    padding: 6px 8px;
    border: var(--border-thin) solid var(--ink);
    background: var(--locked);
  }
  /* Kept in the DOM while empty so the message is announced when it appears. */
  .notice:empty {
    margin: 0;
    padding: 0;
    border: 0;
  }
  .req {
    margin: 0 0 8px;
    font-size: 14px;
    color: var(--muted);
  }
  dialog p.prose {
    margin: 0 0 10px;
  }
  .error {
    margin: 0 0 10px;
    padding: 6px 8px;
    border: var(--border-thin) solid var(--ink);
    background: var(--error-fill);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 8px;
  }
  @media (max-width: 900px) {
    .layout {
      grid-template-columns: minmax(0, 1fr);
    }
    .aside {
      position: static;
      max-height: none;
      overflow: visible;
    }
    .stage {
      height: 340px;
    }
  }

  /* ---- Market additions ---- */
  .wallet {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px 16px;
  }
  .owned-count,
  .hint {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
  .cats,
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 10px 0 0;
  }
  .filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 16px;
    padding-bottom: 8px;
    border-bottom: var(--border-thin) dashed var(--ink);
  }
  .chip {
    font: inherit;
    font-weight: 700;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: 999px;
    padding: 4px 14px;
    min-height: 40px;
    cursor: pointer;
  }
  .chip.small {
    font-size: 14px;
    min-height: 36px;
    padding: 3px 10px;
  }
  .chip[aria-pressed='true'] {
    color: var(--on-fill);
    background: var(--reward);
    border-width: var(--border);
    padding: 2px 12px;
    box-shadow: var(--shadow-small);
  }
  .chip.small[aria-pressed='true'] {
    background: var(--info);
    padding: 1px 8px;
  }
  .chip:hover {
    box-shadow: 2px 2px 0 var(--line);
  }
  .chip:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
  .sort {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 700;
    font-size: 14px;
  }
  .sort select {
    font: inherit;
    font-weight: 400;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    min-height: 36px;
    padding: 2px 6px;
  }
  .setprog {
    font-size: 14px;
    font-weight: 700;
    margin-right: auto;
  }
  .grouphead h3 {
    margin-right: 4px;
  }
  .empty {
    margin: 14px 0 0;
    padding: 10px;
    background: var(--locked);
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
  }
  .tile {
    position: relative;
  }
  .pic {
    display: flex;
    justify-content: center;
    min-height: 105px;
    align-items: flex-end;
  }
  /* Tier badges: the word always, plus a fill; Legendary is ink with the reward colour (night-edition gold). */
  .badge {
    align-self: flex-start;
    font-size: 12px;
    font-weight: 700;
    line-height: 1;
    padding: 3px 6px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: 999px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .meta .badge {
    display: inline-block;
    margin-right: 4px;
    vertical-align: 1px;
  }
  .badge[data-tier='uncommon'] {
    background: var(--info);
    color: var(--on-fill);
  }
  .badge[data-tier='rare'] {
    background: var(--reward);
    color: var(--on-fill);
  }
  .badge[data-tier='epic'] {
    background: var(--boss);
    color: var(--on-fill);
    border-style: double;
    border-width: 3px;
  }
  /* Fixed night-edition gold on black in both modes (13:1), so it never flips with --ink in dark mode. */
  .badge[data-tier='legendary'] {
    background: #111111;
    color: #ffd84a;
    border-color: #111111;
  }
  .tile.tier-legendary:not(.locked) {
    background:
      radial-gradient(var(--halftone) 18%, transparent 20%) 0 0 / 8px 8px,
      var(--panel);
  }
  .why {
    color: var(--ink);
    font-size: 13px;
  }
  .lockline {
    color: var(--ink);
    padding: 6px 8px;
    background: var(--locked);
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
  }
  .bought {
    margin: 8px 0;
    padding: 8px 10px;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    animation: stamp 260ms ease-out;
  }
  .bought p {
    margin: 0;
  }
  @keyframes stamp {
    0% {
      transform: scale(1.12) rotate(-2deg);
    }
    100% {
      transform: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .bought {
      animation: none;
    }
  }
  .trying p {
    margin: 0;
  }
  .looks {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .looks li {
    display: grid;
    grid-template-columns: 48px minmax(0, 1fr);
    grid-template-areas: 'pic name' 'pic btns';
    align-items: center;
    gap: 4px 8px;
    padding: 4px 0;
    border-bottom: 1px dashed var(--muted);
  }
  .lookpic {
    grid-area: pic;
    display: flex;
    justify-content: center;
  }
  .lookname {
    grid-area: name;
  }
  .lookname input {
    width: 100%;
    font: inherit;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    min-height: 36px;
    padding: 2px 8px;
  }
  .lookname input::placeholder {
    color: var(--muted);
  }
  .lookbtns {
    grid-area: btns;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  .stage.scened {
    align-items: center;
  }
  .stage.scened .figure {
    margin-bottom: 0;
  }
</style>
