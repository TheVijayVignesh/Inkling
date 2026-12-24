// Mascot v3 wardrobe and Shadow: catalogue data, art coverage, pose resolution, IK and attack playback.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { CATALOG } from '../../src/lib/avatar/catalog';
import { SHADOW_CATALOG, SHADOW_SETS } from '../../src/lib/avatar/shadow/catalog';
import { ATTACKS, BASE, REST, RIDE, VICTORY, attackFrames, attackPoseAt, fullSet, mountSet, onCloud, resolvePose, restY } from '../../src/lib/avatar/shadow/poses';
import { reach, skeleton, LEN } from '../../src/lib/avatar/shadow/rig';
import { SHADOW_FRAMES, SHADOW_SCENES } from '../../src/lib/avatar/art/portrait';
import { BODY_TILT, HOLDS, RIGS, heldAnchor, heldMotion, type Hold } from '../../src/lib/avatar/art/rig';

const POSES = ['idle', 'cheering', 'thinking', 'sleeping', 'fighting'] as const;
const full = (s: string, weapon?: string) => ({ head: `${s}-helm`, armour: `${s}-armour`, gauntlets: `${s}-gauntlets`, boots: `${s}-boots`, weapon });

describe('ink-drop wardrobe catalogue', () => {
  it('keeps the 18 v1 items (ids never change) and draws every slot item', () => {
    const v1 = ['hat-newsboy', 'hat-propeller', 'hat-crown', 'eyes-spectacles', 'eyes-monocle', 'eyes-stars', 'neck-polka', 'neck-stripes', 'neck-scarf'];
    const v1b = ['gloves-striped', 'gloves-stars', 'gloves-boxing', 'shoes-spats', 'shoes-hightops', 'shoes-skates', 'held-pencil', 'held-magnifier', 'held-quill'];
    for (const id of [...v1, ...v1b]) expect(CATALOG.some((i) => i.id === id)).toBe(true);
    const ids = CATALOG.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const i of CATALOG.filter((i) => ['hat', 'eyes', 'neck', 'gloves', 'shoes', 'held'].includes(i.slot))) expect(existsSync(`src/lib/avatar/art/items/${i.id}.svelte`)).toBe(true);
  });
});

describe('held items', () => {
  const HELD = CATALOG.filter((i) => i.slot === 'held');
  /** The world angle of the item's "up" (local −y), in degrees from straight up (SVG rotate is clockwise). */
  const worldUp = (pose: (typeof POSES)[number], hold: Hold) => {
    const a = heldAnchor(pose, hold)!;
    return (a.rot ?? 0) + BODY_TILT[pose];
  };

  it('stands every item up in every pose with a free hand, the rest pose included (never upside down)', () => {
    for (const pose of POSES) {
      if (!RIGS[pose].held) continue;
      for (const item of HELD) {
        const hold = item.hold ?? 'grip';
        expect(heldAnchor(pose, hold), `${item.id} ${pose}`).not.toBeNull();
        // Grip items point up out of the fist (within 45°); hanging and floating ones keep to gravity.
        expect(Math.abs(worldUp(pose, hold)), `${item.id} ${pose}`).toBeLessThanOrEqual(hold === 'grip' ? 45 : 10);
      }
    }
    expect(Math.abs(worldUp('sleeping', 'hang'))).toBe(0);
  });

  it('hides held items only where the pose has no free hand', () => {
    for (const item of HELD) expect(item.hideIn ?? [], item.id).toEqual([]);
    for (const hold of HOLDS) expect(heldAnchor('fighting', hold)).toBeNull();
  });

  it('places hanging and floating items at the same grip point as the hand', () => {
    for (const pose of POSES) {
      const grip = heldAnchor(pose, 'grip');
      if (!grip) continue;
      for (const hold of ['hang', 'float'] as const) expect(heldAnchor(pose, hold)).toMatchObject({ x: grip.x, y: grip.y });
    }
  });

  it('keeps the hanging lantern above the ground in the rest pose', () => {
    // Lantern art hangs 31 units below its ring (33 with the stroke); the rest pose's ground shadow is at y 171.
    const a = heldAnchor('sleeping', 'hang')!;
    expect(a.y + 33 * (a.s ?? 1)).toBeLessThanOrEqual(171);
  });

  it('moves gently: small loops, slower and smaller at rest, a settle bigger than the loop', () => {
    for (const hold of HOLDS) {
      const awake = heldMotion('idle', hold);
      const asleep = heldMotion('sleeping', hold);
      expect(awake.amp).toBeGreaterThan(0);
      expect(awake.amp).toBeLessThanOrEqual(8);
      expect(awake.ms).toBeGreaterThanOrEqual(2000);
      expect(asleep.ms).toBeGreaterThan(awake.ms);
      expect(asleep.amp).toBeLessThan(awake.amp);
      expect(awake.settle).toBeGreaterThan(awake.amp);
    }
    // Every animation in the character switches off under reduced motion.
    const css = readFileSync('src/lib/avatar/art/Character.svelte', 'utf8');
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.settle,\s*\.life\s*\{\s*animation: none/);
  });
});

