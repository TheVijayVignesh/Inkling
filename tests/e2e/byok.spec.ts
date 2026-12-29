// End-to-end tests for Browser BYOK setup: Settings UI, connection test, AI Tutor & written-answer grading running
// 100% client-side with zero /api calls, Anthropic direct-browser adapter, keyless Ollama local preset, storage scope
// switching, OpenRouter OAuth PKCE callback, and contrast in light and dark modes.
import { expect, test, type Page } from '@playwright/test';
import { lowContrast } from './contrast';

const LESSON = '/#/lesson?id=lesson-js-closures';

async function openSettings(page: Page) {
  await page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
}

test('browser BYOK: test connection, AI tutor, written grading, reload persistence, and zero /api calls', async ({ page }) => {
  const apiCalls: string[] = [];
  await page.route('**/api/**', (route) => {
    apiCalls.push(route.request().url());
    return route.continue();
  });

  // Mock a CORS-enabled OpenAI-compatible provider directly in the browser.
  const providerBodies: Record<string, unknown>[] = [];
  await page.route('https://byok.example/v1/chat/completions', async (route) => {
    const req = route.request();
    const auth = req.headers()['authorization'] ?? '';
    const body = JSON.parse(req.postData() ?? '{}') as Record<string, unknown>;
    providerBodies.push(body);
    if (auth !== 'Bearer sk-good-key') {
      return route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: 'invalid key' }) });
    }
    const schemaName = (body.response_format as { json_schema?: { name?: string } } | undefined)?.json_schema?.name;
    if (schemaName === 'ping') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ choices: [{ message: { content: JSON.stringify({ ok: true }) } }], usage: { total_tokens: 20 } }),
      });
    }
    if (schemaName === 'clarification') {
      const user = (body.messages as { role: string; content: string }[])[1].content;
      const paid = user.includes('specific helper');
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  onTopic: true,
                  answerSeeking: false,
                  level: paid ? 2 : 0,
                  response: paid ? 'BYOK tutor: trace how each returned method reads the shared outer variable.' : 'BYOK tutor: a closure keeps access to variables from its enclosing function scope.',
                  summary: paid ? 'How the methods share state' : 'What closures are',
                }),
              },
            },
          ],
          usage: { total_tokens: 220 },
        }),
      });
    }
    if (schemaName === 'leak_check') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ onTopic: true, verdict: 'safe', reason: 'ok' }) } }],
          usage: { total_tokens: 110 },
        }),
      });
    }
    // Rubric grade
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                items: [
                  { id: 'shape', level: 'full', evidence: ['returns an object with two methods'] },
                  { id: 'closure', level: 'full', evidence: ['Both methods close over count'] },
                  { id: 'methods', level: 'full', evidence: ['increment adds one and reset restores start'] },
                  { id: 'independent', level: 'full', evidence: ['Each call creates an independent counter'] },
                ],
                errors: [],
                injection: false,
                confidence: 'high',
                notes: 'Great explanation.',
              }),
            },
          },
        ],
        usage: { total_tokens: 350 },
      }),
    });
  });

  await page.goto(LESSON);
  await openSettings(page);
  const dialog = page.getByRole('dialog');
  await dialog.getByTestId('add-preset-custom').click();
  await dialog.getByTestId('byok-url-custom').fill('https://byok.example/v1');
  await dialog.getByTestId('byok-model-custom').fill('custom-tutor-1');
  await dialog.getByTestId('byok-key-custom').fill('sk-wrong-key');

  // Bad key fails cleanly in the connection test.
  await dialog.getByTestId('byok-test-custom').click();
  await expect(dialog.getByTestId('byok-test-result-custom')).toContainText('Authentication failed (HTTP 401)');

  // Fix key → connection test succeeds.
  await dialog.getByTestId('byok-key-custom').fill('sk-good-key');
  await dialog.getByTestId('byok-test-custom').click();
  await expect(dialog.getByTestId('byok-test-result-custom')).toContainText('Connected in');

  // Light mode contrast check while Settings AI setup is open.
  expect(await lowContrast(page)).toEqual([]);

  await dialog.getByTestId('settings-x').click();
  apiCalls.length = 0;

  // 1. Free conceptual clarification runs 100% client-side.
  const mcq = page.getByTestId('check-q-closures-mcq');
  const box = mcq.getByTestId('ask-clarify');
  await box.getByRole('button', { name: 'Ask the tutor a question…' }).click();
  await box.getByLabel('Ask about a concept, or what some code does').fill('What is a closure in general?');
  await box.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(box.getByTestId('clarify-message')).toHaveText('Free: a conceptual clarification.');
  await expect(box).toContainText('BYOK tutor: a closure keeps access to variables');

  // 2. Paid clarification shows offer first, then delivers on confirm.
  await box.getByLabel('Ask about a concept, or what some code does').fill('How does the specific helper share count?');
  await box.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(box.getByTestId('clarify-offer')).toContainText('How the methods share state');
  await box.getByRole('button', { name: /^Show it \(½ hint\)$/ }).click();
  await expect(box).toContainText('BYOK tutor: trace how each returned method');

  // 3. Written-answer rubric grading runs 100% client-side and awards XP.
  const explain = page.getByTestId('check-q-closures-explain');
  await explain
    .getByLabel('Your explanation')
    .fill('makeCounter returns an object with two methods. Both methods close over count. increment adds one and reset restores start. Each call creates an independent counter.');
  await explain.getByRole('button', { name: 'Submit for grading' }).click();
  await expect(explain.getByTestId('grade-detail')).toHaveAttribute('data-status', 'final');
  await expect(explain.getByTestId('verdict')).toContainText('Correct!');
  await expect(explain.getByTestId('grade-detail')).toContainText('Graded by Custom endpoint · custom-tutor-1');

  // Assert zero /api/grade or /api/clarify calls were made!
  expect(apiCalls.filter((u) => u.includes('/api/grade') || u.includes('/api/clarify'))).toEqual([]);

  // Reload: BYOK config persists in localStorage and stays active.
  await page.reload();
  await openSettings(page);
  await expect(page.getByRole('dialog').getByTestId('byok-entry-custom')).toBeVisible();
  await expect(page.getByRole('dialog').getByTestId('quota-custom')).toBeVisible();

  // Switch to "This tab only" (sessionStorage) → localStorage no longer stores keys.
  await page.getByRole('dialog').getByText('This tab only').click();
  const inLocal = await page.evaluate(() => localStorage.getItem('inkling.ai.providers.v1'));
  const inSession = await page.evaluate(() => sessionStorage.getItem('inkling.ai.providers.v1'));
  expect(inLocal).toBeNull();
  expect(inSession).toContain('sk-good-key');

  // Dark mode contrast check on the Settings AI dialog.
  await page.getByRole('dialog').getByText('Dark', { exact: true }).click();
  expect(await lowContrast(page)).toEqual([]);

  // Clear all keys wipes both storages.
  await page.getByRole('dialog').getByTestId('byok-clear-all').click();
  expect(await page.evaluate(() => sessionStorage.getItem('inkling.ai.providers.v1'))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('inkling.ai.providers.v1'))).toBeNull();
});

