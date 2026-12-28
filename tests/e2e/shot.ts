import { test } from '@playwright/test';

// Playwright owns these per-test artifacts, including retry and browser isolation.
export const shot = (name: string) => test.info().outputPath(name);
