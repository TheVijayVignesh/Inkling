<script lang="ts">
  // Plays a boss's frame animations. Change `pose` (or bump `nonce` to replay it): attack/hurt play once and return
  // to idle; defeated/victory play once and hold. With reduced motion the frames don't cycle: the state's key pose
  // shows instead (for as long as the animation would have run), so the reaction is still visible but nothing moves.
  import { onDestroy, untrack } from 'svelte';
  import type { BossArt } from './index';
  import type { BossAnimState } from './anim';
  import { duration } from './anim';

  interface Props {
    art: BossArt;
    pose?: BossAnimState;
    nonce?: number;
    size?: number;
    /** Cycle the idle frames (off next to the editor: no continuous animation there). */
    loopIdle?: boolean;
  }
  let { art, pose = 'idle', nonce = 0, size = 120, loopIdle = false }: Props = $props();

  // svelte-ignore state_referenced_locally
  let frame = $state(art.spec.keyFrame.idle);
  let shown = $state<BossAnimState>('idle');
  let timers: ReturnType<typeof setTimeout>[] = [];
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reduced = $state(!!mq?.matches);
  const onMq = (e: MediaQueryListEvent) => (reduced = e.matches);
  mq?.addEventListener?.('change', onMq);

  const clear = () => {
    for (const t of timers) clearTimeout(t);
    timers = [];
  };

  function play(s: BossAnimState) {
    clear();
    shown = s;
    const spec = art.spec;
    const a = spec.animations[s];
    if (reduced) {
      frame = spec.keyFrame[s];
      if (a.after === 'idle') timers.push(setTimeout(() => play('idle'), duration(a)));
      return;
    }
    if (s === 'idle' && !loopIdle) {
      frame = a.frames[0].frame;
      return;
    }
    let t = 0;
    for (const f of a.frames) {
      timers.push(setTimeout(() => (frame = f.frame), t));
      t += f.ms;
    }
    if (a.after === 'idle') timers.push(setTimeout(() => play('idle'), t));
    else if (a.after === 'loop') timers.push(setTimeout(() => play(s), t));
  }

  $effect(() => {
    const s = pose;
    void nonce;
    void reduced;
    void loopIdle;
    untrack(() => play(s));
  });

  onDestroy(() => {
    clear();
    mq?.removeEventListener?.('change', onMq);
  });

  const Art = $derived(art.component);
</script>

<span class="boss-sprite" data-boss-state={shown} data-frame={frame} data-testid="boss-sprite">
  <Art {frame} {size} />
</span>

<style>
  .boss-sprite {
    display: inline-block;
    line-height: 0;
  }
  /* Dark mode: the ink-outlined character stands in a halftone spotlight so its black lines stay visible. */
  :global(:root[data-mode='dark']) .boss-sprite {
    background:
      radial-gradient(rgb(0 0 0 / 0.16) 20%, transparent 22%) 0 0 / 8px 8px,
      radial-gradient(ellipse 48% 46% at 50% 52%, var(--info) 98%, transparent 100%);
    border-radius: 50%;
  }
</style>
