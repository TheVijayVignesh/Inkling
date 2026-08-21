<script>
  import ThemeBadge from "./ThemeBadge.svelte";
  import ThemePanel from "./ThemePanel.svelte";
</script>
<section>
  <header><h2>Appearance</h2><ThemeBadge /></header>
  <ThemePanel />
</section>
<style>section { border: 1px solid #999; padding: 1rem; } header { display: flex; justify-content: space-between; }</style>
