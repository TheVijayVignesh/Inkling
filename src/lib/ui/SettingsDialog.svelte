<script lang="ts">
  import InkButton from './InkButton.svelte';
  import { PALETTES } from '../theme/palettes';
  import { theme } from '../theme/theme.svelte';

  let { open = $bindable(false) }: { open: boolean } = $props();
  let dialog: HTMLDialogElement;

  $effect(() => {
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });
</script>

<dialog bind:this={dialog} aria-labelledby="settings-title" onclose={() => (open = false)}>
  <h2 id="settings-title" class="display">Settings</h2>

  <fieldset>
    <legend>Color theme</legend>
    <div class="themes">
      {#each PALETTES as p (p.id)}
        <label class="theme" class:selected={theme.paletteId === p.id}>
          <input
            type="radio"
            name="palette"
            value={p.id}
            checked={theme.paletteId === p.id}
            onchange={() => theme.set(p.id)}
          />
          <span
            class="preview"
            aria-hidden="true"
            style:--p-bg={p.bg}
            style:--p-dot={p.halftone}
            style:--p-reward={p.reward}
            style:--p-info={p.info}
          >
            <span class="chip reward"></span>
            <span class="chip info"></span>
          </span>
          <span class="name">{p.name}</span>
        </label>
      {/each}
    </div>
    <p class="hint">Changes the page background and reward/accent colors. Saved on this device.</p>
  </fieldset>

  <p class="prose more">Provider quotas, sound and reduced motion arrive with later milestones.</p>
  <form method="dialog">
    <InkButton type="submit">Close</InkButton>
  </form>
</dialog>

<style>
  dialog {
    background: var(--panel);
    color: var(--ink);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    padding: 16px 20px;
    width: min(560px, calc(100vw - 32px));
  }
  dialog::backdrop {
    background: rgb(17 17 17 / 0.45);
  }
  h2 {
    margin: 0 0 8px;
    font-size: 28px;
  }
  fieldset {
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    margin: 0 0 12px;
    padding: 8px 12px 12px;
  }
  legend {
    padding: 0 6px;
    font-size: 16px;
  }
  .themes {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
    gap: 10px;
  }
  .theme {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 6px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    cursor: pointer;
    font-size: 14px;
  }
  .theme.selected {
    box-shadow: var(--shadow-small);
    border-width: var(--border);
    padding: 4px;
  }
  .theme:has(input:focus-visible) {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
  /* Visually hidden but still a real, keyboard-operable radio. */
  input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    margin: 0;
  }
  .preview {
    display: flex;
    align-items: flex-end;
    justify-content: flex-end;
    gap: 4px;
    height: 44px;
    padding: 5px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    background:
      radial-gradient(var(--p-dot) 20%, transparent 21%) 0 0 / 10px 10px,
      var(--p-bg);
  }
  .chip {
    width: 18px;
    height: 18px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }
  .chip.reward {
    background: var(--p-reward);
  }
  .chip.info {
    background: var(--p-info);
  }
  .name {
    line-height: 1.2;
  }
  .hint {
    margin: 8px 0 0;
    font-size: 14px;
    color: var(--muted);
  }
  .more {
    margin: 0 0 12px;
  }
</style>
