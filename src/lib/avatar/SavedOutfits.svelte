<script lang="ts">
  import { InkButton, Mascot, PaperPanel } from '../ui';
  import { CHARACTER_NAMES, SAVED_OUTFIT_SLOTS } from './wardrobe';
  import { wardrobe } from './wardrobe.svelte';

  let { onWear, status = $bindable() }: { onWear: () => void; status: string } = $props();
  const active = $derived(wardrobe.active);
  const saved = $derived(Array.from({ length: SAVED_OUTFIT_SLOTS }, (_, i) => wardrobe.state.saved?.[active]?.[i] ?? null));
  let names = $state<string[]>(Array(SAVED_OUTFIT_SLOTS).fill(''));
  async function saveLook(i: number) {
    await wardrobe.saveOutfit(i, names[i] || saved[i]?.name || `Outfit ${i + 1}`);
    names[i] = '';
    status = `Saved as ${wardrobe.state.saved?.[active]?.[i]?.name}.`;
  }
  async function wearLook(i: number) {
    await wardrobe.wearOutfit(i);
    onWear();
    status = `Wearing ${saved[i]?.name}.`;
  }
  async function deleteLook(i: number) {
    const n = saved[i]?.name;
    await wardrobe.deleteOutfit(i);
    status = `${n} deleted.`;
  }
</script>

<PaperPanel title="Saved outfits" level={2}>
  <p class="hint">Save what {CHARACTER_NAMES[active]} wears now, and put it back on in one tap. Only items you own are saved.</p>
  <ol class="looks" data-testid="saved-outfits">
    {#each saved as look, i (i)}
      <li data-testid="outfit-{i}">
        <span class="lookpic"
          >{#if look}<Mascot character={active} pose="idle" outfit={look.outfit} size={44} />{/if}</span
        >
        <label class="lookname">
          <span class="sr-only">Name for outfit {i + 1}</span>
          <input
            type="text"
            maxlength="24"
            placeholder={look?.name ?? `Outfit ${i + 1} (empty)`}
            bind:value={names[i]}
            data-testid="outfit-name-{i}"
          />
        </label>
        <span class="lookbtns">
          <InkButton variant="secondary" size="sm" data-testid="outfit-save-{i}" onclick={() => saveLook(i)}
            >{look ? 'Replace' : 'Save'}</InkButton
          >
          {#if look}
            <InkButton size="sm" data-testid="outfit-wear-{i}" aria-label="Wear {look.name}" onclick={() => wearLook(i)}>Wear</InkButton>
            <InkButton
              variant="secondary"
              size="sm"
              data-testid="outfit-delete-{i}"
              aria-label="Delete {look.name}"
              onclick={() => deleteLook(i)}>Delete</InkButton
            >
          {/if}
        </span>
      </li>
    {/each}
  </ol>
</PaperPanel>

<style>
  .hint {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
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
</style>
