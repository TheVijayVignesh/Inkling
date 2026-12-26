// The sums behind the text under the map: how much ink each word has taken as its paragraph passes the reading line,
// how far a typed blank has got, which line of the trace is running and what a counting number shows. Pure; the
// section (AboutSection.svelte) feeds these the scroll position and writes the results as CSS variables.

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** 0 while a box's top is below `a` of the window's height, 1 once it is above `b` (a > b, both 0..1). */
export const enter = (top: number, vh: number, a: number, b: number) => clamp01((vh * a - top) / (vh * (a - b)));

/**
 * How many of a paragraph's `n` words are inked: none while it is below the reading line (86% down the window), all of
 * them (plus the soft `edge`) by the time its foot has climbed to about half way.
 */
export function inked(top: number, height: number, vh: number, n: number, edge: number): number {
  return clamp01((vh * 0.86 - top) / (height + vh * 0.34)) * (n + edge);
}

/** The ink on word `i` (0..1, in steps of 1/50) when `lit` words are inked and the leading edge is `edge` words wide. */
export const wordInk = (lit: number, i: number, edge: number) => Math.round(clamp01((lit - i) / edge) * 50) / 50;

/** As much of `full` as has been typed at progress `p`. */
export const typed = (full: string, p: number) => full.slice(0, Math.round(clamp01(p) * full.length));

/** The trace's step at progress `p`: 0 before it starts, then 1..n. */
export const traceStep = (p: number, n: number) => Math.min(n, Math.floor(clamp01(p) * (n + 0.999)));

/** A number counting from `from` to `to`, easing out. */
export function countAt(from: number, to: number, p: number): number {
  const e = 1 - Math.pow(1 - clamp01(p), 3);
  return Math.round(from + (to - from) * e);
}

/** An overshoot ease (a stamp landing): 0 at 0, a little over 1 on the way, 1 at 1. */
export const backOut = (t: number) => 1 + 2.7 * Math.pow(clamp01(t) - 1, 3) + 1.7 * Math.pow(clamp01(t) - 1, 2);

export type MarkKind = 'hl' | 'sq' | 'ring';
export interface InkRun {
  /** The marker on these words: a highlighter sweep, a squiggle under them or a ring round them. */
  mark: MarkKind | null;
  words: string[];
}

/**
 * Split copy into runs of whole words, marked or plain. Marks are written `[[hl:these words]]`, `[[sq:...]]` and
 * `[[ring:...]]`; punctuation that belongs to a marked phrase goes inside it, so a line never breaks before it.
 */
export function parseInk(text: string): InkRun[] {
  const runs: InkRun[] = [];
  const re = /\[\[(hl|sq|ring):([^\]]+)\]\]/g;
  let at = 0;
  const push = (mark: MarkKind | null, s: string) => {
    const words = s.split(/\s+/).filter(Boolean);
    if (words.length) runs.push({ mark, words });
  };
  for (let m = re.exec(text); m; m = re.exec(text)) {
    push(null, text.slice(at, m.index));
    push(m[1] as MarkKind, m[2]);
    at = m.index + m[0].length;
  }
  push(null, text.slice(at));
  return runs;
}
