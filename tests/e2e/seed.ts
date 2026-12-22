import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';
import type { ContentPack, Question } from '../../src/lib/types';

export const fixturePack = JSON.parse(readFileSync('tests/fixtures/content/js/pack.json', 'utf8')) as ContentPack;

/**
 * Stores fully correct attempts for the chosen questions straight into IndexedDB (as if answered a minute ago),
 * then reloads. Used to unlock later stages in tests that are about something else.
 */
export async function seedSolved(page: Page, pick: (q: Question) => boolean) {
  const ids = fixturePack.questions.filter(pick).map((q) => q.id);
  await page.goto('/#/track');
  await expect(page.getByTestId('header-stats')).toContainText('LV'); // the app has opened (and upgraded) the DB
  await page.evaluate(async (ids) => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open('learning');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = db.transaction('attempts', 'readwrite');
    let ts = Date.now() - 60_000;
    for (const questionId of ids)
      tx.objectStore('attempts').add({ questionId, answer: null, score: 1, hintsUsed: 0, timeMs: 1, gradedBy: 'deterministic', ts: ts++ });
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  }, ids);
  await page.reload();
  await expect(page.getByTestId('header-stats')).toContainText('LV');
}

/** Stage 1 (all lesson checks) plus three Stage 2 questions of two kinds: Stages 2 and 3 unlock. */
export const STAGE_2_SEED = new Set(['q-counter-click-increment', 'q-shop-click-subtotal', 'q-shop-click-discount']);
export const unlockThroughStage3 = (page: Page) => seedSolved(page, (q) => q.stage === 1 || STAGE_2_SEED.has(q.id));

/**
 * Owned wardrobe items without spending (the fixture pack earns too few Ink Drops for a whole set and its mount):
 * purchases at price 0, Shadow chosen and wearing `shadow`. Test data only.
 */
export async function seedOwned(page: Page, ids: string[], shadow: Record<string, string>) {
  await page.goto('/#/track');
  await expect(page.getByTestId('header-stats')).toContainText('LV');
  await page.evaluate(
    async ([ids, shadow]) => {
      const db = await new Promise<IDBDatabase>((res, rej) => {
        const r = indexedDB.open('learning');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      const tx = db.transaction(['purchases', 'wardrobe'], 'readwrite');
      let ts = Date.now() - 60_000;
      for (const itemId of ids as string[]) tx.objectStore('purchases').add({ itemId, character: 'shadow', price: 0, ts: ts++ });
      tx.objectStore('wardrobe').put({ active: 'shadow', earned: [], equipped: { inkling: {}, shadow }, resetAt: 0 }, 'state');
      await new Promise((r) => (tx.oncomplete = r));
      db.close();
    },
    [ids, shadow] as const,
  );
  await page.reload();
  await expect(page.getByTestId('header-stats')).toContainText('LV');
}

/**
 * Extra Ink Drops for tests that buy Epic items (the fixture pack pays only ~99): one purchase record of an unknown
 * id with a negative price, which the derived balance adds back. Unknown ids are never shown or worn. Test data only.
 */
export async function seedDrops(page: Page, drops: number) {
  await page.goto('/#/track'); // the map shows only the streak: LV is on a track page
  await expect(page.getByTestId('header-stats')).toContainText('LV');
  await page.evaluate(async (drops) => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open('learning');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = db.transaction('purchases', 'readwrite');
    tx.objectStore('purchases').add({ itemId: 'test-only-drops', character: 'inkling', price: -drops, ts: Date.now() - 30_000 });
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  }, drops);
  await page.reload();
  await expect(page.getByTestId('header-stats')).toContainText('LV');
}

/** A wardrobe state as written before the Market (v1): no saved outfits; may name ids the catalogue no longer has. */
export async function seedLegacyWardrobe(page: Page, purchases: { itemId: string; character: string; price: number }[], equipped: Record<string, string>) {
  await page.goto('/#/track'); // the map shows only the streak: LV is on a track page
  await expect(page.getByTestId('header-stats')).toContainText('LV');
  await page.evaluate(
    async ([purchases, equipped]) => {
      const db = await new Promise<IDBDatabase>((res, rej) => {
        const r = indexedDB.open('learning');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      const tx = db.transaction(['purchases', 'wardrobe'], 'readwrite');
      let ts = Date.now() - 60_000;
      for (const p of purchases as { itemId: string; character: string; price: number }[]) tx.objectStore('purchases').add({ ...p, ts: ts++ });
      tx.objectStore('wardrobe').put({ active: 'inkling', earned: [], equipped: { inkling: equipped, shadow: {} }, resetAt: 0 }, 'state');
      await new Promise((r) => (tx.oncomplete = r));
      db.close();
    },
    [purchases, equipped] as const,
  );
  await page.reload();
  await expect(page.getByTestId('header-stats')).toContainText('LV');
}

/** The fixture pack of any track in the engine build (tests/fixtures/content/<track>/pack.json). */
export const fixturePackOf = (track: string) => JSON.parse(readFileSync(`tests/fixtures/content/${track}/pack.json`, 'utf8')) as ContentPack;

/**
 * Stores attempts straight into IndexedDB, oldest first (each a millisecond after the one before, ending a minute
 * ago), then reloads: fully correct by default. The last one listed is the learner's most recent attempt.
 */
export async function seedAttempts(page: Page, questionIds: string[], score = 1) {
  await page.goto('/#/track');
  await expect(page.getByTestId('header-stats')).toContainText('LV');
  await page.evaluate(
    async ([ids, score]) => {
      const db = await new Promise<IDBDatabase>((res, rej) => {
        const r = indexedDB.open('learning');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      const tx = db.transaction('attempts', 'readwrite');
      let ts = Date.now() - 60_000 - (ids as string[]).length;
      for (const questionId of ids as string[]) tx.objectStore('attempts').add({ questionId, answer: null, score, hintsUsed: 0, timeMs: 1, gradedBy: 'deterministic', ts: ts++ });
      await new Promise((r) => (tx.oncomplete = r));
      db.close();
    },
    [questionIds, score] as const,
  );
  await page.reload();
  await expect(page.getByTestId('header-stats')).toContainText('LV');
}

/** A finished boss run with no submissions (it ranks C), straight into IndexedDB, then reloads. Test data only. */
export async function seedBossRun(page: Page, issueId: string) {
  await page.goto('/#/track');
  await expect(page.getByTestId('header-stats')).toContainText('LV');
  await page.evaluate(async (issueId) => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open('learning');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = db.transaction('bossRuns', 'readwrite');
    const t = Date.now() - 30_000;
    tx.objectStore('bossRuns').add({ issueId, startedAt: t - 60_000, endedAt: t, endReason: 'done', hintsUsed: 0, submissions: [], telemetry: [] });
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  }, issueId);
  await page.reload();
  await expect(page.getByTestId('header-stats')).toContainText('LV');
}
