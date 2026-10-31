<script lang="ts">
  // Body patterns (catalogue slot "pattern"), clipped to the ink drop and drawn under the face. White or theme-token
  // marks at low opacity, so they read on every ink colour and never compete with the eyes. Static.
  import { INFO, REWARD, W } from './colors';

  let { id, clip, uid }: { id: string; clip: string; uid: string } = $props();
  const STARS: [number, number, number][] = [
    [56, 52, 3],
    [104, 60, 2.5],
    [48, 120, 3],
    [112, 122, 3.5],
    [70, 132, 2],
    [96, 40, 2],
    [116, 96, 2],
    [44, 92, 2],
  ];
  const star = (x: number, y: number, r: number) => `M${x} ${y - r * 2} L${x + r * 0.6} ${y - r * 0.6} L${x + r * 2} ${y} L${x + r * 0.6} ${y + r * 0.6} L${x} ${y + r * 2} L${x - r * 0.6} ${y + r * 0.6} L${x - r * 2} ${y} L${x - r * 0.6} ${y - r * 0.6} Z`;
</script>

<defs>
  <clipPath id="{uid}-clip"><path d={clip} /></clipPath>
  {#if id === 'pattern-halftone'}
    <pattern id="{uid}-dots" width="7" height="7" patternUnits="userSpaceOnUse">
      <circle cx="3.5" cy="3.5" r="1.7" fill={W} />
    </pattern>
  {/if}
</defs>
<g clip-path="url(#{uid}-clip)" data-pattern={id}>
  {#if id === 'pattern-freckles'}
    <g fill={W} opacity="0.55">
      {#each [[48, 98], [53, 103], [46, 106], [112, 98], [107, 103], [114, 106]] as [x, y]}<circle cx={x} cy={y} r="1.6" />{/each}
    </g>
  {:else if id === 'pattern-spots'}
    <g fill={W} opacity="0.2">
      <circle cx="54" cy="62" r="8" /><circle cx="110" cy="112" r="11" /><circle cx="46" cy="126" r="9" /><circle cx="98" cy="44" r="5" /><circle cx="80" cy="138" r="6" />
    </g>
  {:else if id === 'pattern-stripes'}
    <g stroke={W} stroke-width="6" opacity="0.18">
      {#each [36, 52, 68, 120, 136] as y}<path d="M30 {y} H130" />{/each}
    </g>
  {:else if id === 'pattern-halftone'}
    <path d="M30 96 Q80 70 130 100 V150 H30 Z" fill="url(#{uid}-dots)" opacity="0.32" />
  {:else if id === 'pattern-stars'}
    <g fill={REWARD} opacity="0.85">{#each STARS as [x, y, r]}<path d={star(x, y, r)} />{/each}</g>
  {:else if id === 'pattern-lightning'}
    <path d="M118 52 L100 88 L112 90 L92 132 L124 82 L111 80 L126 52 Z" fill={REWARD} opacity="0.9" />
    <path d="M44 64 L38 80 L44 80 L39 94" fill="none" stroke={REWARD} stroke-width="3" stroke-linejoin="round" opacity="0.7" />
  {:else if id === 'pattern-galaxy'}
    <ellipse cx="62" cy="116" rx="40" ry="16" fill={INFO} opacity="0.6" transform="rotate(-24 62 116)" />
    <ellipse cx="66" cy="114" rx="22" ry="7" fill={W} opacity="0.35" transform="rotate(-24 66 114)" />
    <ellipse cx="104" cy="62" rx="24" ry="10" fill={REWARD} opacity="0.55" transform="rotate(32 104 62)" />
    <ellipse cx="118" cy="128" rx="12" ry="6" fill="#d36bd8" opacity="0.6" />
    <g fill={W}>{#each STARS as [x, y, r]}<circle cx={x} cy={y} r={r * 0.55} />{/each}</g>
    <path d={star(100, 128, 3)} fill={W} /><path d={star(52, 70, 2.4)} fill={W} /><path d={star(86, 142, 2)} fill={REWARD} />
  {/if}
</g>
