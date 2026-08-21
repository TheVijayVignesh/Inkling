<script>
  let { items = [], visibleCount = 0 } = $props();
  let highCount = $derived(items.filter((item) => item.priority === "high").length);
</script>
<footer aria-label="Queue summary">
  <span>{items.length} open</span>
  <span>{highCount} high priority</span>
  <span>{visibleCount} shown</span>
</footer>
<style>footer { display: flex; justify-content: space-between; border-top: 1px solid; padding: 0.75rem; }</style>
