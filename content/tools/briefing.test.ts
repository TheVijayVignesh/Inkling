import { describe, expect, it } from 'vitest';
import { briefingProblems } from './briefing.mjs';

const files = { 'src/index.js': 'x', 'src/util.js': 'y', 'README.md': '# r' };
const lessons = new Set(['js-arrays']);
const ok = {
  about: 'Sorts appointments.',
  files: [
    { path: 'src/index.js', role: 'Entry point.' },
    { path: 'src/util.js', role: 'Helpers.' },
  ],
  lessons: ['js-arrays'],
  lookFor: ['How dates compare.', 'Where copies are made.'],
};

describe('briefingProblems', () => {
  it('accepts a complete briefing (README optional)', () => {
    expect(briefingProblems(ok, files, lessons)).toEqual([]);
  });

  it('requires one', () => {
    expect(briefingProblems(undefined, files, lessons)).toHaveLength(1);
  });

  it('checks the file map against the repo', () => {
    const b = { ...ok, files: [{ path: 'src/index.js', role: 'Entry.' }, { path: 'src/gone.js', role: 'Gone.' }] };
    expect(briefingProblems(b, files, lessons)).toEqual(['briefing file src/gone.js is not in the repo', 'briefing.files misses src/util.js']);
  });

  it('checks lessons, limits and voice', () => {
    const b = { ...ok, about: 'a'.repeat(701), lessons: ['js-nope'], lookFor: ['Just look.'] };
    expect(briefingProblems(b, files, lessons)).toEqual([
      'briefing.about is 701 characters (max 700)',
      'briefing lesson js-nope: no lesson for that concept',
      'briefing.lookFor: 2–5 points',
      'briefing voice: no "simply", "just" or emoji: Just look.…',
    ]);
  });

  it('C and C++ repos: every source and header must be listed', () => {
    const cfiles = { 'main.c': 'x', 'tally.c': 'y', 'tally.h': 'z', 'util.hpp': 'h', 'a.cc': 'c', 'README.md': '#' };
    const b = { ...ok, files: [{ path: 'main.c', role: 'Entry.' }, { path: 'tally.c', role: 'Counting.' }] };
    expect(briefingProblems(b, cfiles, lessons)).toEqual(['briefing.files misses tally.h', 'briefing.files misses util.hpp', 'briefing.files misses a.cc']);
  });
});
