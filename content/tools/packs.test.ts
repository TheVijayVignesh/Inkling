import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { validatePack } from '../../src/lib/content/validate';
import { formatArgs } from '../../src/lib/runner/inspect.js';
import { compile } from 'svelte/compiler';
import { render } from 'svelte/server';

const readPack = (track: string) =>
  JSON.parse(readFileSync(resolve(process.cwd(), `content/${track}/pack.json`), 'utf8'));

describe('authored content packs', () => {
  it('enforces trimmed targets, lesson links, review pools, and per-stage mastery gates', () => {
    const expected = { js: { 1: 108, 2: 32, 3: 30 }, svelte: { 1: 108, 2: 18, 3: 24 }, sql: { 1: 96, 2: 18, 3: 24 } };
    for (const track of ['js', 'svelte', 'sql']) {
      const pack = readPack(track);
      const questionById = new Map(pack.questions.map((q: { id: string }) => [q.id, q]));
      expect(pack.questions.filter((q: { stage: number }) => q.stage === 1)).toHaveLength(expected[track as keyof typeof expected][1]);
      expect(pack.questions.filter((q: { stage: number }) => q.stage === 2)).toHaveLength(expected[track as keyof typeof expected][2]);
      expect(pack.questions.filter((q: { stage: number }) => q.stage === 3)).toHaveLength(expected[track as keyof typeof expected][3]);
      for (const lesson of pack.lessons) {
        expect(lesson.questionIds).toHaveLength(4);
        expect(new Set(lesson.questionIds).size).toBe(4);
        for (const id of lesson.questionIds) {
          expect(questionById.has(id), `${track} lesson link ${id}`).toBe(true);
          expect(questionById.get(id).stage).toBe(1);
          expect(questionById.get(id).conceptIds).toContain(lesson.conceptId);
        }
      }
      for (const q of pack.questions.filter((item: { stage: number }) => item.stage === 1)) {
        expect(['click_line', 'click_function', 'ordered_trace', 'free_text']).not.toContain(q.type);
      }
      const stage2ByRepo = new Map<string, any[]>();
      const stage3ByRepo = new Map<string, any[]>();
      for (const q of pack.questions.filter((item: { stage: number }) => item.stage === 2 || item.stage === 3)) {
        const destination = q.stage === 2 ? stage2ByRepo : stage3ByRepo;
        destination.set(q.codeRef.repoId, [...(destination.get(q.codeRef.repoId) ?? []), q]);
      }
      for (const [repoId, questions] of stage2ByRepo) {
        expect(questions.length, `${track} ${repoId} Stage 2 count`).toBeGreaterThanOrEqual(3);
        expect(questions.length, `${track} ${repoId} Stage 2 count`).toBeLessThanOrEqual(4);
        expect(new Set(questions.map(q => q.conceptIds.join(','))).size).toBe(1);
      }
      const explainFileCount = [...stage2ByRepo.values()].filter(questions => questions.some(q => q.type === 'free_text' && q.task === 'explain-file')).length;
      expect(explainFileCount).toBeLessThanOrEqual(stage2ByRepo.size / 2);
      for (const [repoId, questions] of stage3ByRepo) {
        const types = new Set(questions.map(q => q.type));
        expect(questions).toHaveLength(6);
        expect(types.has('ordered_trace'), `${track} ${repoId} trace`).toBe(true);
        expect(types.has('click_function') || types.has('click_line'), `${track} ${repoId} cross-file locate`).toBe(true);
        expect(types.has('free_text'), `${track} ${repoId} explanation`).toBe(true);
        if (track === 'js') expect(types.has('predict_output'), `${repoId} driver`).toBe(true);
      }
      for (const concept of pack.concepts) {
        const reviewReady = pack.questions.filter((q: { conceptIds: string[]; type: string }) => q.conceptIds.includes(concept.id) && !['click_line', 'click_function', 'ordered_trace', 'free_text'].includes(q.type));
        expect(reviewReady.length, `${track} ${concept.id} review count`).toBeGreaterThanOrEqual(3);
        for (const stage of [1, 2, 3]) {
          const evidence = pack.questions.filter((q: { conceptIds: string[]; stage: number }) => q.stage === stage && q.conceptIds.includes(concept.id));
          if (!evidence.length) continue;
          expect(evidence.length, `${track} ${concept.id} S${stage} count`).toBeGreaterThanOrEqual(3);
          expect(new Set(evidence.filter((q: { type: string }) => q.type !== 'free_text').map((q: { type: string }) => q.type)).size, `${track} ${concept.id} S${stage} deterministic types`).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });

  it('validates the JavaScript pack with the application validator', () => {
    expect(() => validatePack(readPack('js'))).not.toThrow();
  });

  it('checks the JavaScript multipart-context boss snapshot and ground truth', () => {
    const pack = readPack('js');
    const issue = pack.issues.find((item: { id: string }) => item.id === 'js-boss-multer-01');
    expect(issue).toBeTruthy();
    const root = resolve(process.cwd(), `content/js/repos/${issue.repoId}`);
    const repo = JSON.parse(readFileSync(resolve(root, 'repo.json'), 'utf8'));
    expect(repo.origin.commit).toBe('f8e759fd8b0bc6b3cbf2367846ae7f87d161a3f5');
    expect(repo.origin.license).toBe('MIT');
    const walk = (path: string): string[] => readdirSync(path, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(resolve(path, entry.name)) : [resolve(path, entry.name)]);
    expect(walk(resolve(root, 'files')).length).toBeGreaterThanOrEqual(10);
    expect(walk(resolve(root, 'files')).length).toBeLessThanOrEqual(60);
    for (const file of issue.goldFiles) expect(readFileSync(resolve(root, 'files', file), 'utf8')).toBeTruthy();
    for (const target of issue.goldRanges) {
      const lines = readFileSync(resolve(root, 'files', target.file), 'utf8').trimEnd().split('\n');
      expect(target.range[0]).toBeGreaterThanOrEqual(1);
      expect(target.range[1]).toBeLessThanOrEqual(lines.length);
    }
    for (const step of issue.goldTrace) expect(repo.symbols).toContainEqual(expect.objectContaining({ file: step.file, name: step.name }));
    expect(issue.referenceDiff).toContain("var AsyncResource = require('async_hooks').AsyncResource");
    expect(issue.referenceDiff).toContain('resource.runInAsyncScope(originalNext, null, err)');
    expect(issue.rootCauseRubric).toHaveLength(3);
    expect(issue.fixRubric).toHaveLength(3);
    expect(issue.regressionRubric).toHaveLength(3);
    expect(readFileSync(resolve(root, 'files/LICENSE'), 'utf8')).toContain('Permission is hereby granted');
  });

  it('validates the Svelte pack and keeps every concept gateable and reviewable', () => {
    const pack = readPack('svelte');
    expect(() => validatePack(pack)).not.toThrow();
    expect(pack.concepts.length).toBeGreaterThanOrEqual(22);
    expect(pack.lessons).toHaveLength(pack.concepts.length);
    for (const concept of pack.concepts) {
      const questions = pack.questions.filter((q: { conceptIds: string[]; stage: number }) => q.stage === 1 && q.conceptIds.includes(concept.id));
      expect(questions, `${concept.id} Stage 1 questions`).toHaveLength(4);
      expect(new Set(questions.map((q: { type: string }) => q.type)).size, `${concept.id} Stage 1 types`).toBeGreaterThanOrEqual(2);
      expect(questions.filter((q: { type: string }) => !['click_line', 'click_function', 'ordered_trace', 'free_text'].includes(q.type)).length, `${concept.id} review pool`).toBeGreaterThanOrEqual(3);
    }
  });

  it('validates the SQL Stage 1 content with the documented in-memory language mapping', () => {
    const pack = readPack('sql');
    const mapped = { ...pack, language: 'js', concepts: pack.concepts.map((concept: { language: string }) => ({ ...concept, language: 'js' })) };
    expect(() => validatePack(mapped)).not.toThrow();
    expect(pack.concepts).toHaveLength(24);
    expect(pack.lessons).toHaveLength(24);
    expect(pack.questions).toHaveLength(138);
    for (const concept of pack.concepts) {
      const questions = pack.questions.filter((q: { conceptIds: string[]; stage: number }) => q.stage === 1 && q.conceptIds.includes(concept.id));
      expect(questions).toHaveLength(4);
      expect(new Set(questions.map((q: { type: string }) => q.type)).size).toBeGreaterThanOrEqual(2);
      expect(questions.filter((q: { type: string }) => !['click_line', 'click_function', 'ordered_trace', 'free_text'].includes(q.type))).toHaveLength(4);
    }
  });

  it('cross-checks the six SQL Stage 2 files and their question evidence', () => {
    const pack = readPack('sql');
    const questions = pack.questions.filter((q: { stage: number }) => q.stage === 2);
    const repoIds = pack.repoIds.filter((id: string) => id.startsWith('sql-s2-'));
    const targetTokens: Record<string, string> = {
      'sql-s2-member-rollup': 'HAVING sum',
      'sql-s2-unpaid-invoices': 'WHERE NOT EXISTS',
      'sql-s2-ledger-window': 'ROWS BETWEEN',
      'sql-s2-json-profile': "@> '{",
      'sql-s2-payment-write': 'ON CONFLICT',
      'sql-s2-membership': 'a.closed_at IS NULL',
    };
    expect(repoIds).toHaveLength(6);
    expect(questions).toHaveLength(18);
    for (const repoId of repoIds) {
      const root = resolve(process.cwd(), `content/sql/repos/${repoId}`);
      const repo = JSON.parse(readFileSync(resolve(root, 'repo.json'), 'utf8'));
      expect(repo.sizeTier).toBe('file');
      expect(repo.language).toBe('sql');
      const repoQuestions = questions.filter((q: { codeRef: { repoId: string } }) => q.codeRef.repoId === repoId);
      expect(repoQuestions).toHaveLength(3);
      const queryFile = resolve(root, 'files', repoQuestions[0].codeRef.file);
      const lines = readFileSync(queryFile, 'utf8').trimEnd().split('\n');
      expect(lines.length).toBeGreaterThanOrEqual(40);
      expect(lines.length).toBeLessThanOrEqual(250);
      for (const q of repoQuestions) {
        expect(readFileSync(resolve(root, 'files', q.codeRef.file), 'utf8')).toBeTruthy();
        for (const span of q.graderContext ?? []) expect(readFileSync(resolve(root, 'files', span.file), 'utf8')).toBeTruthy();
        if (q.type === 'click_line') {
          expect(q.answerKey.range[0]).toBeGreaterThanOrEqual(1);
          expect(q.answerKey.range[1]).toBeLessThanOrEqual(lines.length);
          expect(q.answerKey.file).toBe(q.codeRef.file);
          expect(lines[q.answerKey.range[0] - 1]).toContain(targetTokens[repoId]);
        }
      }
      const conceptId = repoQuestions[0].conceptIds[0];
      expect(repoQuestions.every((q: { conceptIds: string[] }) => q.conceptIds.includes(conceptId))).toBe(true);
      expect(new Set(repoQuestions.map((q: { type: string }) => q.type)).size).toBeGreaterThanOrEqual(3);
    }
  });

  it('cross-checks the SQL Stage 3 small codebases and capstone', () => {
    const pack = readPack('sql');
    const smallIds = ['sql-s3-stock', 'sql-s3-enrollment', 'sql-s3-subscriptions'];
    const capstoneId = 'sql-s3-events';
    const walk = (path: string): string[] => readdirSync(path, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(resolve(path, entry.name)) : [resolve(path, entry.name)]);
    for (const [repoId, tier, minFiles, maxFiles] of [...smallIds.map((id) => [id, 'small', 5, 15] as const), [capstoneId, 'medium', 15, 40] as const]) {
      const root = resolve(process.cwd(), `content/sql/repos/${repoId}`);
      const repo = JSON.parse(readFileSync(resolve(root, 'repo.json'), 'utf8'));
      expect(repo.sizeTier).toBe(tier);
      const files = walk(resolve(root, 'files'));
      expect(files.length).toBeGreaterThanOrEqual(minFiles);
      expect(files.length).toBeLessThanOrEqual(maxFiles);
      const questions = pack.questions.filter((q: { stage: number; codeRef?: { repoId: string } }) => q.stage === 3 && q.codeRef?.repoId === repoId);
      expect(questions).toHaveLength(6);
      for (const q of questions) {
        expect(readFileSync(resolve(root, 'files', q.codeRef.file), 'utf8')).toBeTruthy();
        for (const span of q.graderContext ?? []) expect(readFileSync(resolve(root, 'files', span.file), 'utf8')).toBeTruthy();
        if (q.type === 'click_line') {
          const target = readFileSync(resolve(root, 'files', q.answerKey.file), 'utf8').trimEnd().split('\n');
          expect(q.answerKey.range[0]).toBeGreaterThanOrEqual(1);
          expect(q.answerKey.range[1]).toBeLessThanOrEqual(target.length);
        }
        if (q.type === 'ordered_trace') for (const step of q.answerKey.steps) expect(readFileSync(resolve(root, 'files', step.file), 'utf8')).toBeTruthy();
      }
      const concept = questions[0].conceptIds[0];
      expect(questions.every((q: { conceptIds: string[] }) => q.conceptIds.includes(concept))).toBe(true);
      expect(new Set(questions.map((q: { type: string }) => q.type)).size).toBeGreaterThanOrEqual(3);
    }
  });

  it('cross-checks six Svelte Stage 2 files, gate evidence, and source locations', () => {
    const pack = readPack('svelte');
    const questions = pack.questions.filter((q: { stage: number }) => q.stage === 2);
    expect(new Set(questions.map((q: { codeRef: { repoId: string } }) => q.codeRef.repoId)).size).toBe(6);
    for (const repoId of pack.repoIds.filter((id: string) => id.startsWith('svelte-s2-'))) {
      const root = resolve(process.cwd(), `content/svelte/repos/${repoId}`);
      const repo = JSON.parse(readFileSync(resolve(root, 'repo.json'), 'utf8'));
      expect(repo.sizeTier).toBe('file');
      const repoQuestions = questions.filter((q: { codeRef: { repoId: string } }) => q.codeRef.repoId === repoId);
      expect(repoQuestions).toHaveLength(3);
      const q = repoQuestions[0];
      const source = readFileSync(resolve(root, 'files', q.codeRef.file), 'utf8');
      const lines = source.trimEnd().split('\n');
      expect(lines.length, repoId).toBeGreaterThanOrEqual(40);
      expect(lines.length, repoId).toBeLessThanOrEqual(250);
      for (const item of repoQuestions) {
        expect(item.conceptIds).toHaveLength(1);
        if (item.type === 'click_line') {
          const target = readFileSync(resolve(root, 'files', item.answerKey.file), 'utf8').trimEnd().split('\n');
          expect(item.answerKey.range[0]).toBeGreaterThanOrEqual(1);
          expect(item.answerKey.range[1]).toBeLessThanOrEqual(target.length);
        }
        if (item.type === 'free_text') {
          expect(item.rubric).toHaveLength(3);
          expect(item.graderContext[0].file).toBe(item.codeRef.file);
        }
      }
      const conceptId = repoQuestions[0].conceptIds[0];
      expect(repoQuestions.every((item: { conceptIds: string[] }) => item.conceptIds.includes(conceptId))).toBe(true);
      expect(new Set(repoQuestions.map((item: { type: string }) => item.type)).size).toBeGreaterThanOrEqual(3);
    }
  });

  it('cross-checks the three Svelte Stage 3 codebases and their question paths', () => {
    const pack = readPack('svelte');
    const smallRepos = pack.repoIds.filter((id: string) => id.startsWith('svelte-s3-') && JSON.parse(readFileSync(resolve(process.cwd(), `content/svelte/repos/${id}/repo.json`), 'utf8')).sizeTier === 'small');
    expect(smallRepos).toHaveLength(3);
    for (const repoId of smallRepos) {
      const root = resolve(process.cwd(), `content/svelte/repos/${repoId}`);
      const repo = JSON.parse(readFileSync(resolve(root, 'repo.json'), 'utf8'));
      expect(repo.sizeTier).toBe('small');
      const walk = (path: string): string[] => readdirSync(path, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(resolve(path, entry.name)) : [resolve(path, entry.name)]);
      const files = walk(resolve(root, 'files')).filter((file) => file.endsWith('.svelte'));
      expect(files.length).toBeGreaterThanOrEqual(5);
      expect(files.length).toBeLessThanOrEqual(15);
      const questions = pack.questions.filter((q: { stage: number; codeRef?: { repoId: string } }) => q.stage === 3 && q.codeRef?.repoId === repoId);
      expect(questions).toHaveLength(6);
      for (const q of questions) {
        expect(readFileSync(resolve(root, 'files', q.codeRef.file), 'utf8')).toBeTruthy();
        for (const span of q.graderContext ?? []) expect(readFileSync(resolve(root, 'files', span.file), 'utf8')).toBeTruthy();
        if (q.type === 'click_line') expect(readFileSync(resolve(root, 'files', q.answerKey.file), 'utf8')).toBeTruthy();
        if (q.type === 'ordered_trace') for (const step of q.answerKey.steps) expect(readFileSync(resolve(root, 'files', step.file), 'utf8')).toBeTruthy();
        if (q.type === 'free_text') expect(q.rubric).toHaveLength(3);
      }
      const conceptId = questions[0].conceptIds[0];
      const evidence = questions.filter((q: { conceptIds: string[] }) => q.conceptIds.includes(conceptId));
      expect(evidence.length).toBeGreaterThanOrEqual(3);
      expect(new Set(evidence.map((q: { type: string }) => q.type)).size).toBeGreaterThanOrEqual(2);
    }
  });

  it('checks the Svelte medium capstone scope, questions, and trace spans', () => {
    const pack = readPack('svelte');
    const repoId = 'svelte-s3-studio';
    const root = resolve(process.cwd(), `content/svelte/repos/${repoId}`);
    const repo = JSON.parse(readFileSync(resolve(root, 'repo.json'), 'utf8'));
    expect(repo.sizeTier).toBe('medium');
    const walk = (path: string): string[] => readdirSync(path, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(resolve(path, entry.name)) : [resolve(path, entry.name)]);
    const files = walk(resolve(root, 'files')).filter((file) => file.endsWith('.svelte'));
    expect(files.length).toBeGreaterThanOrEqual(15);
    expect(files.length).toBeLessThanOrEqual(40);
    const questions = pack.questions.filter((q: { stage: number; codeRef?: { repoId: string } }) => q.stage === 3 && q.codeRef?.repoId === repoId);
    expect(questions).toHaveLength(6);
    for (const q of questions) {
      expect(readFileSync(resolve(root, 'files', q.codeRef.file), 'utf8')).toBeTruthy();
      for (const span of q.graderContext ?? []) expect(readFileSync(resolve(root, 'files', span.file), 'utf8')).toBeTruthy();
      if (q.type === 'click_line') expect(readFileSync(resolve(root, 'files', q.answerKey.file), 'utf8')).toBeTruthy();
      if (q.type === 'ordered_trace') for (const step of q.answerKey.steps) expect(readFileSync(resolve(root, 'files', step.file), 'utf8')).toBeTruthy();
      if (q.type === 'free_text') expect(q.rubric).toHaveLength(3);
    }
  });

  it('checks the Svelte boss snapshot, gold locations, trace symbols, and patch', () => {
    const pack = readPack('svelte');
    const issue = pack.issues.find((item: { id: string }) => item.id === 'svelte-boss-scope-01');
    expect(issue).toBeTruthy();
    const root = resolve(process.cwd(), `content/svelte/repos/${issue.repoId}`);
    const repo = JSON.parse(readFileSync(resolve(root, 'repo.json'), 'utf8'));
    expect(repo.origin.commit).toBe('c98ce6945df1ac92c845cfb323c809211e275b40');
    for (const file of issue.goldFiles) expect(readFileSync(resolve(root, 'files', file), 'utf8')).toBeTruthy();
    for (const target of issue.goldRanges) {
      const lines = readFileSync(resolve(root, 'files', target.file), 'utf8').trimEnd().split('\n');
      expect(target.range[0]).toBeGreaterThanOrEqual(1);
      expect(target.range[1]).toBeLessThanOrEqual(lines.length);
    }
    for (const step of issue.goldTrace) expect(repo.symbols).toContainEqual(expect.objectContaining({ file: step.file, name: step.name }));
    expect(issue.referenceDiff).toContain('scopes.set(node.id, state.scope)');
    expect(issue.rootCauseRubric.length).toBeGreaterThanOrEqual(3);
    expect(issue.fixRubric.length).toBeGreaterThanOrEqual(3);
    expect(issue.regressionRubric.length).toBeGreaterThanOrEqual(3);
  });

  it('checks the Svelte spread-attribute boss snapshot and ground truth', () => {
    const pack = readPack('svelte');
    const issue = pack.issues.find((item: { id: string }) => item.id === 'svelte-boss-attributes-02');
    expect(issue).toBeTruthy();
    const root = resolve(process.cwd(), `content/svelte/repos/${issue.repoId}`);
    const repo = JSON.parse(readFileSync(resolve(root, 'repo.json'), 'utf8'));
    expect(repo.origin.commit).toBe('da98c894b82c9265c57f5a7a5d596369d7c1a05f');
    expect(repo.sizeTier).toBe('medium');
    const walk = (path: string): string[] => readdirSync(path, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(resolve(path, entry.name)) : [resolve(path, entry.name)]);
    expect(walk(resolve(root, 'files'))).toHaveLength(12);
    for (const target of issue.goldRanges) {
      const lines = readFileSync(resolve(root, 'files', target.file), 'utf8').trimEnd().split('\n');
      expect(target.range[0]).toBeGreaterThanOrEqual(1);
      expect(target.range[1]).toBeLessThanOrEqual(lines.length);
    }
    for (const step of issue.goldTrace) expect(repo.symbols).toContainEqual(expect.objectContaining({ file: step.file, name: step.name }));
    expect(issue.referenceDiff).toContain("if (key === 'class')");
    expect(issue.referenceDiff).toContain('prev_classes == null');
    expect(issue.rootCauseRubric).toHaveLength(3);
    expect(issue.fixRubric.length).toBeGreaterThanOrEqual(3);
    expect(issue.regressionRubric.length).toBeGreaterThanOrEqual(3);
  });

  it('checks the SvelteKit asset-copy boss snapshot and upstream patch', () => {
    const pack = readPack('svelte');
    const issue = pack.issues.find((item: { id: string }) => item.id === 'svelte-boss-assets-03');
    expect(issue).toBeTruthy();
    const root = resolve(process.cwd(), `content/svelte/repos/${issue.repoId}`);
    const repo = JSON.parse(readFileSync(resolve(root, 'repo.json'), 'utf8'));
    expect(repo.origin.commit).toBe('281ae80d94846d4baac1bd315e1141a99401a2d6');
    expect(repo.origin.license).toBe('MIT');
    const walk = (path: string): string[] => readdirSync(path, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(resolve(path, entry.name)) : [resolve(path, entry.name)]);
    expect(walk(resolve(root, 'files')).length).toBeGreaterThanOrEqual(10);
    expect(walk(resolve(root, 'files')).length).toBeLessThanOrEqual(60);
    for (const file of issue.goldFiles) expect(readFileSync(resolve(root, 'files', file), 'utf8')).toBeTruthy();
    for (const target of issue.goldRanges) {
      const lines = readFileSync(resolve(root, 'files', target.file), 'utf8').trimEnd().split('\n');
      expect(target.range[0]).toBeGreaterThanOrEqual(1);
      expect(target.range[1]).toBeLessThanOrEqual(lines.length);
    }
    for (const step of issue.goldTrace) expect(repo.symbols).toContainEqual(expect.objectContaining({ file: step.file, name: step.name }));
    expect(issue.referenceDiff).toContain('const ssr_stylesheets = new Set(');
    expect(issue.referenceDiff).toContain('!ssr_stylesheets.has');
    expect(issue.rootCauseRubric).toHaveLength(3);
    expect(issue.fixRubric.length).toBeGreaterThanOrEqual(3);
    expect(issue.regressionRubric.length).toBeGreaterThanOrEqual(3);
    expect(readFileSync(resolve(root, 'SOURCE.md'), 'utf8')).toContain('does not run a full historical SvelteKit build');
  });

  it('compiles and server-renders all Svelte lesson components with Svelte 5', async () => {
    const pack = readPack('svelte');
    const dir = resolve(process.cwd(), 'content/tools/.svelte-build');
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, 'stubs.mjs'), `export const enhance = () => {};\nexport const invalidate = async () => {};\nexport const json = (body) => ({ status: 200, body });\nexport const error = (status, message) => { throw Object.assign(new Error(message), { status }); };\nexport const redirect = (status, location) => { throw Object.assign(new Error(location), { status, location }); };\n`);
    const rowCode = compile('<p>row</p>', { filename: 'Row.svelte', generate: 'server', runes: true }).js.code;
    writeFileSync(resolve(dir, 'Row.mjs'), rowCode);
    const componentFiles: Array<{ id: string; file: string }> = [];
    for (const lesson of pack.lessons) {
      const compiled = compile(lesson.snippet, { filename: `${lesson.conceptId}.svelte`, generate: 'server', runes: true });
      let code = compiled.js.code.replace(/from ["']\$app\/(forms|navigation)["']/g, 'from "./stubs.mjs"').replace(/from ["']@sveltejs\/kit["']/g, 'from "./stubs.mjs"').replace(/from ["']\.\/Row\.svelte["']/g, 'from "./Row.mjs"');
      const file = `${lesson.conceptId}.mjs`;
      writeFileSync(resolve(dir, file), code);
      componentFiles.push({ id: lesson.conceptId, file });
    }
    for (const repoId of pack.repoIds.filter((id: string) => id.startsWith('svelte-s2-'))) {
      const repo = JSON.parse(readFileSync(resolve(process.cwd(), `content/svelte/repos/${repoId}/repo.json`), 'utf8'));
      const sourceFile = repoId.replace('svelte-s2-', '');
      const files = ['invoices','summary','quantity','queue','theme','notice'];
      const filename = resolve(process.cwd(), `content/svelte/repos/${repoId}/files/src/components/${({invoices:'InvoiceRow',summary:'OrderSummary',quantity:'QuantityPicker',queue:'SupportQueue',theme:'ThemePanel',notice:'NoticeCenter'} as Record<string,string>)[sourceFile]}.svelte`);
      expect(repo.sizeTier).toBe('file');
      const source = readFileSync(filename, 'utf8');
      const compiled = compile(source, { filename: `${repoId}.svelte`, generate: 'server', runes: true });
      const file = `${repoId}.mjs`;
      writeFileSync(resolve(dir, file), compiled.js.code);
      componentFiles.push({ id: repoId, file });
    }
    for (const repoId of pack.repoIds.filter((id: string) => id.startsWith('svelte-s3-'))) {
      const sourceRoot = resolve(process.cwd(), `content/svelte/repos/${repoId}/files`);
      const walk = (path: string): string[] => readdirSync(path, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(resolve(path, entry.name)) : [resolve(path, entry.name)]);
      for (const sourceFile of walk(sourceRoot).filter((file) => file.endsWith('.svelte'))) {
        const relative = sourceFile.slice(sourceRoot.length + 1);
        const outFile = resolve(dir, repoId, relative.replace(/\.svelte$/, '.mjs'));
        mkdirSync(resolve(outFile, '..'), { recursive: true });
        const compiled = compile(readFileSync(sourceFile, 'utf8'), { filename: relative, generate: 'server', runes: true });
        writeFileSync(outFile, compiled.js.code.replaceAll('.svelte"', '.mjs"').replaceAll(".svelte'", ".mjs'"));
      }
      componentFiles.push({ id: repoId, file: `${repoId}/src/App.mjs` });
    }
    const propsFor: Record<string, Record<string, unknown>> = {
      'svelte-load': { data: { title: 'Board', items: [] } },
      'svelte-routing': { data: { project: { name: 'Atlas' } } },
      'svelte-pitfalls': { user: { name: 'Nia' } },
      'svelte-composition': { records: [], onremove: () => {} },
      'svelte-context': {},
      'svelte-actions': { form: { message: 'Saved' } },
    };
    const expectedText: Record<string, string> = {
      'svelte-derived': 'Total: 10',
      'svelte-control': 'Tasks',
      'svelte-await': 'Loading',
      'svelte-props': 'Untitled',
      'svelte-server': 'Endpoint handlers run on the server',
      'svelte-s2-invoices': 'Subtotal',
      'svelte-s2-summary': 'Total: 0',
      'svelte-s2-quantity': 'Quantity',
      'svelte-s2-queue': 'No tickets need attention.',
      'svelte-s2-theme': 'Theme',
      'svelte-s2-notice': 'No new notices.',
      'svelte-s3-intake': 'Intake desk',
      'svelte-s3-workspace': 'Workspace settings',
      'svelte-s3-schedule': 'Weekly schedule',
      'svelte-s3-studio': 'Project studio',
    };
    const propsForStage2: Record<string, Record<string, unknown>> = {
      'svelte-s2-invoices': { invoice:{id:4,customer:'Mira',reference:'A-4',subtotal:1200,tax:96,total:1296,state:'open',stateLabel:'Open'},onopen:()=>{} },
      'svelte-s2-summary': { lines:[],feeRate:0.08 },
      'svelte-s2-queue': { tickets:[],busy:false,onassign:()=>{} },
      'svelte-s2-theme': { title:'Theme' },
      'svelte-s2-notice': { heading:'Notices' },
    };
    try {
      for (const item of componentFiles) {
        const module = await import(`${pathToFileURL(resolve(dir, item.file)).href}?v=${Date.now()}-${item.id}`);
        const context = new Map([['theme', { name: 'plum', title: 'Theme' }], ['workspace-theme', { name: 'day', label: 'Day' }]]);
        const output = await render(module.default, { props: propsFor[item.id] ?? propsForStage2[item.id] ?? {}, context });
        expect(output.body.length, `${item.id} SSR output`).toBeGreaterThan(0);
        if (expectedText[item.id]) expect(output.body, item.id).toContain(expectedText[item.id]);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('runs every JavaScript lesson snippet and matches the recorded output', async () => {
    const pack = readPack('js');
    const expected = JSON.parse(readFileSync(resolve(process.cwd(), 'content/tools/js_expected.json'), 'utf8')) as Record<string, string[]>;
    for (const lesson of pack.lessons) {
      const output: string[] = [];
      runInNewContext(lesson.snippet, {
        console: { log: (...args: unknown[]) => output.push(formatArgs(args)) },
        setTimeout,
      }, { timeout: 500 });
      await new Promise((resolve) => setTimeout(resolve, 5));
      expect(output, lesson.id).toEqual(expected[lesson.conceptId]);
    }
  });

  it('keeps each authored JavaScript Stage 1 concept reviewable and gateable', () => {
    const pack = readPack('js');
    for (const concept of pack.concepts) {
      const questions = pack.questions.filter((q: { conceptIds: string[]; stage: number }) => q.stage === 1 && q.conceptIds.includes(concept.id));
      expect(questions, `${concept.id} Stage 1 question count`).toHaveLength(4);
      expect(new Set(questions.map((q: { type: string }) => q.type)).size, `${concept.id} Stage 1 types`).toBeGreaterThanOrEqual(2);
      const reviewable = questions.filter((q: { type: string }) => !['click_line', 'click_function', 'ordered_trace', 'free_text'].includes(q.type));
      expect(reviewable.length, `${concept.id} review pool`).toBeGreaterThanOrEqual(3);
    }
  });

  it('cross-checks Stage 2 repositories, answer paths, symbols, and gating', () => {
    const pack = readPack('js');
    const stage2 = pack.questions.filter((q: { stage: number }) => q.stage === 2);
    const byConcept = new Map<string, typeof stage2>();
    for (const q of stage2) {
      expect(pack.repoIds).toContain(q.codeRef.repoId);
      const root = resolve(process.cwd(), `content/js/repos/${q.codeRef.repoId}`);
      const repo = JSON.parse(readFileSync(resolve(root, 'repo.json'), 'utf8'));
      expect(repo.sizeTier).toBe('file');
      const source = readFileSync(resolve(root, 'files', q.codeRef.file), 'utf8');
      const lineCount = source.replace(/\n$/, '').split('\n').length;
      expect(lineCount).toBeGreaterThanOrEqual(40);
      for (const conceptId of q.conceptIds) byConcept.set(conceptId, [...(byConcept.get(conceptId) ?? []), q]);
      if (q.type === 'click_line') {
        const target = readFileSync(resolve(root, 'files', q.answerKey.file), 'utf8');
        const count = target.replace(/\n$/, '').split('\n').length;
        expect(q.answerKey.range[0]).toBeGreaterThanOrEqual(1);
        expect(q.answerKey.range[1]).toBeLessThanOrEqual(count);
      }
      if (q.type === 'click_function') {
        expect(repo.symbols).toContainEqual(expect.objectContaining({ file: q.answerKey.file, name: q.answerKey.name }));
      }
    }
    expect(new Set(stage2.map((q: { codeRef: { repoId: string } }) => q.codeRef.repoId)).size).toBe(8);
    for (const [conceptId, questions] of byConcept) {
      expect(questions.length, `${conceptId} Stage 2 question count`).toBeGreaterThanOrEqual(3);
      expect(new Set(questions.map((q: { type: string }) => q.type)).size, `${conceptId} Stage 2 types`).toBeGreaterThanOrEqual(2);
    }
  });

  it('executes Stage 2 repository examples against their deterministic keys', async () => {
    const importRepo = (id: string, file: string) => import(pathToFileURL(resolve(process.cwd(), `content/js/repos/${id}/files/${file}`)).href);
    const basket = await importRepo('js-s2-basket', 'src/basket.js');
    const cart = basket.createBasket();
    cart.add('tea');
    cart.add('tea', 2);
    expect(cart.countUnits()).toBe(3);
    const snapshot = cart.snapshot();
    expect(snapshot[0]).not.toBe(cart.get('tea'));
    expect(snapshot[0].product).toBe(cart.get('tea').product);

    const rosterModule = await importRepo('js-s2-scope', 'src/roster.js');
    expect(rosterModule.preview()).toBe('Asha');
    const roster = rosterModule.makeRoster();
    expect(roster.next()).toBe('Asha');
    expect(roster.remaining()).toBe(2);

    const fees = await importRepo('js-s2-fees', 'src/fees.js');
    expect(fees.feeForExample()).toBe(0.96);
    expect(fees.feeForZero()).toBe(0);

    const sessionModule = await importRepo('js-s2-session', 'src/session.js');
    const session = sessionModule.createSession('Ari');
    expect(sessionModule.recordMany(session, ['open', 'close'])).toEqual([1, 2]);
    expect(sessionModule.describe(session)).toBe('Ari (2)');

    const rankings = await importRepo('js-s2-rankings', 'src/rankings.js');
    expect(rankings.examplePodium()).toEqual(['Ivo', 'Tariq']);
    expect(rankings.sourceNames()).toEqual(['Ivo', 'Mina', 'Tariq']);
    expect(rankings.totalPoints([{ points: 12 }, { points: 4 }, { points: 9 }])).toBe(25);

    const registryModule = await importRepo('js-s2-registry', 'src/registry.js');
    const registry = registryModule.createRegistry();
    const record = registryModule.sampleRecord(3);
    registry.add(record, 'sample');
    registry.add(registryModule.sampleRecord(4), 'sample');
    expect(registry.counts()).toEqual({ records: 2, labels: 1 });
    expect(registry.describe(record)).toBe(true);

    const receiptModule = await importRepo('js-s2-receipts', 'src/receipts.js');
    const store = new Map([[1, { lines: [{ amount: 4 }, { amount: 6 }] }], [2, { lines: [{ amount: 3 }] }]]);
    expect(await receiptModule.totalFor(1, store)).toBe(10);
    expect((await receiptModule.settledMany([1, 99], store)).map((item: { status: string }) => item.status)).toEqual(['fulfilled', 'rejected']);
    expect(await receiptModule.recover(99, store)).toBe(0);

    const calendar = await importRepo('js-s2-calendar', 'src/calendar.js');
    expect(calendar.isOpen('2024-02-01T00:00:00Z')).toBe(false);
    expect(calendar.dayOfMonth('2024-01-31T20:00:00-04:00')).toBe(1);
    expect(calendar.sameInstant('2024-01-02T00:00:00+05:30', '2024-01-01T18:30:00Z')).toBe(true);
  });

  it('cross-checks and executes the Stage 3 codebase', async () => {
    const pack = readPack('js');
    const repoId = 'js-s3-dispatch';
    const repoRoot = resolve(process.cwd(), `content/js/repos/${repoId}`);
    const repo = JSON.parse(readFileSync(resolve(repoRoot, 'repo.json'), 'utf8'));
    expect(repo.sizeTier).toBe('small');
    expect(Object.keys(repo.symbols.reduce((files: Record<string, true>, symbol: { file: string }) => (files[symbol.file] = true, files), {}))).toHaveLength(5);
    const questions = pack.questions.filter((q: { stage: number; codeRef?: { repoId: string } }) => q.stage === 3 && q.codeRef?.repoId === repoId);
    expect(questions).toHaveLength(6);
    for (const q of questions) {
      for (const span of q.graderContext ?? []) expect(readFileSync(resolve(repoRoot, 'files', span.file), 'utf8')).toBeTruthy();
      if (q.type === 'ordered_trace') {
        for (const step of q.answerKey.steps) expect(repo.symbols).toContainEqual(expect.objectContaining({ file: step.file, name: step.name }));
      }
      if (q.type === 'free_text') expect(q.rubric.length).toBeGreaterThanOrEqual(3);
    }
    const byConcept = questions.filter((q: { conceptIds: string[] }) => q.conceptIds.includes('js-promises'));
    expect(byConcept.length).toBeGreaterThanOrEqual(3);
    expect(new Set(byConcept.map((q: { type: string }) => q.type)).size).toBeGreaterThanOrEqual(2);
    const entry = await import(pathToFileURL(resolve(repoRoot, 'files/src/index.js')).href);
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      expect(await entry.main()).toEqual(['1=ready', '2=review']);
    } finally {
      log.mockRestore();
    }
  });

  it('checks all three Stage 3 small codebases and their returned outputs', async () => {
    const pack = readPack('js');
    const expected = {
      'js-s3-shift': 'opening=5|adjustment=3|closing=7',
      'js-s3-packets': 'A4,C9:12',
      'js-s3-monthly': { output: '2024-02-01=12|2024-02-29=3', monthTotal: 15, allEvents: 15 },
    } as const;
    for (const [repoId, result] of Object.entries(expected)) {
      const root = resolve(process.cwd(), `content/js/repos/${repoId}`);
      const repo = JSON.parse(readFileSync(resolve(root, 'repo.json'), 'utf8'));
      const files = [...new Set(repo.symbols.map((symbol: { file: string }) => symbol.file))];
      expect(files.length, `${repoId} file count`).toBeGreaterThanOrEqual(5);
      expect(files.length, `${repoId} file count`).toBeLessThanOrEqual(15);
      const questions = pack.questions.filter((q: { stage: number; codeRef?: { repoId: string } }) => q.stage === 3 && q.codeRef?.repoId === repoId);
      expect(questions).toHaveLength(6);
      for (const q of questions) {
        for (const span of q.graderContext ?? []) expect(readFileSync(resolve(root, 'files', span.file), 'utf8')).toBeTruthy();
        if (q.type === 'ordered_trace') for (const step of q.answerKey.steps) expect(repo.symbols).toContainEqual(expect.objectContaining({ file: step.file, name: step.name }));
      }
      const entry = await import(pathToFileURL(resolve(root, 'files/src/index.js')).href);
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});
      try {
        const actual = await entry.main();
        if (repoId === 'js-s3-monthly') expect(actual).toEqual(result);
        else expect(actual).toBe(result);
      } finally {
        log.mockRestore();
      }
    }
  });

  it('checks the Stage 3 capstone file set, symbols, rubrics, and checkout flow', async () => {
    const pack = readPack('js');
    const repoId = 'js-s3-workshop';
    const root = resolve(process.cwd(), `content/js/repos/${repoId}`);
    const repo = JSON.parse(readFileSync(resolve(root, 'repo.json'), 'utf8'));
    const files = [...new Set(repo.symbols.map((symbol: { file: string }) => symbol.file))];
    expect(repo.sizeTier).toBe('medium');
    expect(files.length).toBeGreaterThanOrEqual(15);
    expect(files.length).toBeLessThanOrEqual(40);
    const questions = pack.questions.filter((q: { stage: number; codeRef?: { repoId: string } }) => q.stage === 3 && q.codeRef?.repoId === repoId);
    expect(questions).toHaveLength(6);
    for (const q of questions) {
      for (const span of q.graderContext ?? []) expect(readFileSync(resolve(root, 'files', span.file), 'utf8')).toBeTruthy();
      if (q.type === 'ordered_trace') for (const step of q.answerKey.steps) expect(repo.symbols).toContainEqual(expect.objectContaining({ file: step.file, name: step.name }));
      if (q.type === 'free_text') expect(q.rubric.length).toBeGreaterThanOrEqual(3);
    }
    const entry = await import(pathToFileURL(resolve(root, 'files/src/index.js')).href);
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      expect(entry.main()).toEqual({ receipt: 'Loan L1 for Signal Garden is due 2024-02-29', report: 'Kai:1' });
    } finally {
      log.mockRestore();
    }
  });
});
