// The local grading proxy: holds the API keys and forwards grading calls. Listens on 127.0.0.1 only; the app reaches
// it through Vite's /api proxy. Run with `pnpm proxy` (or `pnpm dev`, which starts it next to Vite).
//   POST /api/grade   GradeRequest → LlmGrading
//   GET  /api/quota   QuotaReport (per-provider usage against configured limits)
//   GET  /api/health  { ok, providers with keys }
//   POST /api/clarify          ClarifyRequest → offer (cost shown first), delivered (free), refused or unavailable
//   POST /api/clarify/confirm  { id } → the checked clarification (the learner accepted the cost)
//   POST /api/clarify/decline  { id } → withdraws an offer
//   PUT  /api/progress         snapshot → { id, createdAt, deduped } (the progress backup, proxy/progress.ts)
//   GET  /api/progress/latest  the newest snapshot (204 when there is none)
//   GET  /api/progress/list    [{ id, createdAt, origin, counts }], newest first
//   GET  /api/progress/:id     one snapshot
// Environment: INKLING_PROXY_CONFIG (config file), INKLING_PROXY_PORT, INKLING_PROXY_DATA (usage + cache folder),
// INKLING_PROXY_ENV_FILE (keys file; "none" to skip), INKLING_CONTENT_DIR, INKLING_PROGRESS_DB (backup database,
// default ~/.inkling/progress.sqlite), INKLING_PROGRESS_TEST_RESET=1 (tests only: enables DELETE /api/progress).
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ClarifyRequest, GradeRequest, QuotaReport } from '../src/lib/grading/llm/types.ts';
import { loadConfig, type ProxyConfig } from './config.ts';
import { Content } from './content.ts';
import { BadRequest, Cache, createGrader } from './grade.ts';
import { Clarifier } from './clarify.ts';
import type { Fetch } from './providers.ts';
import { InvalidSnapshot, ProgressStore } from './progress.ts';
import { Router } from './router.ts';
import { Usage } from './usage.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MAX_BODY = 32 * 1024;
const MAX_SNAPSHOT_BODY = 25 * 1024 * 1024;
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

export interface ProxyOptions {
  config: ProxyConfig;
  env: Record<string, string | undefined>;
  dataDir: string | null;
  /** The progress backup database; without it /api/progress answers 503. Opened on first use. */
  progressDb?: string;
  contentDir: string;
  fetch?: Fetch;
  now?: () => number;
}

