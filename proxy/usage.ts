// Per-provider usage: requests and tokens in the last minute and the provider's current day, plus what the provider
// told us live (rate-limit headers, 429s). Persisted to a JSON file so restarts don't forget today's usage.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { LimitSet } from '../src/lib/grading/llm/types.ts';

interface Entry {
  ts: number;
  tokens: number;
}
export interface ProviderUsage {
  /** Requests (with their tokens) in the last 60 s. */
  minute: Entry[];
  day: { key: string; requests: number; tokens: number };
  live?: { remainingRequests?: number; remainingTokens?: number; at: number };
  blockedUntil?: number;
  lastError?: { at: number; kind: string; message: string };
}

const MINUTE = 60_000;

/** The calendar day in a time zone, e.g. "2026-10-13". */
export const dayKey = (now: number, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date(now));

export class Usage {
  private data: Record<string, ProviderUsage> = {};

  private file: string | null;
  private now: () => number;

  constructor(file: string | null, now: () => number = Date.now) {
    this.file = file;
    this.now = now;
    if (file) {
      try {
        this.data = JSON.parse(readFileSync(file, 'utf8'));
      } catch {
        this.data = {};
      }
    }
  }

  /** Current usage, with the minute window trimmed and the day rolled over in the provider's zone. */
  get(id: string, tz: string): ProviderUsage {
    const now = this.now();
    const u = (this.data[id] ??= { minute: [], day: { key: dayKey(now, tz), requests: 0, tokens: 0 } });
    u.minute = u.minute.filter((e) => now - e.ts < MINUTE);
    const key = dayKey(now, tz);
    if (u.day.key !== key) u.day = { key, requests: 0, tokens: 0 };
    return u;
  }

  totals(id: string, tz: string) {
    const u = this.get(id, tz);
    return { rpm: u.minute.length, rpd: u.day.requests, tpm: u.minute.reduce((t, e) => t + e.tokens, 0), tpd: u.day.tokens };
  }

  /**
   * Which configured limit a request of about `tokens` would break, or null. Live signals count too: a block set by a
   * 429 or a header saying nothing is left.
   */
  wouldExceed(id: string, tz: string, limits: LimitSet, tokens: number): string | null {
    const u = this.get(id, tz);
    const t = this.totals(id, tz);
    if (u.blockedUntil && u.blockedUntil > this.now()) return 'cooling down after a rate limit';
    if (limits.rpm !== undefined && t.rpm + 1 > limits.rpm) return 'requests per minute';
    if (limits.rpd !== undefined && t.rpd + 1 > limits.rpd) return 'requests per day';
    if (limits.tpm !== undefined && t.tpm + tokens > limits.tpm) return 'tokens per minute';
    if (limits.tpd !== undefined && t.tpd + tokens > limits.tpd) return 'tokens per day';
    return null;
  }

  /** A request was sent (it counts even if it fails: failed requests can still use quota). */
  begin(id: string, tz: string, estimate: number): Entry {
    const u = this.get(id, tz);
    const e = { ts: this.now(), tokens: estimate };
    u.day.tokens += estimate;
    u.minute.push(e);
    u.day.requests++;
    this.save();
    return e;
  }

  /** Tokens the provider reported for a request (or our estimate when it reported none). */
  settle(id: string, tz: string, entry: Entry, tokens: number) {
    const u = this.get(id, tz);
    // A request spanning midnight belongs to the day it began.
    if (u.day.key === dayKey(entry.ts, tz)) u.day.tokens += tokens - entry.tokens;
    entry.tokens = tokens;
    this.save();
  }

  live(id: string, tz: string, live: ProviderUsage['live']) {
    this.get(id, tz).live = live;
    this.save();
  }

  block(id: string, tz: string, until: number) {
    const u = this.get(id, tz);
    u.blockedUntil = Math.max(u.blockedUntil ?? 0, until);
    this.save();
  }

  error(id: string, tz: string, kind: string, message: string) {
    this.get(id, tz).lastError = { at: this.now(), kind, message: message.slice(0, 200) };
    this.save();
  }

  private save() {
    if (!this.file) return;
    mkdirSync(dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.data));
    renameSync(tmp, this.file);
  }
}
