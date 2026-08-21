<script>
  let { value = $bindable("") } = $props();
</script>
<label>Find project <input bind:value placeholder="Name" /></label>
<style>label { display: flex; gap: 0.5rem; align-items: center; } input { padding: 0.4rem; }</style>
