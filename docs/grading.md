# Grading and hints

The public site supports automatic checks without a provider key. It stores written answers without grading them. For local grading, set a key listed in [the proxy configuration](../proxy/config.json) and start `pnpm dev`. Keep credentials in the local environment or the ignored proxy environment file.

## Follow an answer

| Step | Responsibility |
| --- | --- |
| [Browser graders](../src/lib/grading/graders.ts) | Compare supported answers to the expected choice, value or location. |
| [Task registry](../proxy/tasks/index.ts) | Select the task, its system instructions and shared rules. The prompt hash forms part of its version. |
| [Grader](../proxy/grade.ts) | Resolve the target, check answer length, select the relevant source context and look for cached feedback. |
| [Router](../proxy/router.ts) | Choose a configured provider within its limits and try alternatives on eligible failures. |
| [Evaluation](../proxy/evaluate.ts) | Validate the reply and calculate the score from rubric evidence. |

A provider sees the learner’s written answer and the relevant context sent by the proxy. Treat both as untrusted data. Keep the input small and avoid logging keys, answers or complete provider replies.

## Quotas and failures

The [usage ledger](../proxy/usage.ts) reserves the estimated input and reply tokens before sending a request. When a response arrives it reconciles that reservation against reported usage. A call spanning the provider’s midnight belongs to its starting day.

If every provider is unavailable, the answer can remain pending. The hosted build does not start the retry loop. A regrade excludes the original provider.

## Changing a rubric

Edit the relevant task under [proxy/tasks](../proxy/tasks), including its context builder and system text where applicable. Check one strong answer, one incomplete answer and one answer that tries to direct the grader. Exercise malformed replies, overlapping calls, cache reuse and fallback with the [mocked proxy tests](../tests/unit/proxy.test.ts).

```sh
pnpm exec vitest run tests/unit/proxy.test.ts tests/unit/clarify.test.ts
```
