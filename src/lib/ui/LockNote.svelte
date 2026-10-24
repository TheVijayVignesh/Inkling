<script lang="ts">
  // Lock icon + unlock requirement. The word "Locked" is in the text, not only the icon.
  import LockIcon from './LockIcon.svelte';
  let { requirement }: { requirement: string } = $props();
</script>

<p class="lock-note">
  <LockIcon size={18} />
  <span><span class="label">Locked:</span> {requirement}</span>
</p>

<style>
  .lock-note {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    margin: 0;
    font-size: 14px;
    color: var(--ink);
  }
  .lock-note :global(.lock) {
    margin-top: 1px;
  }
  .label {
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
</style>
