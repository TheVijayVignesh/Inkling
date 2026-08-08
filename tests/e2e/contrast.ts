import type { Page } from '@playwright/test';

/**
 * Measures every visible text element on the page: its color against the first opaque background behind it
 * (walking up the ancestors). Returns the pairs under the minimum (4.5:1; 3:1 for text 24px+ or bold 18.66px+).
 * Elements on translucent backgrounds are skipped (their tints are unit-tested as composited colors).
 */
export function lowContrast(page: Page): Promise<{ text: string; ratio: number; fg: string; bg: string }[]> {
  return page.evaluate(() => {
    const parse = (c: string) => {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const [r, g, b, a = '1'] = m[1].split(/[\s,/]+/).filter(Boolean);
      return { r: +r, g: +g, b: +b, a: +a };
    };
    const lum = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const bad: { text: string; ratio: number; fg: string; bg: string }[] = [];
    const all = document.querySelectorAll<HTMLElement>('body *');
    for (const el of all) {
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
      if (!own) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[aria-hidden="true"], .visually-hidden')) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) continue;
      if (el.closest('input:disabled, textarea:disabled, button:disabled, fieldset:disabled')) continue; // WCAG exempts inactive controls
      const fg = parse(cs.color);
      if (!fg || fg.a < 1) continue;
      let bg: ReturnType<typeof parse> = null;
      let translucent = false;
      for (let n: HTMLElement | null = el; n; n = n.parentElement) {
        const b = parse(getComputedStyle(n).backgroundColor);
        if (b && b.a > 0 && b.a < 1) {
          translucent = true;
          break;
        }
        if (b && b.a === 1) {
          bg = b;
          break;
        }
      }
      if (translucent || !bg) continue;
      const [x, y] = [lum(fg), lum(bg)].sort((p, q) => q - p);
      const ratio = (x + 0.05) / (y + 0.05);
      const size = parseFloat(cs.fontSize);
      const large = size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700);
      if (ratio < (large ? 3 : 4.5))
        bad.push({ text: el.textContent!.trim().slice(0, 40), ratio: Math.round(ratio * 100) / 100, fg: cs.color, bg: `rgb(${bg.r}, ${bg.g}, ${bg.b})` });
    }
    return bad;
  });
}
