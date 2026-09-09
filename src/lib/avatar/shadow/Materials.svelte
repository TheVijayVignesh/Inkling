<script lang="ts">
  // Gradient and texture definitions for one Shadow figure. Ids are `<uid>-<material>`.
  import { C } from './materials';

  let { uid }: { uid: string } = $props();
  const id = (n: string) => `${uid}-${n}`;
</script>

<defs>
  <!-- The silhouette: a faint cool rim light on the leading edge so the body reads as a figure, not a hole. -->
  <linearGradient id={id('body')} x1="1" y1="0" x2="0" y2="0.3">
    <stop offset="0" stop-color={C.bodyEdge} />
    <stop offset="0.14" stop-color="#26232f" />
    <stop offset="0.4" stop-color={C.body} />
    <stop offset="1" stop-color="#09080c" />
  </linearGradient>
  <linearGradient id={id('steel')} x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#f4f7fb" />
    <stop offset="0.45" stop-color={C.steel} />
    <stop offset="0.55" stop-color="#8b96a5" />
    <stop offset="1" stop-color={C.steelDark} />
  </linearGradient>
  <linearGradient id={id('blade')} x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#7d8899" />
    <stop offset="0.48" stop-color="#f6f9fc" />
    <stop offset="0.52" stop-color="#aab4c2" />
    <stop offset="1" stop-color="#e6ebf1" />
  </linearGradient>
  <linearGradient id={id('azure')} x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color={C.azureLight} />
    <stop offset="0.4" stop-color={C.azure} />
    <stop offset="1" stop-color={C.azureDark} />
  </linearGradient>
  <linearGradient id={id('azureDeep')} x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#1f5ea8" />
    <stop offset="1" stop-color="#0a2448" />
  </linearGradient>
  <linearGradient id={id('gold')} x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color={C.goldLight} />
    <stop offset="0.35" stop-color={C.gold} />
    <stop offset="0.7" stop-color="#b8821f" />
    <stop offset="1" stop-color={C.goldDark} />
  </linearGradient>
  <linearGradient id={id('goldDeep')} x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f0c75e" />
    <stop offset="1" stop-color="#6e4709" />
  </linearGradient>
  <!-- Overlapping dragon scales: rows offset by half a scale, each with a bright upper rim. -->
  <pattern id={id('scalesAzure')} width="6" height="5" patternUnits="userSpaceOnUse" patternTransform="scale(0.62)">
    <rect width="6" height="5" fill="#1d5aa3" />
    <path d="M0 0 A3 3.4 0 0 0 6 0" fill="#2f7fd6" stroke="#0b2a52" stroke-width="0.6" />
    <path d="M-3 2.5 A3 3.4 0 0 0 3 2.5 M3 2.5 A3 3.4 0 0 0 9 2.5" fill="#3b8de0" stroke="#0b2a52" stroke-width="0.6" />
    <path d="M1 0.6 Q3 2.2 5 0.6 M-2 3.1 Q0 4.7 2 3.1 M4 3.1 Q6 4.7 8 3.1" fill="none" stroke="#a9dcff" stroke-width="0.45" opacity="0.8" />
  </pattern>
  <!-- Wing membrane: deep azure, lighter toward the trailing edge, faint veins come from the bones. -->
  <linearGradient id={id('membrane')} x1="0" y1="0" x2="0.4" y2="1">
    <stop offset="0" stop-color="#0d2c57" />
    <stop offset="0.7" stop-color="#1f5ea8" />
    <stop offset="1" stop-color="#4b9ae6" />
  </linearGradient>
  <linearGradient id={id('crimson')} x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#ff6b5e" />
    <stop offset="0.4" stop-color="#c41f1f" />
    <stop offset="1" stop-color="#4a0606" />
  </linearGradient>
  <linearGradient id={id('blackLacquer')} x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#4a4656" />
    <stop offset="0.3" stop-color="#1c1a22" />
    <stop offset="1" stop-color="#050407" />
  </linearGradient>
  <linearGradient id={id('leather')} x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#3a2416" />
    <stop offset="0.5" stop-color="#6b4527" />
    <stop offset="1" stop-color="#2e1b10" />
  </linearGradient>
  <linearGradient id={id('wood')} x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#4b2c14" />
    <stop offset="0.5" stop-color="#8a5a2b" />
    <stop offset="1" stop-color="#3d230f" />
  </linearGradient>
  <radialGradient id={id('eyeGlow')}>
    <stop offset="0" stop-color={C.eye} />
    <stop offset="0.5" stop-color={C.eye} stop-opacity="0.55" />
    <stop offset="1" stop-color={C.eye} stop-opacity="0" />
  </radialGradient>
  <radialGradient id={id('redGlow')}>
    <stop offset="0" stop-color="#ffd0a0" />
    <stop offset="0.35" stop-color="#ff3b1f" stop-opacity="0.8" />
    <stop offset="1" stop-color="#ff1a00" stop-opacity="0" />
  </radialGradient>
  <!-- Devil plate: dark iron with a few branching cracks glowing like cooling lava (a dim glow under a thin hot line). -->
  <pattern id={id('ember')} width="22" height="20" patternUnits="userSpaceOnUse" patternTransform="scale(0.75) rotate(8)">
    <rect width="22" height="20" fill="#120e12" />
    <path d="M0 6 L4 7.4 L7 5.6 L10.4 8.4 M7 5.6 L8.2 2 M10.4 8.4 L9.6 12.6 L12 15 M15 0 L16.4 3.4 L20 4.6 L22 6 M16.4 3.4 L15.2 6.4 M2 20 L3.6 16 L6.4 14.6" fill="none" stroke="#ff4a1c" stroke-width="1.7" opacity="0.22" stroke-linejoin="round" stroke-linecap="round" />
    <path d="M0 6 L4 7.4 L7 5.6 L10.4 8.4 M7 5.6 L8.2 2 M10.4 8.4 L9.6 12.6 L12 15 M15 0 L16.4 3.4 L20 4.6 L22 6 M16.4 3.4 L15.2 6.4 M2 20 L3.6 16 L6.4 14.6" fill="none" stroke="#ff8a2a" stroke-width="0.45" stroke-linejoin="round" stroke-linecap="round" />
  </pattern>
  <linearGradient id={id('horn')} x1="0" y1="1" x2="1" y2="0">
    <stop offset="0" stop-color="#241b1d" />
    <stop offset="0.55" stop-color="#5e1416" />
    <stop offset="0.85" stop-color="#c41f1f" />
    <stop offset="1" stop-color="#ff6b3d" />
  </linearGradient>
  <linearGradient id={id('violet')} x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#8a5cc7" />
    <stop offset="0.45" stop-color="#4e2a7d" />
    <stop offset="1" stop-color="#1f0f36" />
  </linearGradient>
  <!-- Tiger pelt for Wukong's kilt: amber with black brush stripes. -->
  <pattern id={id('tiger')} width="10" height="12" patternUnits="userSpaceOnUse" patternTransform="scale(0.8)">
    <rect width="10" height="12" fill="#e98b1e" />
    <path d="M0 2 C3 3 5 1 7 3 C5 3.6 3 4.4 0 3.6 Z M4 7 C6 8 8 6.6 10 8 C8 8.8 6 9.2 4 8.4 Z M0 10 C2 10.6 3 10 4 11 C2.4 11.6 1 11.6 0 11.2 Z" fill="#1a1008" />
    <path d="M0 6 L10 6" stroke="#ffc46a" stroke-width="0.5" opacity="0.5" />
  </pattern>
  <!-- Gold chain mail: staggered rings. -->
  <pattern id={id('goldMail')} width="3" height="2.6" patternUnits="userSpaceOnUse">
    <rect width="3" height="2.6" fill="#7a520e" />
    <circle cx="1.5" cy="1.3" r="1.05" fill="none" stroke="#f3cf6a" stroke-width="0.55" />
    <circle cx="0" cy="0" r="1.05" fill="none" stroke="#c9952a" stroke-width="0.5" />
    <circle cx="3" cy="0" r="1.05" fill="none" stroke="#c9952a" stroke-width="0.5" />
    <circle cx="0" cy="2.6" r="1.05" fill="none" stroke="#c9952a" stroke-width="0.5" />
    <circle cx="3" cy="2.6" r="1.05" fill="none" stroke="#c9952a" stroke-width="0.5" />
  </pattern>
  <linearGradient id={id('redSilk')} x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#ff6a4d" />
    <stop offset="0.4" stop-color="#d1281f" />
    <stop offset="1" stop-color="#6e0c0c" />
  </linearGradient>
</defs>
