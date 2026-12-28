import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { BOSS_STATES, duration, frameAt, framesOf, type Anim } from '../../src/lib/boss/art/anim';
import { GENERIC_BOSS, PHANTOM_FINE } from '../../src/lib/boss/art/specs';
import { BOSS_ART } from '../../src/lib/boss/art';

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

describe('every boss artwork', () => {
  const art = Object.values(BOSS_ART).filter((a) => a.spec.id !== 'generic');
  const fileOf: Record<string, string> = {
    ronin: 'Ronin', knotmonger: 'Knotmonger', 'unbound-folio': 'Folio', snuffer: 'Snuffer', 'teetering-porter': 'Porter',
    'late-latch': 'Latch', 'keyhole-clerk': 'Clerk', 'twin-conductor': 'Twins', 'short-fuse-metronome': 'Metronome',
    'stork-archivist': 'Archivist', 'ribbon-magician': 'Magician', 'bracket-abacus': 'Abacus', 'blind-eye-proofreader': 'Proofreader',
    'cloakroom-attendant': 'Attendant', 'trunk-conjurer': 'Conjurer',
    'comment-clerk': 'CommentClerk', 'card-archivist': 'CardCabinet', 'nesting-butler': 'NestingButler',
    'double-ticket': 'DoubleTicket', 'stalled-hourglass': 'StalledHourglass', 'early-herald': 'EarlyHerald',
    'crooked-scale': 'CrookedScale', 'overwound-watch': 'OverwoundWatch', 'stubborn-switchman': 'StubbornSwitchman',
  };
  it('has twenty-five bosses, each with its own arena, projectile and impact', () => {
    expect(art).toHaveLength(25);
    for (const key of ['arena', 'projectile', 'impact'] as const) {
      const ids = art.map((a) => (key === 'arena' ? a.arena.id : a.attack[key]));
      expect(new Set(ids).size, key).toBe(art.length);
    }
  });
  it('draws every frame its spec uses and keeps reactions brief (Phantom Fine timing)', () => {
    for (const a of art.filter((x) => x.spec.id !== 'phantom-fine')) {
      const src = readFileSync(`src/lib/boss/art/bosses/${fileOf[a.spec.id]}.svelte`, 'utf8');
      for (const f of framesOf(a.spec)) expect(src, `${a.spec.id} ${f}`).toMatch(new RegExp(`'${f}'`));
      expect(duration(a.spec.animations.attack), a.spec.id).toBeLessThanOrEqual(800);
      expect(a.spec.animations.attack.frames[0].ms, `${a.spec.id} wind-up matches the arena's 160 ms`).toBe(160);
      expect(a.attack.flightMs, a.spec.id).toBeLessThanOrEqual(600);
    }
  });
  it('every boss in the content packs names registered artwork', () => {
    for (const t of ['js', 'svelte', 'sql']) {
      const pack = JSON.parse(readFileSync(`content/${t}/pack.json`, 'utf8'));
      for (const i of pack.issues) expect(BOSS_ART[i.art], `${t} ${i.id} art ${i.art}`).toBeDefined();
    }
  });
  it('the six C and C++ boss Issues name their own registered, distinct artwork', () => {
    const ids: string[] = [];
    for (const t of ['c', 'cpp']) {
      for (const f of readdirSync(`content/${t}/src/bosses`).filter((n) => n.endsWith('.json'))) {
        const issue = JSON.parse(readFileSync(`content/${t}/src/bosses/${f}`, 'utf8'));
        expect(BOSS_ART[issue.art], `${issue.id} art ${issue.art}`).toBeDefined();
        expect(issue.art).not.toBe('generic');
        ids.push(issue.art);
      }
    }
    expect(ids).toHaveLength(6);
    expect(new Set(ids).size).toBe(6);
  });
  it('the three Python boss Issues name their own registered, distinct artwork', () => {
    const ids: string[] = [];
    for (const f of readdirSync('content/py/src/bosses').filter((n) => n.endsWith('.json'))) {
      const issue = JSON.parse(readFileSync(`content/py/src/bosses/${f}`, 'utf8'));
      expect(BOSS_ART[issue.art], `${issue.id} art ${issue.art}`).toBeDefined();
      expect(issue.art).not.toBe('generic');
      ids.push(issue.art);
    }
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
  });
  it('uses six distinct registered designs across the released React and Rust bosses', () => {
    const ids = ['react', 'rust'].flatMap((track) => {
      const pack = JSON.parse(readFileSync(`content/${track}/pack.json`, 'utf8'));
      expect(pack.issues).toHaveLength(3);
      return pack.issues.map((issue: { art: string }) => issue.art);
    });
    expect(new Set(ids).size).toBe(6);
    for (const id of ids) expect(BOSS_ART[id], id).toBeDefined();
  });
  it('the three Rust boss Issues (content and published pack) name their drafted, registered artwork', () => {
    const want: Record<string, string> = { 'rust-boss-strsim-49': 'crooked-scale', 'rust-boss-humantime-66': 'overwound-watch', 'rust-boss-matchit-88': 'stubborn-switchman' };
    const fromSource = Object.fromEntries(readdirSync('content/rust/src/bosses').filter((n) => n.endsWith('.json')).map((f) => {
      const issue = JSON.parse(readFileSync(`content/rust/src/bosses/${f}`, 'utf8'));
      return [issue.id, issue.art];
    }));
    expect(fromSource).toEqual(want);
    const pack = JSON.parse(readFileSync('public/content/rust/pack.json', 'utf8'));
    expect(Object.fromEntries(pack.issues.map((i: { id: string; art: string }) => [i.id, i.art]))).toEqual(want);
    for (const art of Object.values(want)) expect(BOSS_ART[art], art).toBeDefined();
  });
  it('the three React boss Issues and the published React pack name their own registered, distinct artwork', () => {
    const ids: string[] = [];
    for (const f of readdirSync('content/react/src/bosses').filter((n) => n.endsWith('.json') && !n.endsWith('.symbols.json'))) {
      const issue = JSON.parse(readFileSync(`content/react/src/bosses/${f}`, 'utf8'));
      expect(BOSS_ART[issue.art], `${issue.id} art ${issue.art}`).toBeDefined();
      expect(issue.art).not.toBe('generic');
      ids.push(issue.art);
    }
    expect(ids.sort()).toEqual(['double-ticket', 'early-herald', 'stalled-hourglass']);
    const pack = JSON.parse(readFileSync('public/content/react/pack.json', 'utf8'));
    expect(pack.issues.map((i: { art: string }) => i.art).sort()).toEqual(ids);
  });
});
