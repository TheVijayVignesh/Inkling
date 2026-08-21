<script>
  let { current, onchange, query = $bindable("") } = $props();
  const options = ["all", "high", "normal"];
</script>
<nav aria-label="Priority filter">
  {#each options as option (option)}
    <button aria-pressed={current === option} onclick={() => onchange(option)}>{option}</button>
  {/each}
</nav>
<label>Search tickets <input aria-label="Search tickets" bind:value={query} placeholder="Subject" /></label>
<p aria-live="polite">Selected priority: {current}</p>
<p>Choose a priority or search a subject to narrow the queue.</p>
<style>nav { display: flex; gap: 0.5rem; } button[aria-pressed="true"] { font-weight: 700; }</style>
