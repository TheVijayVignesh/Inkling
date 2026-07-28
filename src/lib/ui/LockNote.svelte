<script lang="ts">
  // Lock icon + unlock requirement. The word "Locked" is in the text, not only the icon.
  let { requirement }: { requirement: string } = $props();
</script>

<p class="lock-note">
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M4 7V5a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" stroke-width="2" />
    <rect x="2" y="7" width="12" height="8" rx="1.5" fill="currentColor" />
  </svg>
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
  svg {
    flex: none;
    margin-top: 2px;
  }
  .label {
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
</style>