describe('Shadow catalogue', () => {
  const registry = readFileSync('src/lib/avatar/shadow/items/index.ts', 'utf8');
  it('has 4 sets of 4 pieces, 6 weapons, 4 mounts and 8 recolours, 4 Shadow-only portrait items; ids unique; 7,195 Ink Drops in all', () => {
    const ids = SHADOW_CATALOG.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SHADOW_SETS) expect(SHADOW_CATALOG.filter((i) => i.set === s && i.slot !== 'mount')).toHaveLength(4);
    for (const s of SHADOW_SETS) expect(SHADOW_CATALOG.filter((i) => i.set === s && i.slot === 'mount')).toHaveLength(3);
    expect(SHADOW_CATALOG.filter((i) => i.slot === 'weapon')).toHaveLength(6);
    expect(SHADOW_CATALOG.filter((i) => i.slot === 'scene' || i.slot === 'frame').map((i) => i.id).sort()).toEqual([...SHADOW_SCENES, ...SHADOW_FRAMES].sort());
    expect(SHADOW_CATALOG.reduce((a, i) => a + i.price, 0)).toBe(7195);
  });
  it('registers art for every piece and weapon', () => {
    for (const i of SHADOW_CATALOG.filter((i) => i.slot !== 'mount' && i.slot !== 'scene' && i.slot !== 'frame')) expect(registry.includes(`'${i.id}'`) || registry.includes(`  ${i.id}:`)).toBe(true);
  });
});

describe('Shadow poses', () => {
  it('rest and victory follow the armour; bare Shadow sits; other poses follow the weapon', () => {
    expect(resolvePose('sleeping', {})).toBe(BASE.sleeping);
    expect(resolvePose('sleeping', { armour: 'devil-armour', head: 'dragon-helm' }).prop).toBe('throne');
    expect(resolvePose('cheering', { armour: 'wukong-armour' })).toBe(VICTORY.wukong);
    expect(resolvePose('sleeping', { head: 'devil-helm' })).toBe(BASE.sleeping);
    expect(resolvePose('fighting', { weapon: 'hammer' }).twoHand).toBeGreaterThan(0);
    for (const s of SHADOW_SETS) expect(resolvePose('sleeping', { armour: `${s}-armour` })).toBe(REST[s]);
  });
  it('gives an aura only for a full set, and the cloud only with the Wukong armour', () => {
    expect(fullSet(full('ninja'))).toBe('ninja');
    expect(fullSet({ ...full('ninja'), boots: 'dragon-boots' })).toBeUndefined();
    expect(onCloud({ mount: 'wukong-cloud' })).toBe(false);
    expect(onCloud({ mount: 'wukong-cloud', armour: 'wukong-armour' })).toBe(true);
  });
  it('puts the far wrist on the haft for two-handed holds (IK)', () => {
    const t: [number, number] = [90, 90];
    const [u, f] = reach([75, 70], t);
    const r = (d: number) => (d * Math.PI) / 180;
    const e = [75 - LEN.upperArm * Math.sin(r(u)), 70 + LEN.upperArm * Math.cos(r(u))];
    const w = [e[0] - LEN.forearm * Math.sin(r(f)), e[1] + LEN.forearm * Math.cos(r(f))];
    expect(Math.hypot(w[0] - t[0], w[1] - t[1])).toBeLessThan(0.5);
  });
  it('plays every attack from and back to the fighting stance with finite joints', () => {
    for (const w of Object.keys(ATTACKS)) {
      const o = w === 'fists' ? {} : { weapon: w };
      const frames = attackFrames(o);
      const total = frames.reduce((a, f) => a + f.ms, 0);
      for (let t = 0; t <= total; t += 15) {
        const sk = skeleton(attackPoseAt(o, t).pose);
        for (const v of [sk.head.x, sk.head.y, sk.parts.far.hand.x, sk.parts.near.hand.y]) expect(Number.isFinite(v)).toBe(true);
      }
      expect(attackPoseAt(o, total + 1).done).toBe(true);
    }
    for (const p of POSES) for (const s of SHADOW_SETS) expect(() => skeleton(resolvePose(p, full(s, 'staff')))).not.toThrow();
  });
});

