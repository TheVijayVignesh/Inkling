<script>
  let { current, onchange } = $props();
  const days = ["all", "Mon", "Tue"];
</script>
<nav>
  {#each days as option (option)}
    <button class:selected={current === option} onclick={() => onchange(option)}>{option}</button>
  {/each}
</nav>
<style>nav { display: flex; gap: 0.5rem; } .selected { font-weight: bold; }</style>