export function createProxy(o: ProxyOptions) {
  const now = o.now ?? Date.now;
  const usage = new Usage(o.dataDir ? join(o.dataDir, 'usage.json') : null, now);
  const router = new Router(o.config, o.env, usage, o.fetch ?? fetch, now);
  const content = new Content(o.contentDir);
  const grader = createGrader(content, router, new Cache(o.dataDir ? join(o.dataDir, 'cache.json') : null));
  const clarifier = new Clarifier(content, router, o.dataDir ? join(o.dataDir, 'clarify.json') : null, now);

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

  let progressStore: ProgressStore | null = null;
  const progressDb = () => (progressStore ??= new ProgressStore(o.progressDb!, now));

  /** The body as text, or null once it passes `limit` bytes. */
  async function readBody(req: IncomingMessage, limit: number): Promise<string | null> {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req as AsyncIterable<Buffer>) {
      size += chunk.length;
      if (size > limit) return null;
      chunks.push(chunk);
    }
    return Buffer.concat(chunks).toString('utf8');
  }

  async function handleProgress(req: IncomingMessage, url: URL, send: (status: number, body: unknown) => void, res: ServerResponse) {
    if (!o.progressDb) return send(503, { error: 'progress backup not configured' });
    const sub = url.pathname.slice('/api/progress'.length);
    try {
      if (req.method === 'PUT' && sub === '') {
        if (!(req.headers['content-type'] ?? '').startsWith('application/json')) return send(415, { error: 'application/json required' });
        const body = await readBody(req, MAX_SNAPSHOT_BODY);
        if (body === null) return send(413, { error: 'snapshot too large' });
        let parsed: unknown;
        try {
          parsed = JSON.parse(body);
        } catch {
          return send(400, { error: 'invalid JSON' });
        }
        return send(200, progressDb().put(parsed));
      }
      if (req.method === 'DELETE' && sub === '' && o.env.INKLING_PROGRESS_TEST_RESET === '1') {
        progressDb().clear();
        return send(200, { ok: true });
      }
      if (req.method === 'GET' && sub === '/list') return send(200, progressDb().list());
      if (req.method === 'GET' && (sub === '/latest' || /^\/\d+$/.test(sub))) {
        const snap = sub === '/latest' ? progressDb().latest() : progressDb().get(Number(sub.slice(1)));
        if (snap) return send(200, snap);
        if (sub === '/latest') {
          res.writeHead(204, { 'Cache-Control': 'no-store' });
          return void res.end();
        }
      }
      return send(404, { error: 'not found' });
    } catch (e) {
      if (e instanceof InvalidSnapshot) return send(400, { error: e.message });
      console.error('[proxy] progress request failed:', e instanceof Error ? e.message : e);
      return send(500, { error: 'request failed' });
    }
  }

  async function handle(req: IncomingMessage, res: ServerResponse) {
    const send = (status: number, body: unknown) => {
      if (res.writableEnded) return;
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(body));
    };
    try {
      // Only local callers (blocks DNS-rebinding pages that point a foreign name at 127.0.0.1).
      const host = (req.headers.host ?? '').replace(/:\d+$/, '');
      if (!LOCAL_HOSTS.has(host)) return send(403, { error: 'local requests only' });
      if (req.headers.origin) {
        let originHost = '';
        try {
          originHost = new URL(req.headers.origin).hostname;
        } catch {
          return send(403, { error: 'local requests only' });
        }
        if (!LOCAL_HOSTS.has(originHost)) return send(403, { error: 'local requests only' });
      }
      let url: URL;
      try {
        url = new URL(req.url ?? '/', 'http://local');
      } catch {
        return send(400, { error: 'invalid URL' });
      }
      if (req.method === 'GET' && url.pathname === '/api/health')
        return send(200, { ok: true, providers: o.config.router.order.filter((id) => router.hasKey(id)) });
      if (req.method === 'GET' && url.pathname === '/api/quota') return send(200, quota());
      if (url.pathname === '/api/progress' || url.pathname.startsWith('/api/progress/')) return await handleProgress(req, url, send, res);
      const POSTS = ['/api/grade', '/api/clarify', '/api/clarify/confirm', '/api/clarify/decline'];
      if (req.method === 'POST' && POSTS.includes(url.pathname)) {
        // JSON only: a cross-site form can't send it without a CORS preflight, which this server never approves.
        if (!(req.headers['content-type'] ?? '').startsWith('application/json')) return send(415, { error: 'application/json required' });
        const body = await readBody(req, MAX_BODY);
        if (body === null) return send(413, { error: 'request too large' });
        let parsed: unknown;
        try {
          parsed = JSON.parse(body);
        } catch {
          return send(400, { error: 'invalid JSON' });
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return send(400, { error: 'JSON object required' });
        const obj = parsed as Record<string, unknown>;
        try {
          if (url.pathname === '/api/grade') return send(200, await grader.grade(obj as unknown as GradeRequest));
          if (url.pathname === '/api/clarify') return send(200, await clarifier.ask(obj as unknown as ClarifyRequest));
          if (url.pathname === '/api/clarify/confirm') return send(200, clarifier.confirm(obj.id));
          clarifier.decline(obj.id);
          return send(200, { ok: true });
        } catch (e) {
          if (e instanceof BadRequest) return send(400, { error: e.message });
          // Never echo internals (could include provider replies); log a short line locally.
          console.error('[proxy] request failed:', e instanceof Error ? e.message : e);
          return send(500, { error: 'request failed' });
        }
      }
      send(404, { error: 'not found' });
    } catch (e) {
      console.error('[proxy] unhandled request error:', e instanceof Error ? e.message : e);
      send(500, { error: 'request failed' });
    }
  }

  return {
    quota,
    grader,
    clarifier,
    listen(port: number, hostname = '127.0.0.1'): Promise<Server> {
      const server = createServer((req, res) => {
        handle(req, res).catch((e) => {
          console.error('[proxy] fatal request error:', e instanceof Error ? e.message : e);
          if (!res.writableEnded) {
            res.writeHead(500, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
            res.end(JSON.stringify({ error: 'request failed' }));
          }
        });
      });
      server.once('close', () => progressStore?.close());
      return new Promise((ok, fail) => {
        server.once('error', fail);
        server.listen(port, hostname, () => ok(server));
      });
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
    progressDb: process.env.INKLING_PROGRESS_DB ?? join(homedir(), '.inkling', 'progress.sqlite'),
    contentDir: process.env.INKLING_CONTENT_DIR ?? join(root, 'public', 'content'),
  });
  let server: Server;
  try {
    server = await proxy.listen(port);
  } catch (e) {
    // Another program on the port would answer the app's /api calls instead of this proxy (grading then fails).
    if ((e as NodeJS.ErrnoException).code === 'EADDRINUSE') {
      console.error(
        `[proxy] port ${port} is already used by another program, so grading can't start. Stop that program ` +
          `(lsof -nP -iTCP:${port} -sTCP:LISTEN shows it) or run with INKLING_PROXY_PORT=<free port> and INKLING_PROXY_URL=http://127.0.0.1:<that port>.`,
      );
      process.exit(1);
    }
    throw e;
  }
  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  const ready = config.router.order.filter((id) => {
    const p = config.providers[id];
    return p.auth === 'none' || !!(p.keyEnv && process.env[p.keyEnv]?.trim());
  });
  // Names only, never key values.
  console.log(`[proxy] grading proxy on http://127.0.0.1:${port} · providers with keys: ${ready.join(', ') || 'none'}`);
}