describe('Shadow mounts', () => {
  const MOUNT = { dragon: 'dragon-mount', devil: 'devil-mount', ninja: 'ninja-mount', wukong: 'wukong-cloud' } as const;
  const ART = { dragon: 'RiverDragon', devil: 'BoneChariot', ninja: 'ShadowFox', wukong: 'Cloud' } as const;
  const riding = (s: keyof typeof MOUNT, weapon = 'sword') => ({ ...full(s, weapon), mount: MOUNT[s] });

  it('sells one mount per set (365 Ink Drops, Epic), each needing its set’s armour, each with art', () => {
    for (const s of SHADOW_SETS) {
      const m = SHADOW_CATALOG.find((i) => i.id === MOUNT[s]);
      expect(m).toMatchObject({ slot: 'mount', set: s, price: 365, tier: 'epic', requires: `${s}-armour` });
      expect(existsSync(`src/lib/avatar/shadow/props/${ART[s]}.svelte`)).toBe(true);
    }
  });
  it('recolours each mount twice: same set and armour rule, Rare, cheaper than the mount, a real colour change', () => {
    for (const s of SHADOW_SETS) {
      const vs = SHADOW_CATALOG.filter((i) => i.variantOf === MOUNT[s]);
      expect(vs).toHaveLength(2);
      for (const v of vs) {
        expect(v).toMatchObject({ slot: 'mount', set: s, tier: 'rare', requires: `${s}-armour` });
        expect(v.price).toBeLessThan(365);
        expect(!!v.tint && (Math.abs(v.tint.hue ?? 0) >= 45 || (v.tint.sat ?? 1) < 0.5)).toBe(true);
        // A variant rides exactly like its mount.
        for (const p of POSES) expect(resolvePose(p, { ...full(s, 'sword'), mount: v.id }).ride?.set).toBe(s);
      }
    }
    const shadow = readFileSync('src/lib/avatar/shadow/Shadow.svelte', 'utf8');
    expect(shadow).toMatch(/feColorMatrix type="hueRotate"/);
  });
  it('rides only with the mount’s own armour', () => {
    for (const s of SHADOW_SETS) {
      expect(mountSet({ mount: MOUNT[s] })).toBeUndefined();
      expect(mountSet({ mount: MOUNT[s], armour: s === 'dragon' ? 'devil-armour' : 'dragon-armour' })).toBeUndefined();
      expect(mountSet({ mount: MOUNT[s], armour: `${s}-armour` })).toBe(s);
      expect(resolvePose('idle', { mount: MOUNT[s] }).ride).toBeUndefined();
    }
  });
  it('lands Shadow on the mount in every pose, with every weapon, head inside the frame', () => {
    for (const s of SHADOW_SETS)
      for (const w of ['', 'sword', 'daggers', 'staff', 'hammer', 'halberd', 'scythe'])
        for (const pose of POSES) {
          const p = resolvePose(pose, riding(s, w));
          expect(p.ride).toMatchObject({ set: s, pose, scale: RIDE[s].scale });
          // The lowest contact (soles, a kneeling knee or the seat), or the seat when astride, sits exactly on the deck.
          expect(restY(p) + p.ride!.lift).toBeCloseTo(RIDE[s].deck[pose], 5);
          // The head stays in the 160 × 180 frame after the scene scale (ground point 80, 171).
          const k = 1.04 * p.ride!.scale;
          const headY = 171 + (skeleton(p).head.y + p.ride!.lift - 171) * k;
          expect(headY).toBeGreaterThan(8);
          expect(p.prop).toBeUndefined();
        }
  });
  it('changes the standing poses on a mount (not the plain stance)', () => {
    for (const s of SHADOW_SETS)
      for (const pose of POSES) {
        if (s === 'wukong' && pose === 'sleeping') continue; // meditating on the cloud is the armour's own rest pose
        const plain = resolvePose(pose, full(s, 'sword'));
        const rode = resolvePose(pose, riding(s));
        expect([rode.pelvis, rode.near.leg, rode.far.leg]).not.toEqual([plain.pelvis, plain.near.leg, plain.far.leg]);
      }
  });
  it('keeps the weapon’s arm motion in attacks but not its footwork', () => {
    for (const s of SHADOW_SETS)
      for (const w of ['sword', 'daggers', 'staff', 'hammer', 'halberd', 'scythe']) {
        const o = riding(s, w);
        const stance = resolvePose('fighting', o);
        const frames = attackFrames(o);
        for (const f of frames) {
          expect(f.pose.pelvis).toEqual(stance.pelvis);
          expect(f.pose.near.leg).toEqual(stance.near.leg);
          expect(f.pose.far.leg).toEqual(stance.far.leg);
        }
        expect(frames.some((f) => f.pose.near.arm[0] !== stance.near.arm[0] || f.pose.weapon !== stance.weapon)).toBe(true);
      }
  });
});

