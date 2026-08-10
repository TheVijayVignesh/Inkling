// A fake OpenAI-compatible provider for e2e tests: the real proxy talks to it instead of Groq, NVIDIA NIM, Gemini and
// OpenRouter, so browser tests exercise the whole chain without keys or quota. Behaviour is scripted by markers in
// the learner's answer:
//   +id / ~id         rubric item `id` is full / partial; the sentence holding the marker is the evidence
//   [all]             every rubric item full, the first sentence as evidence
//   [low]             confidence "low" (held for review)        [low-twice]  every provider is unsure
//   [disagree]        the first provider gives full marks, any later one gives nothing
//   [fail:a,b]        those providers answer 429                [down]       every provider answers 503
//   [err:a,b]         those providers answer 503 (no cool-down, unlike a 429)
//   [garbage:a]       that provider replies with text that isn't JSON
//   [slow]            the reply takes 1.5 s (to see "Grading…")
// Clarifications (schema "clarification", then "leak_check"), scripted by markers in the learner's question:
//   [lvl:N]           the tutor's draft is level N (default 0: free)      [seek]  the tutor flags it as answer-seeking
//   [leakline]        the draft names line 5 (the code check must catch it)
//   [judge:narrows] / [judge:reveals]   the leak check's verdict (default safe)
//   [offtopic]        the tutor says it's off topic        [judge:offtopic]  the leak check says it's off topic
// GET /calls → requests per provider; POST /reset clears them. Port: MOCK_PROVIDER_PORT (8790).
import { createServer } from 'node:http';

const port = Number(process.env.MOCK_PROVIDER_PORT ?? 8790);
let calls = {};
const seen = new Map();

const answerOf = (text) => /<learner_answer-[0-9a-f]+>\n([\s\S]*)\n<\/learner_answer-[0-9a-f]+>/.exec(text)?.[1] ?? '';
const rubricOf = (text) => [...(/<rubric-[0-9a-f]+>\n([\s\S]*?)\n<\/rubric-/.exec(text)?.[1] ?? '').matchAll(/^- \[([^\]]+)\]/gm)].map((m) => m[1]);
const sentences = (a) => a.split(/(?<=[.!?])\s+/).filter(Boolean);
const list = (a, tag) => (new RegExp(`\\[${tag}:([a-z,]+)\\]`).exec(a)?.[1] ?? '').split(',').filter(Boolean);

function grade(provider, answer, ids) {
  const all = answer.includes('[all]');
  const disagreeLater = answer.includes('[disagree]') && provider !== 'groq';
  const items = ids.map((id) => {
    if (disagreeLater) return { id, level: 'missing', evidence: [] };
    const s = sentences(answer);
    if (all) return { id, level: 'full', evidence: [s[0]] };
    const full = s.find((x) => x.includes(`+${id}`));
    if (full) return { id, level: 'full', evidence: [full] };
    const part = s.find((x) => x.includes(`~${id}`));
    if (part) return { id, level: 'partial', evidence: [part] };
    return { id, level: 'missing', evidence: [] };
  });
  const low = answer.includes('[low-twice]') || (answer.includes('[low]') && provider === 'groq');
  return { items, errors: [], injection: false, confidence: low ? 'low' : 'high', notes: 'Mock grader note.' };
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'GET' && url.pathname === '/calls') return res.end(JSON.stringify(calls));
  if (req.method === 'GET' && url.pathname === '/health') return res.end('ok');
  if (req.method === 'POST' && url.pathname === '/reset') {
    calls = {};
    return res.end('{}');
  }
  const provider = url.pathname.split('/')[1];
  let body = '';
  for await (const c of req) body += c;
  calls[provider] = (calls[provider] ?? 0) + 1;
  const { messages, response_format } = JSON.parse(body);
  const user = messages.find((m) => m.role === 'user')?.content ?? '';
  const schema = response_format?.json_schema?.name;
  if (schema === 'clarification' || schema === 'leak_check') {
    const q = /<learner_question-[0-9a-f]+>\n([\s\S]*?)\n<\/learner_question-/.exec(user)?.[1] ?? '';
    const level = Number(/\[lvl:(\d)\]/.exec(q)?.[1] ?? 0);
    const out =
      schema === 'clarification'
        ? {
            onTopic: !q.includes('[offtopic]'),
            answerSeeking: q.includes('[seek]'),
            level,
            response: q.includes('[seek]')
              ? 'Try asking what the code measures instead.'
              : q.includes('[leakline]')
                ? 'Look at line 5 closely.'
                : `Mock tutor: a level ${level} explanation for your question.`,
            summary: `Mock help, level ${level}`,
          }
        : { onTopic: !q.includes('[judge:offtopic]'), verdict: /\[judge:(narrows|reveals)\]/.exec(q)?.[1] ?? 'safe', reason: 'mock' };
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(out) } }], usage: { total_tokens: 300 } }));
  }
  const answer = answerOf(user);
  if (answer.includes('[slow]')) await new Promise((r) => setTimeout(r, 1500));
  seen.set(answer, (seen.get(answer) ?? 0) + 1);
  const downFor = Number(/\[down:(\d+)\]/.exec(answer)?.[1] ?? 0);
  if (answer.includes('[down]') || seen.get(answer) <= downFor) return res.writeHead(503).end('{"error":"down"}');
  if (list(answer, 'err').includes(provider)) return res.writeHead(503).end('{"error":"unavailable"}');
  if (list(answer, 'fail').includes(provider)) return res.writeHead(429, { 'retry-after': '1' }).end('{"error":"rate"}');
  const content = list(answer, 'garbage').includes(provider) ? 'Sure! Here is my grade: great job' : JSON.stringify(grade(provider, answer, rubricOf(user)));
  res.writeHead(200, { 'content-type': 'application/json', 'x-ratelimit-remaining-requests': '999' });
  res.end(JSON.stringify({ choices: [{ message: { content } }], usage: { total_tokens: 640 } }));
}).listen(port, '127.0.0.1');
