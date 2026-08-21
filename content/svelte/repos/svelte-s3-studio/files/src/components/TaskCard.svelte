<script>
  let { task, onannounce } = $props();
  function openTask() { onannounce?.(task.title); }
</script>
<article>
  <span>{task.title}</span>
  <button onclick={openTask}>Details</button>
</article>
<style>article { background: white; border: 1px solid #ddd; padding: 0.5rem; margin-block: 0.5rem; } button { float: right; }</style>
