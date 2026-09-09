<script lang="ts">
  // Striped kerchief: the base kerchief in the theme's info colour with white diagonal stripes. Neck slot-local.
  import Kerchief from '../base/Kerchief.svelte';
  import { INK, INFO, W } from '../colors';
  import { KERCHIEF } from '../shapes';
  const uid = $props.id();
  const clip = `neck-stripes-${uid}`;
</script>

<defs><clipPath id={clip}><path d={KERCHIEF} /></clipPath></defs>
<Kerchief fill={INFO} />
<g clip-path="url(#{clip})" stroke={W} stroke-width="2.6">
  <path d="M-24 -4 L-8 24 M-14 -4 L2 24 M-4 -4 L12 24 M6 -4 L22 24 M16 -4 L32 24" />
</g>
<path d={KERCHIEF} fill="none" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
