<script>
  let { current, onchange, query = $bindable("") } = $props();
  const days = ["all", "Mon", "Tue"];
</script>
<nav aria-label="Day filter">
  {#each days as option (option)}
    <button aria-pressed={current === option} onclick={() => onchange(option)}>{option}</button>
  {/each}
</nav>
<label>Find person <input aria-label="Search person" bind:value={query} /></label>
<style>nav { display: flex; gap: 0.5rem; } button[aria-pressed="true"] { font-weight: bold; } label { display: block; margin-block: .5rem; }</style>
