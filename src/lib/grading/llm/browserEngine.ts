// Runs Inkling's rubric grader and AI tutor directly in the browser using user-configured BYOK providers.
// Shares the exact same task builders, prompts, rubric evaluation and anti-leak guardrails as proxy/.
import type { ContentPack, Language, Repo } from '../../types';
import { createContentLoader, type ContentLoader } from '../../content/loader';
import type {
  Clarification,
  ClarifyRequest,
  ClarifyResponse,
  GradeRequest,
  GradingTask,
  LlmGrading,
  QuotaReport,
} from './types';
import { DEFAULT_TASKS, type LlmConfig, type ProviderConfig } from '../../../../shared/llm/config';
import type { ContentSource } from '../../../../shared/llm/content';
import { sha256Hex } from '../../../../shared/llm/hash';
import { CacheCore, createGraderCore, type LoadedTask } from '../../../../shared/llm/grade';
import { ClarifierCore, siblingQuestions } from '../../../../shared/llm/clarify';
import { RouterCore } from '../../../../shared/llm/router';
import { UsageCore, type JsonStore, type ProviderUsage } from '../../../../shared/llm/usage';
import type { Fetch } from '../../../../shared/llm/providers';
import type { TaskModule } from '../../../../proxy/tasks/types';

import { task as explainFunction } from '../../../../proxy/tasks/explain-function/task';
import { task as explainFile } from '../../../../proxy/tasks/explain-file/task';
import { task as codebaseSummary } from '../../../../proxy/tasks/codebase-summary/task';
import { task as dataFlow } from '../../../../proxy/tasks/data-flow/task';
import { task as bossRootCause } from '../../../../proxy/tasks/boss-root-cause/task';
import { task as bossFixPlan } from '../../../../proxy/tasks/boss-fix-plan/task';
import { task as bossRegressionTest } from '../../../../proxy/tasks/boss-regression-test/task';

import sharedRulesMd from '../../../../proxy/tasks/shared-rules.md?raw';
import explainFunctionMd from '../../../../proxy/tasks/explain-function/system.md?raw';
import explainFileMd from '../../../../proxy/tasks/explain-file/system.md?raw';
import codebaseSummaryMd from '../../../../proxy/tasks/codebase-summary/system.md?raw';
import dataFlowMd from '../../../../proxy/tasks/data-flow/system.md?raw';
import bossRootCauseMd from '../../../../proxy/tasks/boss-root-cause/system.md?raw';
import bossFixPlanMd from '../../../../proxy/tasks/boss-fix-plan/system.md?raw';
import bossRegressionTestMd from '../../../../proxy/tasks/boss-regression-test/system.md?raw';
import clarifyMd from '../../../../proxy/tasks/clarify/system.md?raw';
import clarifyLeakCheckMd from '../../../../proxy/tasks/clarify-leak-check/system.md?raw';

import { byok, entryToProviderConfig, type ByokProviderEntry } from './byok.svelte';

const USAGE_KEY = 'inkling.ai.usage.v1';
const CACHE_KEY = 'inkling.ai.cache.v1';
const CLARIFY_KEY = 'inkling.ai.clarify.v1';

function buildLoadedTask(t: TaskModule, promptMd: string): LoadedTask {
  const system = `${promptMd.trim()}\n\n${sharedRulesMd.trim()}\n`;
  const hash = sha256Hex(system).slice(0, 8);
  return { ...t, system, promptVersion: `${t.id}@${t.version}-${hash}` };
}

const BROWSER_TASKS: Record<GradingTask, LoadedTask> = {
  'explain-function': buildLoadedTask(explainFunction, explainFunctionMd),
  'explain-file': buildLoadedTask(explainFile, explainFileMd),
  'codebase-summary': buildLoadedTask(codebaseSummary, codebaseSummaryMd),
  'data-flow': buildLoadedTask(dataFlow, dataFlowMd),
  'boss-root-cause': buildLoadedTask(bossRootCause, bossRootCauseMd),
  'boss-fix-plan': buildLoadedTask(bossFixPlan, bossFixPlanMd),
  'boss-regression-test': buildLoadedTask(bossRegressionTest, bossRegressionTestMd),
};

const CLARIFY_PROMPTS = {
  clarify: clarifyMd.trim(),
  leakCheck: clarifyLeakCheckMd.trim(),
};

function localJsonStore<T>(key: string): JsonStore<T> | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return {
      load() {
        const raw = window.localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : null;
      },
      save(value: T) {
        window.localStorage.setItem(key, JSON.stringify(value));
      },
    };
  } catch {
    return null;
  }
}

export interface BrowserEngineOptions {
  loader?: ContentLoader;
  entries?: () => ByokProviderEntry[];
  persist?: boolean;
  now?: () => number;
}

