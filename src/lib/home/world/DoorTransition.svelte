<script lang="ts">
  // Clip the real destination to the hole opened by the original SVG leaves in the original map.
  // The map remains in normal flow so scroll/zoom/hover alignment all match; the route is fixed
  // only during the shot. This component provides the input shield, not any replacement artwork.
  import { onMount } from 'svelte';
  import { doorway, type DoorVisit } from './doorway.svelte';
  import { DOOR_MS, DOORS, type Opening } from './doors';
  import { gapPolygon, leafPose, measuredOpening, type ShotFrame } from './shot';
  import { ramp } from './travel';

  let { visit }: { visit: DoorVisit } = $props();
  let shield: HTMLDivElement;
  let skip: HTMLButtonElement;
  let phase = $state<'travel' | 'latch' | 'open'>('travel');
  const finish = () => doorway.finish(visit);

  onMount(() => {
    const root = document.documentElement;
    const stage = document.querySelector<HTMLElement>('[data-map-frame]');
    const door = stage?.querySelector<SVGGElement>(`.scene-door[data-door="${visit.id}"]`);
    const wheel = door?.querySelector<SVGGElement>('.wheel');
    const latch = door?.querySelector<SVGGElement>('.latch');
    const rim = door?.querySelector<SVGPathElement>('.door-aperture');
    const trim = door?.querySelector<SVGPathElement>('.door-trim');
    const a = door?.querySelector<SVGGElement>('[data-leaf=a]');
    const b = door?.querySelector<SVGGElement>('[data-leaf=b]');
    const dh = 600 / DOORS[visit.id].aspect;
    const motion = DOORS[visit.id].motion;
    let target: HTMLElement | null = null;
    let timer = 0;
    let waiting = true;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const onReduced = () => { if (reduced.matches) finish(); };
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.key === 'Tab') return;
      event.preventDefault();
      event.stopPropagation();
      finish();
    };
    const onPointer = (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      finish();
    };
    root.classList.add('inkling-shot-active');
    skip.focus({ preventScroll: true });
    window.addEventListener('resize', finish);
    window.addEventListener('keydown', onKey, true);
    shield.addEventListener('pointerdown', onPointer);
    reduced.addEventListener('change', onReduced);
    // The route really mounts first and retains its normal content/layout. A slow or failed route
    // simply opens normally after a bounded wait; we never animate onto an unpainted doorway.
    const observe = new MutationObserver(tryReady);
    function tryReady() {
      if (!waiting || !stage || !door) return;
      target = document.querySelector<HTMLElement>('[data-door-destination]');
      if (!target?.querySelector('[data-track-ready="true"]')) return;
      waiting = false;
      observe.disconnect();
      clearTimeout(timer);
      visit.wake();
    }

    function paint(at: ShotFrame) {
      if (at.finished) {
        finish();
        return;
      }
      if (!stage || !door || !target) return;
      if (at.extent > 0) {
        const r = stage.getBoundingClientRect(), W = innerWidth, H = innerHeight;
        stage.style.clipPath = `inset(${-Math.max(0,r.top)*at.extent}px ${-Math.max(0,W-r.right)*at.extent}px ${-Math.max(0,H-r.bottom)*at.extent}px ${-Math.max(0,r.left)*at.extent}px)`;
        stage.style.setProperty('--entrance-edge', String(1-at.extent));
        stage.classList.add('map-entrance-expanded');
      }
      if (wheel) { wheel.style.transformOrigin = '0 0'; wheel.setAttribute('transform', `rotate(${220*at.release} 300 300)`); }
      if (latch) { latch.style.transformOrigin = '0 0'; latch.setAttribute('transform', `rotate(${-80*at.release} 90 ${dh/2})`); }
      const ink = 1.8 - .92*ramp(at.ms,[930,1510]);
      rim?.setAttribute('stroke-width', ink.toFixed(3));
      trim?.setAttribute('stroke-width', (ink*.52).toFixed(3));
      if (at.open <= .0001) {
        if (at.release > 0) phase = 'latch';
        return;
      }
      const measured: Opening | null = measuredOpening(door);
      if (!measured) return;
      const pose = leafPose(visit.id, at.open, dh);
      a?.setAttribute('transform', pose.a);
      if (b && pose.b) b.setAttribute('transform', pose.b);
      if (motion.startsWith('swing') || motion === 'vault') {
        const shade = `brightness(${1-.24*at.open})`;
        if (a) a.style.filter = shade;
        if (b) b.style.filter = shade;
      }
      target.style.clipPath = gapPolygon(visit.id, measured, pose.gap, dh);
      target.style.visibility = 'visible';
      phase = 'open';
    }
    visit.paint = paint;
    observe.observe(document.getElementById('app')!, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-track-ready'] });
    timer = window.setTimeout(finish, DOOR_MS.maxWait);
    tryReady();

    return () => {
      clearTimeout(timer);
      observe.disconnect();
      visit.paint = undefined;
      visit.wake();
      reduced.removeEventListener('change', onReduced);
      shield?.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', finish);
      root.classList.remove('inkling-shot-active');
      stage?.classList.remove('map-entrance-expanded');
      stage?.style.removeProperty('clip-path');
      stage?.style.removeProperty('--entrance-edge');
      if (target) {
        target.style.removeProperty('clip-path');
        target.style.removeProperty('visibility');
      }
    };
  });
</script>

<!-- Preserve the original invisible diagnostic layer; the skip button is independently accessible. -->
<div bind:this={shield} class="door-input" data-testid="door-layer" data-door={visit.id} data-phase={phase} aria-hidden="true"></div>
<button bind:this={skip} type="button" class="skip-entrance" onclick={finish}>Skip entrance →</button>

<style>
  .door-input{position:fixed;inset:0;z-index:1000;cursor:pointer}
  .skip-entrance{position:fixed;right:15px;bottom:15px;z-index:1001;background:var(--panel);color:var(--ink);border:2px solid var(--line);border-radius:4px;box-shadow:3px 3px 0 var(--line);font:700 14px var(--font-ui);padding:9px 13px;cursor:pointer}
  :global(html.inkling-shot-active){overflow:hidden}
  :global(.map-entrance-expanded){position:relative;z-index:5;border-color:rgb(17 17 17 / var(--entrance-edge,1))!important;box-shadow:6px 6px 0 rgb(17 17 17 / var(--entrance-edge,1))!important}
  :global(.map-entrance-expanded .hm.shooting){contain:none;overflow:visible}
</style>
