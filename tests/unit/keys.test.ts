import { describe, expect, it } from 'vitest';
import { modEnter, modPrefix } from '../../src/lib/ide/keys';

describe('key hints', () => {
  it('uses Cmd on Apple devices and Ctrl elsewhere, never a placeholder', () => {
    expect(modPrefix(true)).toBe('⌘');
    expect(modPrefix(false)).toBe('Ctrl+');
    expect(modEnter).toMatch(/^(⌘|Ctrl\+)Enter$/);
  });
});
