<script>
  import { enhance } from '$app/forms';
  let { data, form } = $props();
</script>
<p id="data">{data.marker}</p>
<form method="POST" use:enhance><input name="email" /><button id="go">Go</button></form>
{#if form?.error}<p id="error">{form.error}</p>{/if}
<p id="form">{JSON.stringify(form)}</p>
