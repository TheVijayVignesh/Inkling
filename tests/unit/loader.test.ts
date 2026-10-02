import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createContentLoader, type FetchLike } from '../../src/lib/content/loader';
import { ContentError, validatePack, validateRepo } from '../../src/lib/content/validate';

// Engine tests read the stable fixture pack (tests/fixtures/content); the real curriculum has its own tests.
const PUBLIC = join(import.meta.dirname, '../fixtures');

const fsFetch: FetchLike = async (url) => {
  try {
    const text = await readFile(join(PUBLIC, url.replace(/^\//, '')), 'utf8');
    return { ok: true, status: 200, json: async () => JSON.parse(text) };
  } catch {
    return { ok: false, status: 404, json: async () => null };
  }
};

const readJson = async (p: string) => JSON.parse(await readFile(join(PUBLIC, p), 'utf8'));

describe('content loader', () => {
  it('loads and validates the sample JS pack', async () => {
    const loader = createContentLoader({ base: '/', fetch: fsFetch });
    const pack = await loader.loadPack('js');
    expect(pack.language).toBe('js');
    expect(pack.lessons[0].questionIds).toHaveLength(9);
    expect(pack.lessons[0].questionIds[0]).toBe('q-closures-predict');
    const repo = await loader.loadRepo('js', 'sample-counter');
    expect(Object.keys(repo.files)).toEqual(['counter.js']);
  });

  it('caches packs and repos', async () => {
    let calls = 0;
    const counting: FetchLike = (u) => (calls++, fsFetch(u));
    const loader = createContentLoader({ base: '/', fetch: counting });
    await Promise.all([loader.loadPack('js'), loader.loadPack('js')]);
    await loader.loadRepo('js', 'sample-counter');
    await loader.loadRepo('js', 'sample-counter');
    expect(calls).toBe(2);
  });

  it('reports a missing pack with its path', async () => {
    const loader = createContentLoader({ base: '/', fetch: fsFetch });
    await expect(loader.loadPack('svelte')).rejects.toThrow('content/svelte/pack.json: HTTP 404');
  });

  it('loads a cpp pack whose chapters need c, and reports an absent c pack as 404', async () => {
    const pack = {
      language: 'cpp',
      concepts: [{ id: 'cpp-raii', language: 'cpp', title: 'RAII', prerequisites: [], stage: 1, chapter: 0 }],
      lessons: [],
      questions: [],
      issues: [],
      repoIds: [],
      chapters: [{ stage: 1, n: 0, title: 'Start', blurb: 'b', needs: { language: 'c', upTo: 2 } }],
    };
    const mem: FetchLike = async (url) =>
      url.endsWith('content/cpp/pack.json') ? { ok: true, status: 200, json: async () => pack } : { ok: false, status: 404, json: async () => null };
    const loader = createContentLoader({ base: '/', fetch: mem });
    const loaded = await loader.loadPack('cpp');
    expect(loaded.language).toBe('cpp');
    expect(loaded.chapters?.[0].needs).toEqual({ language: 'c', upTo: 2 });
    await expect(loader.loadPack('c')).rejects.toThrow('content/c/pack.json: HTTP 404');
  });

  it('refuses repos not listed in the pack', async () => {
    const loader = createContentLoader({ base: '/', fetch: fsFetch });
    await expect(loader.loadRepo('js', 'nope')).rejects.toThrow('not in the js pack');
  });

  it('sample repo symbol refs point at the named identifier', async () => {
    const repo = validateRepo(await readJson('content/js/repos/sample-counter.json'));
    for (const [file, fs] of Object.entries(repo.symbolIndex.files)) {
      const lines = repo.files[file].split('\n');
      for (const r of fs.refs) expect(lines[r.line - 1].slice(r.col - 1, r.col - 1 + r.name.length)).toBe(r.name);
    }
  });
});

describe('validatePack', () => {
  it('collects every problem, including broken references', async () => {
    const pack = await readJson('content/js/pack.json');
    pack.lessons[0].conceptId = 'missing-concept';
    pack.questions[1].choices = ['only one'];
    pack.questions.find((q: { id: string }) => q.id === 'q-counter-click-increment').codeRef.repoId = 'ghost';
    pack.concepts[1].prerequisites = ['nowhere'];
    pack.questions.push({ ...pack.questions[0] });
    try {
      validatePack(pack);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ContentError);
      const problems = (e as ContentError).problems.join('\n');
      expect(problems).toContain('lesson lesson-js-closures: unknown concept missing-concept');
      expect(problems).toContain('q-closures-mcq: mcq needs 2+ choices');
      expect(problems).toContain('unknown repo ghost');
      expect(problems).toContain('unknown prerequisite nowhere');
      expect(problems).toContain('duplicate question id: q-closures-predict');
    }
  });

  it('rejects malformed fields', () => {
    expect(() =>
      validatePack({
        language: 'js',
        concepts: [{ id: 'c', language: 'js', title: 't', prerequisites: [], stage: 7 }],
        lessons: [],
        questions: [{ id: 'q', conceptIds: ['c'], stage: 1, type: 'essay', prompt: 'p', answerKey: 1, hints: [], difficulty: 9 }],
        issues: [],
        repoIds: [],
      }),
    ).toThrow(/stage: 1-4[\s\S]*unknown question type[\s\S]*difficulty: 1-5/);
  });

  it('checks a primer and chapter needs', () => {
    const base = { language: 'js', concepts: [], lessons: [], questions: [], issues: [], repoIds: [] };
    const ok = validatePack({
      ...base,
      chapters: [{ stage: 1, n: 0, title: 't', blurb: 'b', needs: { language: 'js', upTo: 2 } }],
      primer: { id: 'js-primer', title: 't', blurb: 'b', minutes: 10, steps: [{ kind: 'selfcheck', prompt: 'p', choices: ['a', 'b'], correct: 1, reveal: 'r' }] },
    });
    expect(ok.primer?.steps[0].kind).toBe('selfcheck');
    expect(ok.chapters?.[0].needs).toEqual({ language: 'js', upTo: 2 });
    expect(() =>
      validatePack({
        ...base,
        chapters: [{ stage: 1, n: 0, title: 't', blurb: 'b', needs: { language: 'cobol', upTo: -1 } }],
        primer: { id: 'p', title: 't', blurb: 'b', steps: [{ kind: 'selfcheck', prompt: 'p', choices: ['a'], correct: 3, reveal: 'r' }] },
      }),
    ).toThrow(/needs[\s\S]*minutes: number required[\s\S]*guess needs prompt, 2\+ choices, reveal/);
  });

  it('checks repo briefings against repos and lessons', () => {
    const base = {
      language: 'js',
      concepts: [{ id: 'c', language: 'js', title: 't', prerequisites: [], stage: 1 }],
      lessons: [{ id: 'l', conceptId: 'c', mentalModel: 'm', snippet: 's', gotcha: 'g', questionIds: [] }],
      questions: [],
      issues: [],
      repoIds: ['r'],
    };
    const briefing = { about: 'a', files: [{ path: 'src/index.js', role: 'r' }], lessons: ['c'], lookFor: ['x'] };
    expect(validatePack({ ...base, briefings: { r: briefing } }).briefings?.r).toEqual(briefing);
    expect(() => validatePack({ ...base, briefings: { other: { ...briefing, lessons: ['nope'] }, r: { about: 'a', files: [], lessons: ['c'] } } })).toThrow(
      /briefings\.r\.files[\s\S]*briefings\.r\.lookFor[\s\S]*briefing other: unknown repo[\s\S]*no lesson for concept nope/,
    );
  });
});

describe('validateRepo', () => {
  it('rejects index entries for files that do not exist', async () => {
    const repo = await readJson('content/js/repos/sample-counter.json');
    repo.symbolIndex.defs.makeCounter[0].file = 'gone.js';
    expect(() => validateRepo(repo)).toThrow('repo.symbolIndex.defs.makeCounter: bad location');
  });
});
