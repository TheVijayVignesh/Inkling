<script>
  let { current, onchange } = $props();
  const options = ["all", "high", "normal"];
</script>
<nav aria-label="Priority filter">
  {#each options as option (option)}
    <button aria-pressed={current === option} onclick={() => onchange(option)}>{option}</button>
  {/each}
</nav>
<p>Choose a priority to narrow the queue.</p>
<style>nav { display: flex; gap: 0.5rem; } button[aria-pressed="true"] { font-weight: 700; }</style>
