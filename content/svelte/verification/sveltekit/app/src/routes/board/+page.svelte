<script>
  import { invalidate } from '$app/navigation';
  let { data } = $props();
  async function addCard() {
    fetch('/api/cards', { method: 'POST', body: JSON.stringify({ title: 'New' }) });
    await invalidate('app:board');
  }
</script>
<p id="count">{data.cards.length}</p>
<p id="loads">{data.loads}</p>
<button id="add" onclick={addCard}>Add card</button>
