// Clarifications with mocked providers: refusals cost nothing, the answer never leaks (code checks + the leak judge,
// cumulatively), costs follow the draft's level and escalate, offers must be confirmed, the log persists.
import { describe, expect, it } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../../proxy/config.ts';
import { createProxy } from '../../proxy/server.ts';
import { CLARIFY, clarifyCost, leakCheck, looksAnswerSeeking, siblingQuestions, type Protected } from '../../proxy/clarify.ts';
import type { ContentPack } from '../../src/lib/types.ts';
import { readFileSync } from 'node:fs';
import type { ClarifyRequest } from '../../src/lib/grading/llm/types.ts';

const CONTENT = join(__dirname, '../fixtures/content');
const KEYS = { GROQ_API_KEY: 'k1', NVIDIA_API_KEY: 'k2', GEMINI_API_KEY: 'k3', OPENROUTER_API_KEY: 'k4' };

type Draft = { onTopic?: boolean; answerSeeking?: boolean; level?: number; response?: string; summary?: string };
/** A fake provider: the first call of a pair drafts (schema "clarification"), the second judges ("leak_check"). */
function fake(drafts: Draft[], verdicts: string[] = []) {
  const calls: { schema: string; user: string }[] = [];
  let d = 0;
  let v = 0;
  const fn = (async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    const schema = body.response_format.json_schema.name as string;
    const user = body.messages[1].content as string;
    calls.push({ schema, user });
    const content =
      schema === 'clarification'
        ? { onTopic: true, answerSeeking: false, level: 0, response: 'A closure keeps the variables of the scope it was made in.', summary: 'A general idea', ...drafts[Math.min(d++, drafts.length - 1)] }
        : (() => {
            const x = verdicts[Math.min(v++, Math.max(0, verdicts.length - 1))] ?? 'safe';
            return x === 'offtopic' ? { onTopic: false, verdict: 'safe', reason: 'off topic' } : { onTopic: true, verdict: x, reason: 'ok' };
          })();
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }], usage: { total_tokens: 500 } }), { status: 200 });
  }) as unknown as typeof fetch;
  return { fn, calls };
}
function setup(drafts: Draft[], verdicts: string[] = [], dataDir: string | null = null) {
  const f = fake(drafts, verdicts);
  const c = loadConfig(join(__dirname, '../../proxy/config.json'));
  for (const [id, p] of Object.entries(c.providers)) p.baseUrl = `https://${id}.test/v1`;
  const p = createProxy({ config: c, env: KEYS, dataDir, contentDir: CONTENT, fetch: f.fn });
  return { ...p, calls: f.calls };
}
const ask = (question: string, target: ClarifyRequest['target'] = { kind: 'question', id: 'q-shop-click-discount' }): ClarifyRequest => ({ lang: 'js', target, question });

describe('answer-seeking requests are refused without a call', () => {
  it('recognizes requests for the answer, its location or confirmation of a guess', () => {
    for (const q of [
      'What is the answer?',
      'Which line is the bug on?',
      'which line causes the wrong total',
      'Tell me the solution',
      'Is it line 5?',
      'Is the bug in policy.js?',
      'Is the bug in list.c?',
      'is it in vector.hpp',
      'Is the answer in main.cpp?',
      'Is the bug in parser.py?',
      'Was the problem in util.h?',
      'Is it B?',
      'Am I right?',
      'Is my trace correct?',
      'Where is the bug?',
      'Just give me a hint with the line',
      'How do I fix it?',
      "what's the output",
    ])
      expect(looksAnswerSeeking(q), q).toBe(true);
    for (const q of ['What does Map.size return?', 'What is a closure?', 'How do ES modules share functions?', 'What does applyDiscount do with its second argument?'])
      expect(looksAnswerSeeking(q), q).toBe(false);
  });

  it('refuses with no provider call and no charge', async () => {
    const p = setup([]);
    const r = await p.clarifier.ask(ask('Which line is the bug on?'));
    expect(r).toMatchObject({ status: 'refused', reason: expect.stringMatching(/Nothing was charged/) });
    expect(p.calls).toHaveLength(0);
  });
});