export function createBrowserEngine(opts: BrowserEngineOptions = {}) {
  const now = opts.now ?? Date.now;
  const persist = opts.persist ?? true;
  const getEntries = opts.entries ?? (() => byok.readyEntries);
  let loader: ContentLoader | null = opts.loader ?? null;
  const getLoader = () => (loader ??= createContentLoader());

  const usage = new UsageCore(persist ? localJsonStore<Record<string, ProviderUsage>>(USAGE_KEY) : null, now);
  const cache = new CacheCore(persist ? localJsonStore<Record<string, LlmGrading>>(CACHE_KEY) : null);

  // Keep a single ClarifierCore instance per clarify store so pending offers survive until confirm/decline.
  const clarifierStore = persist ? localJsonStore<Record<string, Clarification[]>>(CLARIFY_KEY) : null;
  const loadedPacks = new Map<Language, ContentPack>();
  const loadedRepos = new Map<string, Repo>();

  const syncContent: ContentSource = {
    pack(lang) {
      const p = loadedPacks.get(lang);
      if (!p) throw new Error(`pack ${lang} not loaded`);
      return p;
    },
    repo(lang, id) {
      const r = loadedRepos.get(`${lang}/${id}`);
      if (!r) throw new Error(`repo ${lang}/${id} not loaded`);
      return r;
    },
  };

  function buildRuntime(fetchImpl: Fetch): { config: LlmConfig; router: RouterCore } {
    const entries = getEntries();
    const providers: Record<string, ProviderConfig> = {};
    const keys: Record<string, string> = {};
    const order: string[] = [];
    for (const e of entries) {
      providers[e.id] = entryToProviderConfig(e);
      keys[e.id] = e.key.trim();
      order.push(e.id);
    }
    const config: LlmConfig = {
      router: { maxAttempts: Math.max(1, order.length), order },
      providers,
      tasks: DEFAULT_TASKS,
    };
    const router = new RouterCore(config, (id) => keys[id], usage, fetchImpl, now);
    return { config, router };
  }

  let activeClarifier: ClarifierCore | null = null;
  let lastClarifierFetch: Fetch | null = null;

  async function ensureLoaded(lang: Language, target: GradeRequest['target'] | ClarifyRequest['target'], includeSiblings = false) {
    const l = getLoader();
    const pack = await l.loadPack(lang);
    loadedPacks.set(lang, pack);
    const repoIds = new Set<string>();
    if (target.kind === 'question') {
      const q = pack.questions.find((x) => x.id === target.id);
      if (q?.codeRef) repoIds.add(q.codeRef.repoId);
      if (q && includeSiblings) {
        for (const s of siblingQuestions(pack, q)) {
          if (s.codeRef) repoIds.add(s.codeRef.repoId);
        }
      }
    } else if (target.kind === 'boss') {
      const issue = pack.issues.find((x) => x.id === target.issueId);
      if (issue) repoIds.add(issue.repoId);
    }
    await Promise.all(
      [...repoIds].map(async (id) => {
        if (!loadedRepos.has(`${lang}/${id}`)) {
          loadedRepos.set(`${lang}/${id}`, await l.loadRepo(lang, id));
        }
      }),
    );
  }

  return {
    async grade(req: GradeRequest, fetchImpl: Fetch = fetch): Promise<LlmGrading> {
      await ensureLoaded(req.lang, req.target, false);
      const { router } = buildRuntime(fetchImpl);
      const grader = createGraderCore(syncContent, router, cache, BROWSER_TASKS);
      return grader.grade(req);
    },

    async clarify(req: ClarifyRequest, fetchImpl: Fetch = fetch): Promise<ClarifyResponse> {
      await ensureLoaded(req.lang, req.target, true);
      const { router } = buildRuntime(fetchImpl);
      // Reuse the ClarifierCore history & pending offers while refreshing its router for the latest BYOK config.
      if (!activeClarifier || lastClarifierFetch !== fetchImpl) {
        activeClarifier = new ClarifierCore(syncContent, router, CLARIFY_PROMPTS, clarifierStore, now);
        lastClarifierFetch = fetchImpl;
      } else {
        activeClarifier.setRouter(router);
      }
      return activeClarifier.ask(req);
    },

    confirmClarify(id: string): ClarifyResponse {
      if (!activeClarifier) return { status: 'refused', reason: 'That offer expired. Ask again (nothing was charged).' };
      return activeClarifier.confirm(id);
    },

    declineClarify(id: string) {
      activeClarifier?.decline(id);
    },

    quota(): QuotaReport {
      const { config, router } = buildRuntime(fetch);
      return {
        now: now(),
        providers: config.router.order.map((id) => {
          const p = config.providers[id];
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
      };
    },
  };
}

let singleton: ReturnType<typeof createBrowserEngine> | null = null;
export const browserEngine = () => (singleton ??= createBrowserEngine());
export function resetBrowserEngine() {
  singleton = null;
}
