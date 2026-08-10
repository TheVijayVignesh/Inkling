// The local grading proxy: holds the API keys and forwards grading calls. Listens on 127.0.0.1 only; the app reaches
// it through Vite's /api proxy. Run with `pnpm proxy` (or `pnpm dev`, which starts it next to Vite).
//   POST /api/grade   GradeRequest → LlmGrading
//   GET  /api/quota   QuotaReport (per-provider usage against configured limits)
//   GET  /api/health  { ok, providers with keys }
// Environment: INKLING_PROXY_CONFIG (config file), INKLING_PROXY_PORT, INKLING_PROXY_DATA (usage + cache folder),
// INKLING_PROXY_ENV_FILE (keys file; "none" to skip), INKLING_CONTENT_DIR.
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { GradeRequest, QuotaReport } from '../src/lib/grading/llm/types.ts';
import { loadConfig, type ProxyConfig } from './config.ts';
import { Content } from './content.ts';
import { BadRequest, Cache, createGrader } from './grade.ts';
import type { Fetch } from './providers.ts';
import { Router } from './router.ts';
import { Usage } from './usage.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MAX_BODY = 32 * 1024;
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

export interface ProxyOptions {
  config: ProxyConfig;
  env: Record<string, string | undefined>;
  dataDir: string | null;
  contentDir: string;
  fetch?: Fetch;
  now?: () => number;
}

export function createProxy(o: ProxyOptions) {
  const now = o.now ?? Date.now;
  const usage = new Usage(o.dataDir ? join(o.dataDir, 'usage.json') : null, now);
  const router = new Router(o.config, o.env, usage, o.fetch ?? fetch, now);
  const grader = createGrader(new Content(o.contentDir), router, new Cache(o.dataDir ? join(o.dataDir, 'cache.json') : null));

  const quota = (): QuotaReport => ({
    now: now(),
    providers: o.config.router.order.map((id) => {
      const p = o.config.providers[id];
      const u = usage.get(id, p.dayResetTz);
      return {
        id,
        name: p.name,
        model: p.model,
        hasKey: router.hasKey(id),
        limits: p.limits,
        used: usage.totals(id, p.dayResetTz),
        dayResetTz: p.dayResetTz,
        live: u.live,
        blockedUntil: u.blockedUntil && u.blockedUntil > now() ? u.blockedUntil : undefined,
        lastError: u.lastError,
      };
    }),
  });

  async function handle(req: IncomingMessage, res: ServerResponse) {
    const send = (status: number, body: unknown) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(body));
    };
    // Only local callers (blocks DNS-rebinding pages that point a foreign name at 127.0.0.1).
    const host = (req.headers.host ?? '').replace(/:\d+$/, '');
    if (!LOCAL_HOSTS.has(host)) return send(403, { error: 'local requests only' });
    const url = new URL(req.url ?? '/', 'http://local');
    if (req.method === 'GET' && url.pathname === '/api/health')
      return send(200, { ok: true, providers: o.config.router.order.filter((id) => router.hasKey(id)) });
    if (req.method === 'GET' && url.pathname === '/api/quota') return send(200, quota());
    if (req.method === 'POST' && url.pathname === '/api/grade') {
      // JSON only: a cross-site form can't send it without a CORS preflight, which this server never approves.
      if (!(req.headers['content-type'] ?? '').startsWith('application/json')) return send(415, { error: 'application/json required' });
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > MAX_BODY) return send(413, { error: 'request too large' });
      }
      let parsed: GradeRequest;
      try {
        parsed = JSON.parse(body);
      } catch {
        return send(400, { error: 'invalid JSON' });
      }
      try {
        return send(200, await grader.grade(parsed));
      } catch (e) {
        if (e instanceof BadRequest) return send(400, { error: e.message });
        // Never echo internals (could include provider replies); log a short line locally.
        console.error('[proxy] grade failed:', e instanceof Error ? e.message : e);
        return send(500, { error: 'grading failed' });
      }
    }
    send(404, { error: 'not found' });
  }

  return {
    quota,
    grader,
    listen(port: number, hostname = '127.0.0.1'): Promise<Server> {
      const server = createServer((req, res) => void handle(req, res));
      return new Promise((ok) => server.listen(port, hostname, () => ok(server)));
    },
  };
}

// Started directly: `node proxy/server.ts`.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const envFile = process.env.INKLING_PROXY_ENV_FILE ?? join(root, 'proxy', '.env');
  if (envFile !== 'none' && existsSync(envFile)) process.loadEnvFile(envFile);
  const config = loadConfig(process.env.INKLING_PROXY_CONFIG ?? join(root, 'proxy', 'config.json'));
  const port = Number(process.env.INKLING_PROXY_PORT ?? config.port);
  const proxy = createProxy({
    config,
    env: process.env,
    dataDir: process.env.INKLING_PROXY_DATA ?? join(root, 'proxy', '.data'),
    contentDir: process.env.INKLING_CONTENT_DIR ?? join(root, 'public', 'content'),
  });
  await proxy.listen(port);
  const ready = config.router.order.filter((id) => !!process.env[config.providers[id].keyEnv]?.trim());
  // Names only, never key values.
  console.log(`[proxy] grading proxy on http://127.0.0.1:${port} · providers with keys: ${ready.join(', ') || 'none'}`);
}