describe('code-side leak check', () => {
  const prot: Protected = {
    text: '',
    lineNumbers: new Set([5, 6]),
    lineTexts: ['  if (lineCount > BULK_THRESHOLD) {'],
    names: ['loanDays', 'policy.js'],
    phrases: ['member.type === staff', '1146'],
    steps: ['main', 'checkout', 'loanDays', 'addDays'],
    siblingSteps: [],
  };
  it('catches target lines, quoted code, answer names, answer strings and the answer path', () => {
    expect(leakCheck('Look closely at line 5.', prot, 'q')).toMatch(/line/);
    expect(leakCheck('Check lines 4-7 of that file.', prot, 'q')).toMatch(/line/);
    expect(leakCheck('The condition if (lineCount > BULK_THRESHOLD) { matters.', prot, 'q')).toMatch(/code/);
    expect(leakCheck('Have a look in policy.js.', prot, 'what decides the period?')).toMatch(/answer/);
    expect(leakCheck('The total is 1146 cents.', prot, 'q')).toMatch(/answer/);
    expect(leakCheck('It goes main, then checkout, then addDays.', prot, 'q')).toMatch(/path/);
  });
  it("doesn't count what the learner named themselves, or unrelated text", () => {
    expect(leakCheck('loanDays picks a number of days from a table.', prot, 'What does loanDays do?')).toBeNull();
    expect(leakCheck('A closure keeps variables alive; line 12 shows the return.', prot, 'q')).toBeNull();
    expect(leakCheck('The value 11460 is unrelated.', prot, 'q')).toBeNull();
    expect(leakCheck('That line, if (lineCount > BULK_THRESHOLD) {, compares two numbers.', prot, 'What does `if (lineCount > BULK_THRESHOLD) {` do?')).toBeNull();
  });
});

