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
  it('The Phantom Fine: a few distinct poses, short reactions, every frame exists in the artwork', () => {
    const src = readFileSync('src/lib/boss/art/PhantomFine.svelte', 'utf8');
    for (const f of framesOf(PHANTOM_FINE)) expect(src, f).toMatch(new RegExp(`'${f}'`));
    // Minimal movement: idle is one still pose; reactions return to idle quickly; endings hold a pose.
    expect(PHANTOM_FINE.animations.idle.frames.map((f) => f.frame)).toEqual(['idle']);
    expect([PHANTOM_FINE.animations.attack.after, PHANTOM_FINE.animations.hurt.after]).toEqual(['idle', 'idle']);
    expect([PHANTOM_FINE.animations.defeated.after, PHANTOM_FINE.animations.victory.after]).toEqual(['hold', 'hold']);
    expect(duration(PHANTOM_FINE.animations.attack)).toBeLessThanOrEqual(800);
    expect(duration(PHANTOM_FINE.animations.hurt)).toBeLessThanOrEqual(800);
    for (const s of BOSS_STATES) expect(PHANTOM_FINE.animations[s].frames.length, s).toBeLessThanOrEqual(2);
    // Each state ends on its own pose.
    const last = BOSS_STATES.map((s) => PHANTOM_FINE.animations[s].frames.at(-1)!.frame);
    expect(new Set(last).size).toBe(BOSS_STATES.length);
  });
  it('the generic stand-in covers every state', () => {
    for (const s of BOSS_STATES) expect(GENERIC_BOSS.animations[s].frames.length).toBeGreaterThan(0);
  });
});
