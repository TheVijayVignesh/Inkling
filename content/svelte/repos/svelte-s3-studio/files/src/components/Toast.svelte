<script>let { message = "" } = $props();</script>
{#if message}<p role="status">{message}</p>{/if}
<style>[role="status"] { position: fixed; inset-inline-end: 1rem; inset-block-end: 1rem; }</style>
