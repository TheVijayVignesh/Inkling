// Where an uncaught error happened, for the JavaScript console. The worker (worker.js) loads repo files as blob
// modules, so the engine's stack names blob URLs and the lines of the rewritten text. This maps those back to repo
// files and their own lines, and keeps only repo and console frames: no worker, vendor or engine internals.

/** The sourceURL worker.js gives the console's code (keep in step with CONSOLE there). */
export const CONSOLE_SOURCE = 'inkling-console.js';

/** URL as it appears in a stack → [repo path (null: the console's code), lines the worker added before line 1]. */
export type Origins = Record<string, [file: string | null, offset: number]>;

/** What worker.js sends with an uncaught error. */
export interface ErrorSite {
  stack?: string;
  /** JavaScriptCore only: the line (and file) of the error itself. */
  line?: number;
  sourceURL?: string;
  origins?: Origins;
}

export interface Frame {
  /** Repo path, or null for the code typed in the console. */
  file: string | null;
  line: number;
  fn?: string;
}

interface RawFrame {
  fn: string;
  /** '' when the engine reports no location (JavaScriptCore, code from the Function constructor). */
  url: string;
  line: number;
  col: number;
}

const MAX_FRAMES = 3;
const NATIVE = '[native code]';
const V8_FRAME = /^\s+at (.*)$/;
const LOCATION = /^(.+):(\d+):(\d+)$/;
// Names the engines give to code that has none of its own.
const NAMELESS = /^(?:|anonymous|eval|<anonymous>|module code|global code|eval code|AsyncFunction)$/;

function cleanName(raw: string): string {
  // V8 writes a function exported under another name as "module.exports [as stringify]".
  const name = raw.replace(/^.* \[as ([^\]]+)\]$/, '$1').replace(/^(?:async|new)\s+/, '').replace(/^(?:Module|Object|HTML\w*Element)\./, '');
  return NAMELESS.test(name) ? '' : name;
}

/** Reads V8 (`at fn (url:1:2)`) and JavaScriptCore (`fn@url:1:2`) stack lines, innermost first. */
export function parseStack(stack: string): RawFrame[] {
  const lines = stack.split('\n');
  const v8 = lines.some((l) => V8_FRAME.test(l));
  const frames: RawFrame[] = [];
  for (const l of lines) {
    let fn: string;
    let loc: string;
    if (v8) {
      const m = V8_FRAME.exec(l);
      if (!m) continue; // the "Name: message" header and any lines of a multi-line message
      const body = m[1].replace(/^async /, '');
      const paren = /^(.*?) \((.*)\)$/.exec(body);
      [fn, loc] = paren ? [paren[1], paren[2]] : ['', body];
      // "eval at f (url:1:2), <anonymous>:3:4" is code made by eval or the Function constructor: no usable URL.
      if (loc.startsWith('eval at ')) loc = '';
    } else {
      const at = l.indexOf('@');
      if (at < 0) continue;
      [fn, loc] = [l.slice(0, at), l.slice(at + 1)];
    }
    const m = LOCATION.exec(loc);
    frames.push({ fn: cleanName(fn), url: m ? m[1] : loc, line: m ? Number(m[2]) : 0, col: m ? Number(m[3]) : 0 });
  }
  return frames;
}

/**
 * The repo and console frames of an error, innermost first (at most three). `original` turns a position in a
 * file's loaded text into one in its source, when the two differ by more than the worker's header lines.
 */
export function locate(site: ErrorSite, original?: (file: string | null, line: number, col: number) => number): Frame[] {
  const origins = site.origins ?? {};
  const raw = parseStack(site.stack ?? '');
  const found: Frame[] = [];
  const add = (file: string | null, line: number, fn: string) => {
    const prev = found[found.length - 1];
    if (line < 1 || (prev && prev.file === file && prev.line === line && prev.fn === (fn || undefined))) return;
    found.push({ file, line, fn: fn || undefined });
  };
  // JavaScriptCore gives the console's own code no location in a stack; the error itself carries its line.
  const origin = (url: string) => (Object.prototype.hasOwnProperty.call(origins, url) ? origins[url] : undefined);
  const own = origin(CONSOLE_SOURCE);
  const top = raw.find((r) => r.url !== NATIVE);
  if (own && top?.url === '' && !site.sourceURL && typeof site.line === 'number') add(null, site.line - own[1], top.fn);
  for (const r of raw) {
    const o = origin(r.url);
    if (o) add(o[0], original ? original(o[0], r.line - o[1], r.col) : r.line - o[1], r.fn);
  }
  return found.slice(0, MAX_FRAMES);
}

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** A source map's `mappings`, kept as what stacks need: per generated line, [column, original line (1-based)] pairs. */
export type LineMap = [column: number, line: number][][];

export function lineMap(mappings: string): LineMap {
  let srcLine = 0;
  return mappings.split(';').map((line) => {
    let column = 0;
    const found: [number, number][] = [];
    for (const seg of line.split(',')) {
      const fields: number[] = [];
      let value = 0;
      let shift = 0;
      for (const ch of seg) {
        const d = BASE64.indexOf(ch);
        value += (d & 31) << shift;
        if (d & 32) shift += 5;
        else {
          fields.push(value & 1 ? -(value >> 1) : value >> 1);
          value = shift = 0;
        }
      }
      if (!fields.length) continue;
      column += fields[0];
      if (fields.length >= 4) found.push([column, (srcLine += fields[2]) + 1]); // fields: column, source, line, column
    }
    return found;
  });
}

/**
 * The original line for a position in generated code (both 1-based; column 0: unknown), or 0. For compiled Svelte
 * components, whose lines don't match their source. A generated line with no mapping takes the line above's.
 */
export function originalLine(map: LineMap, line: number, column = 0): number {
  for (let i = line - 1; i >= 0 && i < map.length; i--) {
    const segs = map[i];
    if (!segs.length) continue;
    if (i < line - 1) return segs[segs.length - 1][1];
    let hit = segs[0];
    for (const s of segs) if (s[0] <= column - 1) hit = s;
    return hit[1];
  }
  return 0;
}
