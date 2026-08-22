// Stored answer keys must match what the code really does. Recomputed by running the fixture repo in Node.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { ContentPack, MultiSelectKey, ShortAnswerKey } from '../../src/lib/types';

const pack = JSON.parse(readFileSync('tests/fixtures/content/js/pack.json', 'utf8')) as ContentPack;
const key = <T>(id: string) => pack.questions.find((q) => q.id === id)!.answerKey as T;
const mod = (f: string) => import(pathToFileURL(`tests/fixtures/repos/sample-shop/src/${f}`).href);

describe('sample-shop answer keys match real behaviour', async () => {
  const { createCart } = await mod('cart.js');
  const { loadCatalog, findItem } = await mod('catalog.js');
  const { formatPrice } = await mod('format.js');
  const throws = (fn: () => unknown) => {
    try {
      fn();
      return false;
    } catch {
      return true;
    }
  };

  it('q-shop-format-negative', () => {
    expect(key<ShortAnswerKey>('q-shop-format-negative').accept).toEqual([formatPrice(-5)]);
  });

  it('q-shop-throws', () => {
    const cart = () => createCart(loadCatalog());
    const calls = [() => cart().add('pen', 0), () => cart().add('Pen'), () => cart().remove('eraser'), () => findItem(loadCatalog(), 'ink '), () => cart().add()];
    const truth = calls.flatMap((fn, i) => (throws(fn) ? [i] : []));
    expect(key<MultiSelectKey>('q-shop-throws').correct).toEqual(truth);
  });

  it('q-shop-discount-never: no cart from the shipped catalog gets a discount', () => {
    const cart = createCart(loadCatalog());
    for (const id of loadCatalog().keys()) cart.add(id, 50);
    expect(cart.total()).toBe(cart.subtotal());
    expect(key<{ correct: number }>('q-shop-discount-never').correct).toBe(2);
  });

  it('q-shop-current', () => {
    // current on the second add('pen', ...) is the quantity stored by the first.
    const cart = createCart(loadCatalog());
    cart.add('pen', 2);
    expect(cart.subtotal() / loadCatalog().get('pen').priceCents).toBe(Number(key<ShortAnswerKey>('q-shop-current').accept[0]));
  });
});

describe('closures lesson keys match real behaviour', () => {
  it('q-closures-snapshot', () => {
    function makeCounter() {
      let count = 0;
      return {
        inc() {
          count += 1;
        },
        get() {
          return count;
        },
        value: count,
      };
    }
    const c = makeCounter();
    c.inc();
    c.inc();
    expect(String(c.value + c.get())).toBe(key<ShortAnswerKey>('q-closures-snapshot').accept[0]);
  });

  it('q-closures-share', () => {
    function makeCounter() {
      let count = 0;
      return () => ++count;
    }
    const a = makeCounter();
    const b = a;
    const c = makeCounter();
    const d = makeCounter;
    const calls = [() => b(), () => c(), () => d()(), () => a.call(null), () => makeCounter()()];
    const truth = calls.flatMap((call, i) => {
      const before = a.call(null); // a() itself also bumps it; compare deltas around the call
      call();
      const after = a.call(null);
      return after - before === 2 ? [i] : [];
    });
    expect(key<MultiSelectKey>('q-closures-share').correct).toEqual(truth);
  });
});
