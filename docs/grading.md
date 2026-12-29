# Grading and hints

Automatic checks work without any provider key. For the **AI Tutor** and **written-answer rubric grading**, learners can either:

1. **Bring Your Own Key (BYOK) in the browser** — open **Settings → AI Tutor & Grading** (works on both the hosted static site and local dev). Supports 1-click OpenRouter OAuth PKCE, Gemini, Groq, OpenAI, Anthropic (Claude), local Ollama / LM Studio (no key required), and any custom OpenAI-compatible endpoint. Keys stay in `localStorage` (or tab-only `sessionStorage`) and go directly from the browser to the provider.
2. **Use the local Node proxy** — set keys listed in [the proxy configuration](../proxy/config.json) in `proxy/.env` or the shell environment and run `pnpm dev`. This also supports providers that do not allow browser CORS (such as NVIDIA NIM) and keyless local servers (`"auth": "none"`).

## Follow an answer

Both browser BYOK and the local proxy run the same shared core under [shared/llm](../shared/llm):

| Step | Responsibility |
| --- | --- |
| [Browser graders](../src/lib/grading/graders.ts) | Compare supported answers to the expected choice, value or location. |
| [Task registry](../proxy/tasks/index.ts) | Select the task, its system instructions and shared rules. The prompt hash forms part of its version. |
| [Grader](../shared/llm/grade.ts) | Resolve the target, check answer length, select the relevant source context and look for cached feedback. |
| [Router & adapters](../shared/llm/router.ts) | Choose a configured provider within its limits, speak OpenAI-compatible or Anthropic Messages API (with automatic structured-output fallback), and try alternatives on eligible failures. |
| [Evaluation](../shared/llm/evaluate.ts) | Validate the reply and calculate the score from rubric evidence. |
| [Tutor](../shared/llm/clarify.ts) | Draft a clarification and run code-side + LLM leak checks so the answer is never revealed. |

A provider sees the learner’s written answer and the relevant context sent by the proxy. Treat both as untrusted data. Keep the input small and avoid logging keys, answers or complete provider replies.

## Quotas and failures

The [usage ledger](../proxy/usage.ts) reserves the estimated input and reply tokens before sending a request. When a response arrives it reconciles that reservation against reported usage. A call spanning the provider’s midnight belongs to its starting day.

If every provider is unavailable, the answer can remain pending. The hosted build does not start the retry loop. A regrade excludes the original provider.

## Changing a rubric

Edit the relevant task under [proxy/tasks](../proxy/tasks), including its context builder and system text where applicable. Check one strong answer, one incomplete answer and one answer that tries to direct the grader. Exercise malformed replies, overlapping calls, cache reuse and fallback with the [mocked proxy tests](../tests/unit/proxy.test.ts).

```sh
pnpm exec vitest run tests/unit/proxy.test.ts tests/unit/clarify.test.ts
```