test('browser BYOK supports Anthropic Messages API and keyless Ollama local preset', async ({ page }) => {
  let anthropicHeaderSeen = false;
  let ollamaAuthHeader: string | undefined = 'unset';

  await page.route('https://api.anthropic.com/v1/messages', async (route) => {
    const h = route.request().headers();
    anthropicHeaderSeen = h['x-api-key'] === 'sk-ant-demo' && h['anthropic-dangerous-direct-browser-access'] === 'true';
    const body = JSON.parse(route.request().postData() ?? '{}');
    const name = body.tool_choice?.name;
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        content: [{ type: 'tool_use', id: 't1', name, input: { ok: true } }],
        usage: { input_tokens: 10, output_tokens: 5 },
      }),
    });
  });

  await page.route('http://localhost:11434/v1/chat/completions', async (route) => {
    ollamaAuthHeader = route.request().headers()['authorization'];
    const body = JSON.parse(route.request().postData() ?? '{}');
    // Simulate Ollama rejecting strict json_schema (400) then succeeding on json_object!
    if (body.response_format?.type === 'json_schema') {
      return route.fulfill({ status: 400, contentType: 'application/json', body: '{"error":"unsupported"}' });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }], usage: { total_tokens: 12 } }),
    });
  });

  await page.goto(LESSON);
  await openSettings(page);
  const dialog = page.getByRole('dialog');

  // Anthropic preset
  await dialog.getByTestId('add-preset-anthropic').click();
  await dialog.getByTestId('byok-key-anthropic').fill('sk-ant-demo');
  await dialog.getByTestId('byok-test-anthropic').click();
  await expect(dialog.getByTestId('byok-test-result-anthropic')).toContainText('Connected in');
  expect(anthropicHeaderSeen).toBe(true);

  // Ollama keyless preset (auto-downgrades from json_schema to json_object)
  await dialog.getByTestId('add-preset-ollama').click();
  await dialog.getByTestId('byok-test-ollama').click();
  await expect(dialog.getByTestId('byok-test-result-ollama')).toContainText('Connected in');
  await expect(dialog.getByTestId('byok-test-result-ollama')).toContainText('JSON mode');
  expect(ollamaAuthHeader).toBeUndefined();
});

test('OpenRouter OAuth PKCE callback exchanges code, stores key, cleans URL, and opens Settings', async ({ page }) => {
  await page.route('https://openrouter.ai/api/v1/auth/keys', async (route) => {
    const body = JSON.parse(route.request().postData() ?? '{}');
    if (body.code === 'or-test-code' && body.code_verifier === 'verifier-xyz') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ key: 'sk-or-v1-oauth-key' }) });
    }
    return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'bad verifier' }) });
  });

  await page.goto(LESSON);
  await page.evaluate(() => {
    sessionStorage.setItem('inkling.ai.openrouter.pkce', JSON.stringify({ verifier: 'verifier-xyz', returnHash: '#/lesson?id=lesson-js-closures', ts: Date.now() }));
  });
  await page.goto('/?code=or-test-code#/lesson?id=lesson-js-closures');

  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog').getByTestId('oauth-notice')).toContainText('Connected to OpenRouter!');
  await expect(page.getByRole('dialog').getByTestId('byok-entry-openrouter')).toBeVisible();
  expect(new URL(page.url()).searchParams.get('code')).toBeNull();
  const stored = await page.evaluate(() => localStorage.getItem('inkling.ai.providers.v1'));
  expect(stored).toContain('sk-or-v1-oauth-key');
});
