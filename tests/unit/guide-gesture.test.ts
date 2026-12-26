import { describe, expect, it } from 'vitest';
import { GESTURES, RUN_MS, STEP_MS, STILL_T, STRIDE, TALK_MS, blend, frameOf, motionOf, walkTime, type Frame } from '../../src/lib/avatar/art/gesture';
import { RIGS, anchorTransform } from '../../src/lib/avatar/art/rig';

const numbers = (f: Frame) => [f.y, f.tilt, f.toe, f.look, f.mouth, f.blink, ...f.handL, ...f.handR, ...f.footL, ...f.footR];

describe('the guide: gestures as frames of the mascot rig', () => {
  it('every gesture gives a finite frame at any time, and curves the character can draw', () => {
    for (const g of GESTURES) {
      for (const aim of ['up', 'level', 'down'] as const) {
        for (let t = 0; t < 6000; t += 37) {
          const f = frameOf(g, aim, t);
          for (const v of numbers(f)) expect(Number.isFinite(v), `${g} ${aim} ${t}`).toBe(true);
          const m = motionOf(f, g === 'point');
          expect(m.arms, `${g} ${t}`).toMatch(/^M[\d. -]+C[\d. -]+ M[\d. -]+C[\d. -]+$/);
          expect(m.legs, `${g} ${t}`).toMatch(/^M[\d. -]+C[\d. -]+ M[\d. -]+C[\d. -]+$/);
        }
      }
    }
  });

  it('keeps Inky in its box: hands and feet stay near the 160 x 180 drawing', () => {
    for (const g of GESTURES) {
      for (let t = 0; t < 4000; t += 41) {
        const f = frameOf(g, 'level', t);
        for (const [x, y] of [f.handL, f.handR, f.footL, f.footR]) {
          expect(x, g).toBeGreaterThan(8);
          expect(x, g).toBeLessThan(162);
          expect(y, g).toBeGreaterThan(20);
          expect(y, g).toBeLessThanOrEqual(165.001);
        }
      }
    }
  });

  it('walks: the feet take turns in the air, and a foot in the air is the one going forward', () => {
    let leftUp = 0;
    let rightUp = 0;
    for (let t = 0; t < STEP_MS; t += 4) {
      const a = frameOf('walk', 'level', t);
      const b = frameOf('walk', 'level', t + 4);
      // In the air: clear of the ground by more than a heel coming up for the push-off.
      const l = a.footL[1] < 160;
      const r = a.footR[1] < 160;
      expect(l && r, `both feet in the air at ${t}`).toBe(false);
      if (l) leftUp++;
      if (r) rightUp++;
      if (l && b.footL[1] < 160) expect(b.footL[0]).toBeGreaterThan(a.footL[0]);
      if (r && b.footR[1] < 160) expect(b.footR[0]).toBeGreaterThan(a.footR[0]);
    }
    expect(leftUp).toBeGreaterThan(20);
    expect(Math.abs(leftUp - rightUp)).toBeLessThan(4);
    // The cycle joins up (the blink keeps its own time), both shoes point the way it walks, and it looks where it goes.
    const round = (f: Frame) => numbers({ ...f, blink: 0 }).map((v) => +v.toFixed(6) + 0);
    expect(round(frameOf('walk', 'level', STEP_MS))).toEqual(round(frameOf('walk', 'level', 0)));
    expect(frameOf('walk', 'level', 100)).toMatchObject({ toe: 1, look: 1 });
  });

  it('walks without sliding: a planted foot goes back at exactly the speed walkTime moves Inky forward', () => {
    const speed = STRIDE / STEP_MS; // rig units per ms
    for (let t = 0; t < STEP_MS * 2; t += 3) {
      const a = frameOf('walk', 'level', t);
      const b = frameOf('walk', 'level', t + 3);
      for (const foot of ['footL', 'footR'] as const) {
        // Flat on the ground at both moments: its place on the ground (its x plus how far the body has gone) holds.
        if (a[foot][1] === 165 && b[foot][1] === 165 && b[foot][0] < a[foot][0]) expect((a[foot][0] - b[foot][0]) / 3, `${foot} at ${t}`).toBeCloseTo(speed, 6);
      }
    }
    // A stride is long enough to read as walking (the feet cross under the body by more than a shoe's length).
    const xs = Array.from({ length: 100 }, (_, i) => frameOf('walk', 'level', (STEP_MS * i) / 100).footR[0]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(40);
    // 132 px tall, one cycle: STRIDE units of a 180-unit drawing.
    expect(walkTime((STRIDE * 132) / 180, 132)).toBeCloseTo(STEP_MS, 9);
    expect(walkTime(-300, 132)).toBeCloseTo(walkTime(300, 132), 9);
    expect(walkTime(0, 132)).toBe(0);
  });

  it('talks in phrases: distinct held poses with rests between, the mouth running only while a phrase is held', () => {
    const at = (t: number) => frameOf('talk', 'level', t);
    const round = (f: Frame) => numbers(f).map((v) => +v.toFixed(6) + 0);
    // The loop joins up (the blink and the mouth run on their own beats, so compare the limbs).
    const limbs = (f: Frame) => [...f.handL, ...f.handR].map((v) => +v.toFixed(3));
    expect(TALK_MS).toBeGreaterThan(5000);
    // Over the loop the right hand visits clearly different places (not a drift round one spot).
    const seen = Array.from({ length: 200 }, (_, i) => at((TALK_MS * i) / 200).handR);
    const xs = seen.map((h) => h[0]);
    const ys = seen.map((h) => h[1]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(40);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(50);
    // It holds: for a good part of the loop the hands barely move from one sample to the next.
    let heldSamples = 0;
    for (let i = 1; i < seen.length; i++) if (Math.hypot(seen[i][0] - seen[i - 1][0], seen[i][1] - seen[i - 1][1]) < 1.2) heldSamples++;
    expect(heldSamples / seen.length).toBeGreaterThan(0.45);
    // The mouth: shut at rest, opening wide and closing again while speaking.
    const mouths = Array.from({ length: 800 }, (_, i) => at((TALK_MS * i) / 800).mouth);
    expect(Math.min(...mouths)).toBeLessThan(0.2);
    expect(Math.max(...mouths)).toBeGreaterThan(0.8);
    expect(mouths.filter((m) => m < 0.2).length).toBeGreaterThan(60);
    // Both hands take a turn above the waist.
    expect(Math.min(...Array.from({ length: 200 }, (_, i) => at((TALK_MS * i) / 200).handL[1]))).toBeLessThan(105);
    expect(round(at(1234)).length).toBe(round(at(0)).length);
    expect(limbs(at(TALK_MS + 500)).map((v, i) => Math.abs(v - limbs(at(500))[i])).every((d) => d < 3)).toBe(true);
  });

  it('blinks now and then, briefly, and passes the face on to the character', () => {
    const shut = Array.from({ length: 4000 }, (_, i) => frameOf('idle', 'level', i * 5).blink).filter((b) => b > 0.5).length;
    expect(shut).toBeGreaterThan(50);
    expect(shut).toBeLessThan(400);
    expect(motionOf(frameOf('walk', 'level', 300)).face).toEqual({ look: 1, mouth: 1, blink: false });
    expect(motionOf(frameOf('idle', 'level', 1850)).face.blink).toBe(true);
    expect(motionOf(frameOf('idle', 'level', 0)).face.blink).toBe(false);
  });

  it('points with the right arm, higher for up and lower for down, out past the body', () => {
    const y = (aim: 'up' | 'level' | 'down') => frameOf('point', aim, STILL_T.point).handR[1];
    expect(y('up')).toBeLessThan(y('level') - 20);
    expect(y('down')).toBeGreaterThan(y('level') + 20);
    for (const aim of ['up', 'level', 'down'] as const) expect(frameOf('point', aim, 0).handR[0]).toBeGreaterThan(140);
    expect(motionOf(frameOf('point', 'level', 0), true).point).toBe(true);
  });

  it('cheers with both arms up and both feet off the ground', () => {
    for (let t = 0; t < 1400; t += 50) {
      const f = frameOf('cheer', 'level', t);
      expect(f.handL[1]).toBeLessThan(60);
      expect(f.handR[1]).toBeLessThan(60);
      expect(f.footL[1]).toBeLessThan(150);
    }
  });

  it('runs with the legs wheeling under a body thrown forward, both feet leaving the ground', () => {
    const lean = frameOf('run', 'level', 0).tilt;
    expect(lean).toBeGreaterThan(frameOf('walk', 'level', 0).tilt + 6);
    let ahead = 0;
    let behind = 0;
    let air = 0;
    for (let t = 0; t < RUN_MS; t += 5) {
      const f = frameOf('run', 'level', t);
      ahead = Math.max(ahead, f.footR[0] - f.footL[0]);
      behind = Math.min(behind, f.footR[0] - f.footL[0]);
      air = Math.max(air, 165 - Math.max(f.footL[1], f.footR[1]));
      expect(f.look).toBe(1);
    }
    // A stride far wider than the walk's, each foot leading in turn, and a moment with neither on the ground.
    expect(ahead).toBeGreaterThan(40);
    expect(behind).toBeLessThan(-30);
    expect(air).toBeGreaterThan(3);
  });

  it('jumps with the arms up and the knees tucked, and falls with hands and feet left above it and a round mouth', () => {
    for (let t = 0; t < 2000; t += 37) {
      const j = frameOf('jump', 'level', t);
      expect(Math.max(j.handL[1], j.handR[1])).toBeLessThan(50);
      expect(Math.max(j.footL[1], j.footR[1]) - j.y).toBeLessThan(150);
      expect(motionOf(j).face.oh).toBeUndefined();
      const f = frameOf('fall', 'level', t);
      expect(Math.max(f.handL[1], f.handR[1])).toBeLessThan(40);
      expect(Math.max(f.footL[1], f.footR[1]) - f.y).toBeLessThan(146);
      expect(motionOf(f).face.oh).toBe(true);
    }
    // The fall's face fades with the blend back to a walk.
    expect(motionOf(blend(frameOf('fall', 'level', 0), frameOf('walk', 'level', 0), 0.8)).face.oh).toBeUndefined();
  });

  it('blends from one frame to another, ending exactly on each', () => {
    const a = frameOf('idle', 'level', 0);
    const b = frameOf('cheer', 'level', 300);
    expect(blend(a, b, 0)).toEqual(a);
    expect(blend(a, b, 1)).toEqual(b);
    const mid = blend(a, b, 0.5);
    expect(mid.y).toBeCloseTo((a.y + b.y) / 2, 9);
    expect(mid.handR[0]).toBeCloseTo((a.handR[0] + b.handR[0]) / 2, 9);
    // Rotations go the short way round: 188 to 350 through 269, never back through 0.
    expect(mid.handL[2]).toBeCloseTo(269, 6);
  });

  it('draws feet on the ground whatever the body does: its lift is taken out of the foot anchors', () => {
    const f = frameOf('idle', 'level', 800);
    expect(f.y).not.toBe(0);
    const m = motionOf(f);
    expect(m.rig.footR.y + f.y).toBeCloseTo(165, 0);
    expect(m.rig.body).toMatch(/^translate\(0 -?[\d.]+\) rotate\(-?[\d.]+ 80 166\)$/);
    expect(m.rig.held).toBeNull();
  });

  it('leaves the wardrobe poses as they were: an anchor without a side scale draws as before', () => {
    expect(anchorTransform(RIGS.idle.handL)).toBe('translate(41 123) rotate(100) scale(-1 1)');
    expect(anchorTransform(RIGS.cheering.held!)).toBe('translate(28 42) rotate(-32) scale(0.85 0.85)');
    expect(anchorTransform({ x: 1, y: 2, sx: -0.5 })).toBe('translate(1 2) rotate(0) scale(-0.5 1)');
  });
});
