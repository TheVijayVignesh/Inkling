// Test fixture for content/tools/build-c.test.ts (Stage 2/3 source shape for a c repo). Not content; never published.
const PROBE = (body) => `#include <stdio.h>\n#include "tally.h"\nint main(void) {\n  Tally t;\n  tally_init(&t);\n${body}  return 0;\n}\n`;
const probe = (body, output) => ({ entries: ['probe.c', 'tally.c'], files: { 'probe.c': PROBE(body) }, output });

export default {
  id: 'c-s2-tally',
  stage: 2,
  sizeTier: 'small',
  build: { entries: ['main.c', 'tally.c'], std: 'c17' },
  briefing: {
    about: 'Counts events in three buckets. `main.c` adds a few events and prints the total and the largest bucket; `tally.c` holds the counting functions.',
    files: [
      { path: 'main.c', role: 'Adds sample events and prints the results.' },
      { path: 'tally.c', role: 'Initialises, adds to and summarises a Tally.' },
      { path: 'tally.h', role: 'The Tally type and its function declarations.' },
    ],
    lessons: ['c-fx-basics'],
    lookFor: ['Which buckets each summary function reads.', 'What happens to a bucket number outside 0 to 2.'],
  },
  questions: [
    {
      key: 'q1',
      type: 'click_line',
      concepts: ['c-fx-basics'],
      file: 'main.c',
      prompt: 'Events counted in the last bucket never show up in the total. Click the line that causes it.',
      answerKey: { file: 'tally.c', range: [16, 16] },
      hints: [],
      difficulty: 2,
      verify: {
        fix: { file: 'tally.c', line: 16, text: '    return t->counts[0] + t->counts[1] + t->counts[2];' },
        check: probe('  tally_add(&t, 2);\n  printf("%d\\n", tally_total(&t));\n', '1'),
      },
    },
    {
      key: 'q2',
      type: 'click_function',
      concepts: ['c-fx-basics'],
      file: 'main.c',
      prompt: 'Which function adds the three buckets together?',
      answerKey: { file: 'tally.c', name: 'tally_total' },
      hints: [],
      difficulty: 1,
      verify: {
        mutation: { file: 'tally.c', line: 16, text: '    return 0;' },
        check: probe('  tally_add(&t, 1);\n  tally_add(&t, 1);\n  printf("%d\\n", tally_total(&t));\n', '2'),
      },
    },
    {
      key: 'q3',
      type: 'mcq',
      concepts: ['c-fx-basics'],
      file: 'tally.c',
      prompt: 'What happens when a bucket number of 7 is added?',
      choices: ['It is ignored', 'It crashes the program', 'It lands in the last bucket'],
      answerKey: { correct: 0 },
      hints: [],
      difficulty: 2,
      verify: { checks: [probe('  tally_add(&t, 7);\n  printf("%d\\n", tally_total(&t) + tally_max(&t));\n', '0')] },
    },
    {
      key: 'q4',
      type: 'ordered_trace',
      concepts: ['c-fx-basics'],
      file: 'main.c',
      prompt: 'List the functions the program runs for the first sample event and the total, in the order they start.',
      answerKey: { steps: [{ file: 'main.c', name: 'main' }, { file: 'tally.c', name: 'tally_init' }, { file: 'tally.c', name: 'tally_add' }, { file: 'tally.c', name: 'tally_total' }] },
      hints: [],
      difficulty: 2,
      verify: {
        trace: {
          probes: [
            { file: 'main.c', from: 'int main(void) {', to: 'int main(void) {\n    puts("@@trace main");' },
            { file: 'tally.c', from: '#include "tally.h"', to: '#include "tally.h"\n#include <stdio.h>' },
            { file: 'tally.c', from: 'void tally_init(Tally *t) {', to: 'void tally_init(Tally *t) {\n    puts("@@trace tally_init");' },
            { file: 'tally.c', from: 'void tally_add(Tally *t, int bucket) {', to: 'void tally_add(Tally *t, int bucket) {\n    puts("@@trace tally_add");' },
            { file: 'tally.c', from: 'int tally_total(const Tally *t) {', to: 'int tally_total(const Tally *t) {\n    puts("@@trace tally_total");' },
          ],
        },
      },
    },
  ],
};