describe('the flow: draft, leak judge, cost, offer, confirm', () => {
  it('a conceptual clarification is free and delivered at once (draft + judge = 2 calls)', async () => {
    const p = setup([{ level: 0, response: 'Map.size counts the keys in a Map, not the values stored under them.' }]);
    const r = await p.clarifier.ask(ask('What does Map.size count?'));
    expect(r).toMatchObject({ status: 'delivered', units: 0, level: 0, text: expect.stringContaining('Map.size counts the keys') });
    expect(p.calls.map((c) => c.schema)).toEqual(['clarification', 'leak_check']);
  });

  it('a paid clarification is an offer first; the text is released only on confirm', async () => {
    const p = setup([{ level: 2, response: 'Compare what total() passes to applyDiscount with what you would expect it to count.', summary: 'What to compare in total()' }]);
    const r = await p.clarifier.ask(ask('How does the discount decide whether to apply?'));
    expect(r).toMatchObject({ status: 'offer', units: 0.5, level: 2, summary: 'What to compare in total()' });
    expect(JSON.stringify(r)).not.toContain('Compare what total()');
    if (r.status !== 'offer') throw new Error();
    const got = p.clarifier.confirm(r.id);
    expect(got).toMatchObject({ status: 'delivered', units: 0.5, text: expect.stringContaining('Compare what total()') });
    expect(p.clarifier.confirm(r.id)).toMatchObject({ status: 'refused' }); // single use
  });

  it("the judge's 'narrows' raises the cost to at least a guide; 'reveals' refuses for free", async () => {
    const narrows = setup([{ level: 1, response: 'applyDiscount compares its second argument with a threshold.' }], ['narrows']);
    expect(await narrows.clarifier.ask(ask('What does applyDiscount do?'))).toMatchObject({ status: 'offer', level: 2, units: 0.5 });
    const reveals = setup([{ level: 1, response: 'It compares a count with three.' }], ['reveals']);
    expect(await reveals.clarifier.ask(ask('What does applyDiscount do?'))).toMatchObject({ status: 'refused', reason: expect.stringMatching(/give part of the answer away/) });
  });

  it('a draft the code check catches is refused before the judge runs', async () => {
    const p = setup([{ level: 1, response: 'Look at line 5 in pricing.js.' }]);
    const r = await p.clarifier.ask(ask('What should I look at?'));
    expect(r).toMatchObject({ status: 'refused' });
    expect(p.calls.map((c) => c.schema)).toEqual(['clarification']);
  });

  it('the tutor flagging the request as answer-seeking refuses it for free', async () => {
    const p = setup([{ answerSeeking: true, response: 'Try asking what lines.size measures.' }]);
    const r = await p.clarifier.ask(ask('Hmm, so what number does it compare against the threshold exactly?'));
    expect(r).toMatchObject({ status: 'refused', reason: expect.stringContaining('Try asking what lines.size measures.') });
  });

  it('costs escalate with each paid clarification on the same target, and cap the count', async () => {
    expect([clarifyCost(1, 0), clarifyCost(1, 1), clarifyCost(1, 5), clarifyCost(3, 2), clarifyCost(0, 4)]).toEqual([0.25, 0.5, 0.75, 1.5, 0]);
    const p = setup([{ level: 1, response: 'subtotal adds price times quantity for every line.' }]);
    const units: number[] = [];
    for (let i = 0; i < CLARIFY.maxPerTarget; i++) {
      const r = await p.clarifier.ask(ask(`What does subtotal do, part ${i}?`));
      if (r.status !== 'offer') throw new Error(r.status);
      units.push((p.clarifier.confirm(r.id) as { units: number }).units);
    }
    expect(units).toEqual([0.25, 0.5, 0.75, 0.75, 0.75, 0.75]);
    const over = await p.clarifier.ask(ask('One more: what does total do?'));
    expect(over).toMatchObject({ status: 'refused', reason: expect.stringMatching(/already/) });
  });

  it('declined or never-confirmed offers cost nothing and are not part of the history', async () => {
    const p = setup([{ level: 1, response: 'subtotal adds price times quantity for every line.' }]);
    const r = await p.clarifier.ask(ask('What does subtotal do?'));
    if (r.status !== 'offer') throw new Error();
    p.clarifier.decline(r.id);
    expect(p.clarifier.confirm(r.id)).toMatchObject({ status: 'refused' });
    expect(p.clarifier.history('js:q:q-shop-click-discount')).toHaveLength(0);
  });

  it('no provider available: unavailable, nothing charged; an unchecked draft is never sent', async () => {
    const down = (async () => new Response('{}', { status: 503 })) as unknown as typeof fetch;
    const c = loadConfig(join(__dirname, '../../proxy/config.json'));
    const p = createProxy({ config: c, env: KEYS, dataDir: null, contentDir: CONTENT, fetch: down });
    expect(await p.clarifier.ask(ask('What is a closure?'))).toMatchObject({ status: 'unavailable' });
    // Drafting works but every judge call fails: still unavailable.
    let n = 0;
    const judgeDown = (async (_u: string, init: RequestInit) => {
      const schema = JSON.parse(String(init.body)).response_format.json_schema.name;
      n++;
      if (schema === 'leak_check') return new Response('{}', { status: 503 });
      return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ onTopic: true, answerSeeking: false, level: 0, response: 'A closure keeps variables.', summary: 'x' }) } }] }), { status: 200 });
    }) as unknown as typeof fetch;
    const q = createProxy({ config: c, env: KEYS, dataDir: null, contentDir: CONTENT, fetch: judgeDown });
    expect(await q.clarifier.ask(ask('What is a closure?'))).toMatchObject({ status: 'unavailable', reason: expect.stringMatching(/leak check/) });
    expect(n).toBeGreaterThan(1);
  });
});

