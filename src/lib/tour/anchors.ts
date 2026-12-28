import type { Box } from './place';

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const visible = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};
export const rectOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

/** The stop's thing, once it is on the page (lazy pages and their content take a moment); null if it never shows. */
export async function findAnchor(anchor: string, current: () => boolean): Promise<Element | null> {
  for (const t0 = performance.now(); current() && performance.now() - t0 < 4000; await wait(80)) {
    const sel = anchor.startsWith('testid:') ? `[data-testid="${CSS.escape(anchor.slice(7))}"]` : `[data-tour="${CSS.escape(anchor)}"]`;
    const el = [...document.querySelectorAll(sel)].find(visible);
    if (el) return el;
  }
  return null;
}

/** Wait until the page has stopped scrolling (the thing's box holds still). */
export async function settled(el: Element) {
  let last = NaN;
  let calm = 0;
  for (let i = 0; i < 30 && calm < 3; i++) {
    const top = el.getBoundingClientRect().top;
    calm = Math.abs(top - last) < 0.5 ? calm + 1 : 0;
    last = top;
    await wait(50);
  }
}
