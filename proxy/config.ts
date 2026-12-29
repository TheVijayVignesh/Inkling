// Loads and checks proxy/config.json (or the file named by INKLING_PROXY_CONFIG). Models and limits live there.
import { readFileSync } from 'node:fs';
import type { CallTask, LlmConfig, ProviderConfig, StructuredMode, TaskConfig } from '../shared/llm/config.ts';

export type { CallTask, LlmConfig, ProviderConfig, StructuredMode, TaskConfig };

export interface ProxyConfig extends LlmConfig {
  port: number;
}

export function loadConfig(path: string): ProxyConfig {
  const c = JSON.parse(readFileSync(path, 'utf8')) as ProxyConfig;
  const problems: string[] = [];
  if (!Number.isInteger(c.port)) problems.push('port must be an integer');
  if (!(c.router?.maxAttempts >= 1)) problems.push('router.maxAttempts must be >= 1');
  for (const id of c.router?.order ?? []) {
    const p = c.providers?.[id];
    if (!p) problems.push(`router.order names unknown provider ${id}`);
    else if (!p.baseUrl || !p.model || (p.auth !== 'none' && !p.keyEnv)) {
      problems.push(`provider ${id} needs baseUrl, model, and keyEnv (unless auth is "none")`);
    }
  }
  if (problems.length) throw new Error(`proxy config ${path}: ${problems.join('; ')}`);
  return c;
}
