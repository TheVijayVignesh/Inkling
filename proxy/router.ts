// Node proxy provider router: reads keys from env (or skips auth when provider.auth === 'none').
import type { ProxyConfig } from './config.ts';
import type { Fetch } from './providers.ts';
import type { Usage } from './usage.ts';
import { estimateTokens, RouterCore, type Attempt, type RouteInput, type RouteResult } from '../shared/llm/router.ts';

export { estimateTokens, type Attempt, type RouteInput, type RouteResult };

export class Router extends RouterCore {
  constructor(config: ProxyConfig, env: Record<string, string | undefined>, usage: Usage, fetchImpl: Fetch, now: () => number = Date.now) {
    super(
      config,
      (id) => {
        const keyEnv = config.providers[id]?.keyEnv;
        return keyEnv ? env[keyEnv] : undefined;
      },
      usage,
      fetchImpl,
      now,
    );
  }
}
