<svelte:options namespace="svg" />
<script lang="ts">
  import type {MapArt} from './layout';
  let {art}: {art:MapArt} = $props();
</script>
<g class="architecture" stroke="#111" stroke-linecap="round" stroke-linejoin="round" stroke-width="1" aria-hidden="true">
{#if art==='palms'}
  <path d="M-64-5l13-10 13 10m-20-1 7-6 8 6" fill="none" stroke="#89602c"/>
  <path d="M-61-2h20v4h-20z" fill="#eb875e"/><path d="M-57-2v4m5-4v4m5-4v4" stroke="#fff0c4" stroke-width="2"/>
  <rect x="-47" y="5" width="5" height="5" rx=".7" fill="#82b6b3"/><path d="M-44.5 5v5m-2.5-2.5h5m-20 4h5m13 1h3" fill="none"/>
  <path d="M-65 14v-4h4v4m1 2h19m-16 2h9" fill="none" stroke="#89602c"/>
  <g class="local-vignette show-shell"><path d="M-72 13q1-5 4-3l3 3z" fill="#e89b71"/><path d="M-70 11l1 2m1-3 1 3" fill="none"/></g>
{:else if art==='lighthouse'}
  <path d="M-10-34h20M-11-32h22M-11-37h22M-6-48v10M0-48v10M6-48v10" fill="none" stroke-width="1.3"/>
  <path d="M-9-51l9-8 9 8M-6-52l6-5 6 5" fill="none" stroke="#f3a498"/>
  <rect x="-2.3" y="-19" width="4.6" height="5" rx="1" fill="#6a9ba2"/><path d="M0-18v3m-6 16h2m9 5h3m-17 1h3" fill="none"/>
  <path d="M-3 14h6m-8 2h10M-7 18H7" fill="none" stroke="#736756"/>
  <path d="M-21 3l3 3-4 4m42-6-3 5 7 1" fill="none" stroke="#71675e"/>
{:else if art==='windmill'}
  <path d="M-11-21h22m-22 2h22m-23 25h6m13 1h4m-23 4h5m14 1h5" fill="none" stroke="#a79067"/>
  <rect x="-4" y="-14" width="8" height="6" rx="1" fill="#86b4ac"/><path d="M0-14v6m-4-3h8" fill="none"/>
  <path d="M24 14v-5q6-3 12 0v5z" fill="#b98442"/><path d="M25 10h10m-10 3h10" stroke="#f1dca2" fill="none"/>
  <g class="local-vignette mill-linen"><path d="M-23 2h6v7l-2-1-2 2-2-2z" fill="#fff2c7"/><path d="M-25 2h10" fill="none"/></g>
{:else if art==='mountain'}
  <path d="M-52 8l9-9 5 1 7-9m-6 16 10-5 4 2 5-5M14-8l8-12 5 9 4-1 8 11m9 1 6 8" fill="none" stroke="#75675a"/>
  <path d="M-13 13V3q0-11 9-13Q3-13 9-4V13M-12-1l3 1m-1-6 2 2m6-6v4m6-2-1 3m5 1-2 2" stroke="#5f4935" stroke-width="1.6" fill="none"/>
  <path d="M-19-1h-5v12m-1-8h-3v5h5V3z" fill="#ffd84a"/>
  <path d="M10 14l4 4m-19-4-3 4m-1-1h24m-27 3h28" fill="none" stroke="#736756"/>
{:else if art==='castle'}
  <path d="M-36-25h14m-14 12h16m-16 8h16m-16 9h16m40-29h14m-14 12h16m-16 8h16m-16 9h16m-66 4h12m16 0h12M-16-9h5m22 0h5M-17 1h5m24 0h5" fill="none" stroke="#b69b72"/>
  <path d="M-30-19h3v5h-3zM26-19h3v5h-3z" fill="#d9a853" stroke="none"/>
  <path d="M-10 13V0a10 10 0 0 1 20 0v13M-10 5h2M8 5h2M-8-4l2 1m12 0 2-1M0-10v3" fill="none" stroke="#9b7e5f"/>
  <path d="M-3-16h6v4l-3 2-3-2z" fill="#e63946"/><path d="M0-15v3m-1.5-1.5h3" stroke="#ffe38e"/>
{:else if art==='volcano'}
  <path d="M-48 12l15-13 7 2 9-10m-19 19 7-4 4 2m42-28 7 11-2 3 12 17m3-8 9 9" fill="none" stroke="#5f4935" stroke-width="1.5"/>
  <path d="M-6-29l5 7 4-9 4 3m-4 6q5 11 9 13" fill="none" stroke="#ffbc54" stroke-width="1.5"/>
  <path d="M-20 13v-8h4v8zM5 13v-8h4v8z" fill="#604130"/><path d="M-21 5l1-3h4l1 3m19 0 1-3h4l1 3" fill="#ffd84a"/>
  <g class="local-vignette forge-coal" fill="#ffb43b"><path d="M-22 0l1-2 1 2-1 1zM10 0l1-2 1 2-1 1z" stroke="none"/></g>
{:else if art==='jungle'}
  <g class="local-vignette jungle-light" fill="#ffec99" stroke="none"><circle cx="-33" cy="-8" r="1.2"/><circle cx="33" cy="-12" r="1"/></g>
{:else if art==='library'}
  <path d="M-17-31v9m11-7v10m12-10v10m11-12v9m-34 5v10m11-7v9m12-9v9m11-11v9" fill="none" stroke="#568094" stroke-width="1.3"/>
  <path d="M-20-41q20-8 40 0m-41 5q21 10 42 0M-20-20q20 10 40 0m-40 15q20 10 40 0" fill="none" stroke="#d5ebf3" stroke-width="1.2"/>
  <path d="M-54-12h18m-18 2h18m-17 8h4v4h-4zM39 1v10m5-10v10m5-10v10" fill="none" stroke="#8a756d"/>
  <path d="M-10 13v-6a10 10 0 0 1 20 0v6M-9 14h18" fill="none" stroke="#496b82" stroke-width="1.4"/>
{/if}
</g>