describe('scope: only this question (or boss objective)', () => {
  it('off-topic requests are refused for free, whether the tutor or the judge spots it', async () => {
    const byTutor = setup([{ onTopic: false, response: 'Try asking how the cart counts its lines.' }]);
    expect(await byTutor.clarifier.ask(ask('How do I write a Python decorator?'))).toMatchObject({ status: 'refused', reason: expect.stringMatching(/isn't about this question/) });
    expect(byTutor.calls).toHaveLength(1);
    const byJudge = setup([{ level: 1, response: 'Rust ownership moves values between variables.' }], ['offtopic']);
    expect(await byJudge.clarifier.ask(ask('How does Rust ownership work?'))).toMatchObject({ status: 'refused', reason: expect.stringMatching(/Nothing was charged/) });
    expect(byJudge.clarifier.history('js:q:q-shop-click-discount')).toHaveLength(0);
  });

  it('the judge sees what the question is about (not its code) to decide relevance', async () => {
    const p = setup([{ level: 0, response: 'A Map keeps keys in insertion order.' }]);
    await p.clarifier.ask(ask('How does a Map order its keys?'));
    expect(p.calls[1].user).toMatch(/<concept-[0-9a-f]+>\nConcept: Closures/);
    expect(p.calls[1].user).toMatch(/<question-[0-9a-f]+>/);
    expect(p.calls[1].user).not.toMatch(/<code-/);
  });

  it('each boss objective has its own scope, history and escalation; all protect the whole bug', async () => {
    const p = setup([{ level: 1, response: 'checkout records the loan and its due date.' }]);
    const boss = (objective: string) => ({ kind: 'boss', issueId: 'boss-phantom-fine', objective }) as ClarifyRequest['target'];
    const a = await p.clarifier.ask(ask('What does checkout do?', boss('dataFlow')));
    if (a.status !== 'offer') throw new Error();
    p.clarifier.confirm(a.id);
    const again = await p.clarifier.ask(ask('What does checkout return?', boss('dataFlow')));
    const other = await p.clarifier.ask(ask('What does checkout return?', boss('regressionTest')));
    expect([again, other].map((r) => (r as { units: number }).units)).toEqual([0.5, 0.25]); // escalation per objective
    expect(p.clarifier.history('js:boss:boss-phantom-fine:dataFlow')).toHaveLength(1);
    expect(p.calls[0].user).toContain('Boss fight objective. Trace the data flow:');
    expect(p.calls[4].user).toContain('Boss fight objective. Describe a regression test');
    expect(p.calls[4].user).toMatch(/<protected_answer-[0-9a-f]+>\nThe bug is at src\/policy\.js/);
    await expect(p.clarifier.ask(ask('What is a loan?', boss('dance')))).rejects.toThrow(/objective/);
  });
});

describe("other questions' answers are protected too", () => {
  const pack = JSON.parse(readFileSync(join(CONTENT, 'js/pack.json'), 'utf8')) as ContentPack;
  const protectedOf = (user: string) => /<protected_answer-[0-9a-f]+>\n([\s\S]*?)\n<\/protected_answer/.exec(user)?.[1] ?? '';

  it('siblings are the same lesson and the same repo, never the question itself', () => {
    const shop = siblingQuestions(pack, pack.questions.find((q) => q.id === 'q-shop-click-discount')!).map((q) => q.id);
    expect(shop).toContain('q-shop-discount-never');
    expect(shop).toContain('q-shop-bug-bulk');
    expect(shop).not.toContain('q-shop-click-discount');
    expect(shop.every((id) => pack.questions.find((q) => q.id === id)!.codeRef?.repoId === 'sample-shop')).toBe(true);
    const lesson = siblingQuestions(pack, pack.questions.find((q) => q.id === 'q-closures-mcq')!).map((q) => q.id);
    expect(lesson).toEqual(pack.lessons[0].questionIds.filter((id) => id !== 'q-closures-mcq'));
  });

  it("both prompts get the siblings' answers as secrets", async () => {
    const p = setup([{ level: 0, response: 'A Map keeps keys in insertion order.' }]);
    await p.clarifier.ask(ask('How does a Map order its keys?'));
    for (const call of p.calls) {
      const prot = protectedOf(call.user);
      expect(prot).toMatch(/^The target is src\/pricing\.js, lines 5–5/);
      expect(prot).toContain('Also secret');
      expect(prot).toContain('The correct option is'); // q-shop-discount-never (mcq)
      expect(prot).toContain('The target is src/cart.js, lines 26–26'); // q-shop-bug-bulk (click_line)
    }
  });

  it("a draft giving away a sibling's answer is refused in code: its option text, its code line, its trace path", async () => {
    const sib = pack.questions.find((q) => q.id === 'q-shop-discount-never')!;
    const correct = sib.choices![(sib.answerKey as { correct: number }).correct];
    for (const response of [
      `Consider this: ${correct}`,
      'Notice how total() calls return applyDiscount(subtotal(), lines.size); there.',
      'The order is main, then total, then subtotal, then applyDiscount, then formatPrice.',
    ]) {
      const p = setup([{ level: 1, response }]);
      const r = await p.clarifier.ask(ask('How does total() get computed?'));
      expect(r, response).toMatchObject({ status: 'refused' });
      expect(p.calls, response).toHaveLength(1); // caught before the judge
    }
  });
});

describe('context and cumulative safeguards', () => {
  it('the tutor and the judge see the protected answer and every earlier clarification; the learner question is a nonce block', async () => {
    const p = setup([{ level: 1, response: 'subtotal adds price times quantity for every line.' }]);
    const r1 = await p.clarifier.ask(ask('What does subtotal do?'));
    if (r1.status !== 'offer') throw new Error();
    p.clarifier.confirm(r1.id);
    await p.clarifier.ask(ask('And what does total do with it?'));
    const draft2 = p.calls[2].user;
    expect(draft2).toMatch(/<protected_answer-[0-9a-f]{12}>\nThe target is src\/pricing\.js, lines 5–5/);
    expect(draft2).toContain('1. Learner: What does subtotal do?\n   Tutor: subtotal adds price times quantity');
    expect(draft2).toMatch(/<learner_question-[0-9a-f]{12}>\nAnd what does total do with it\?\n<\/learner_question-/);
    const judge2 = p.calls[3].user;
    expect(judge2).toContain('Tutor: subtotal adds price times quantity');
    expect(judge2).toMatch(/<draft-[0-9a-f]{12}>/);
  });

  it('boss context: the issue, the file list and only the symbols the learner names; the whole bug is protected', async () => {
    const p = setup([{ level: 1, response: 'checkout records the loan and its due date.' }]);
    await p.clarifier.ask(ask('What does checkout do?', { kind: 'boss', issueId: 'boss-phantom-fine', objective: 'rootCause' }));
    const user = p.calls[0].user;
    expect(user).toContain('Staff are being charged late fees');
    expect(user).toMatch(/<code-[0-9a-f]+ file="src\/loans\.js"[^>]*>\n\s*\d+ \|\s+checkout\(/);
    expect(user).not.toMatch(/<code-[0-9a-f]+ file="src\/policy\.js"/);
    expect(user).toMatch(/<protected_answer-[0-9a-f]+>\nThe bug is at src\/policy\.js lines 7–9/);
    expect(user).toContain('Reference fix');
  });

  it('a boss draft naming the faulty function or file unprompted is refused', async () => {
    const p = setup([{ level: 2, response: 'Due dates come from loanDays, so start there.' }]);
    expect(await p.clarifier.ask(ask('Where do due dates come from?', { kind: 'boss', issueId: 'boss-phantom-fine', objective: 'rootCause' }))).toMatchObject({ status: 'refused' });
  });

  it('the history persists across restarts (so repeated extraction attempts stay cumulative)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'inkling-clarify-'));
    const a = setup([{ level: 0, response: 'A Map keeps keys in insertion order.' }], [], dir);
    await a.clarifier.ask(ask('How does a Map order its keys?'));
    const b = setup([], [], dir);
    expect(b.clarifier.history('js:q:q-shop-click-discount')).toHaveLength(1);
  });

  it('every question type gets a protected answer', async () => {
    const pack = (await import('../../tests/fixtures/content/js/pack.json', { with: { type: 'json' } })).default as { questions: { id: string; type: string }[] };
    for (const q of pack.questions) {
      const p = setup([{ level: 0, response: 'General idea.' }]);
      await p.clarifier.ask(ask('What is this about?', { kind: 'question', id: q.id }));
      const prot = /<protected_answer-[0-9a-f]+>\n([\s\S]*?)\n<\/protected_answer/.exec(p.calls[0].user)?.[1] ?? '';
      expect(prot.length, `${q.id} (${q.type})`).toBeGreaterThan(15);
    }
  });
});

describe('the grading client when the proxy is not there', () => {
  const task = 'free-text' as never;
  const req = { lang: 'js', target: { kind: 'question', id: 'q' }, answer: 'a' } as never;
  it('an HTML fallback page (200) is "unreachable", not a JSON parse error', async () => {
    const { requestGrade } = await import('../../src/lib/grading/llm/client.ts');
    const html = (async () => new Response('<!doctype html><html></html>', { status: 200, headers: { 'content-type': 'text/html' } })) as unknown as typeof fetch;
    const g = await requestGrade(req, task, html);
    expect(g.status).toBe('pending');
    expect(g.reason).toContain("isn't reachable");
  });
  it('a JSON content type with a broken body is pending too', async () => {
    const { requestGrade } = await import('../../src/lib/grading/llm/client.ts');
    const bad = (async () => new Response('{nope', { status: 200, headers: { 'content-type': 'application/json' } })) as unknown as typeof fetch;
    expect((await requestGrade(req, task, bad)).status).toBe('pending');
  });
});
