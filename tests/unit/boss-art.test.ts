import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BOSS_STATES, duration, frameAt, framesOf, type Anim } from '../../src/lib/boss/art/anim';
import { GENERIC_BOSS, PHANTOM_FINE } from '../../src/lib/boss/art/specs';

describe('frame player', () => {
  const once: Anim = { after: 'idle', frames: [{ frame: 'a', ms: 100 }, { frame: 'b', ms: 200 }] };
  it('steps through timed frames and reports when a one-shot is done', () => {
    expect([0, 99, 100, 299].map((t) => frameAt(once, t).frame)).toEqual(['a', 'a', 'b', 'b']);
    expect(frameAt(once, 299).done).toBe(false);
    expect(frameAt(once, 300)).toEqual({ frame: 'b', done: true });
    expect(duration(once)).toBe(300);
  });
  it('loops and never finishes a looping animation', () => {
    const loop: Anim = { ...once, after: 'loop' };
    expect(frameAt(loop, 350)).toEqual({ frame: 'a', done: false });
    expect(frameAt(loop, 1150).frame).toBe('b'); // 1150 % 300 = 250
  });
  it('hold keeps the last frame', () => {
    expect(frameAt({ ...once, after: 'hold' }, 10_000)).toEqual({ frame: 'b', done: true });
  });
});

describe('boss art specs', () => {
  it('The Phantom Fine: every state is animated with distinct poses, and every frame exists in the artwork', () => {
    const src = readFileSync('src/lib/boss/art/PhantomFine.svelte', 'utf8');
    for (const f of framesOf(PHANTOM_FINE)) expect(src, f).toMatch(new RegExp(`'${f}'`));
    for (const s of BOSS_STATES) expect(PHANTOM_FINE.animations[s].frames.length, s).toBeGreaterThanOrEqual(2);
    expect(PHANTOM_FINE.animations.idle.after).toBe('loop');
    expect([PHANTOM_FINE.animations.attack.after, PHANTOM_FINE.animations.hurt.after]).toEqual(['idle', 'idle']);
    expect([PHANTOM_FINE.animations.defeated.after, PHANTOM_FINE.animations.victory.after]).toEqual(['hold', 'hold']);
    // Reactions are quick; the endings take longer.
    expect(duration(PHANTOM_FINE.animations.attack)).toBeLessThan(1000);
    expect(duration(PHANTOM_FINE.animations.hurt)).toBeLessThan(1000);
    // Distinct poses, not one image: attack, hurt, defeat and victory share no frame with idle.
    const idle = new Set(PHANTOM_FINE.animations.idle.frames.map((f) => f.frame));
    for (const s of ['attack', 'hurt', 'defeated', 'victory'] as const)
      expect(PHANTOM_FINE.animations[s].frames.some((f) => idle.has(f.frame)), s).toBe(false);
  });
  it('the generic stand-in covers every state', () => {
    for (const s of BOSS_STATES) expect(GENERIC_BOSS.animations[s].frames.length).toBeGreaterThan(0);
  });
});
