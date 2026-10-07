import { readFileSync } from 'node:fs';
import { drv, probe, stdio } from '../stagelib.mjs';

const RING = ['"ring.h"'];
const header = readFileSync(new URL('../../repos/c-s2-ringbuf/files/ring.h', import.meta.url), 'utf8');
const HEAD_SIX = header.replace('#define RING_CAP 8', '#define RING_CAP 6');
const PUSH9 = '  Ring r;\n  ring_init(&r);\n  int rc = 0;\n  for (int i = 1; i <= 9; i++) {\n    rc = ring_push(&r, i);\n  }\n';

export default {
  id: 'c-s2-ringbuf',
  stage: 2,
  sizeTier: 'small',
  build: { entries: ['main.c', 'ring.c'], std: 'c17' },
  briefing: {
    about:
      'A fixed-size queue of `int` values that reuses its eight slots. `head` counts every push and `tail` every pop, and a mask turns those counters into slot numbers. `main.c` pushes and pops in bursts, then prints the length and the oldest value.',
    files: [
      { path: 'ring.h', role: 'The Ring type, the capacity macro with its compile-time check, and the function declarations.' },
      { path: 'ring.c', role: 'Init, length, push, pop and indexed read, all built on the two counters and the mask.' },
      { path: 'main.c', role: 'Drives the queue with pushes and pops and prints the final state.' },
    ],
    lessons: ['c-bits', 'c-integers', 'c-arrays', 'c-preprocessor', 'c-structs'],
    lookFor: [
      'Follow one value from `ring_push` to the slot it lands in, and write down what the mask does to `head`.',
      'Compare the condition each function uses to refuse work with the number of slots the array really has.',
      'Note the type of `head`, `tail` and the length, and what subtraction does when the first counter is smaller.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'short_answer',
      concepts: ['c-arrays', 'c-integers'],
      file: 'main.c',
      prompt: 'Read `main.c` and the push logic. What number does the last line, beginning `oldest=`, print?',
      answerKey: { accept: ['130'], match: 'number' },
      hints: ['Count how many values are stored when the final push runs, and which slot it uses.'],
      difficulty: 3,
      verify: { checks: [drv(RING, '  Ring r;\n  ring_init(&r);\n  for (int i = 1; i <= 6; i++) ring_push(&r, i * 10);\n  int v = 0;\n  for (int i = 0; i < 4; i++) ring_pop(&r, &v);\n  for (int i = 7; i <= 13; i++) ring_push(&r, i * 10);\n  ring_at(&r, 0, &v);\n  printf("%d\\n", v);', '130')] },
    },
    {
      key: 'q2',
      type: 'mcq',
      concepts: ['c-bits', 'c-preprocessor'],
      file: 'ring.h',
      prompt: 'Why does the header demand that the capacity be a power of two?',
      choices: [
        'Because `x & (CAP - 1)` gives the same result as `x % CAP` only when `CAP` is a power of two.',
        'Because the array of a struct must have a power-of-two length to be laid out in memory.',
        'Because `size_t` counters can only be compared with powers of two.',
        'Because `_Static_assert` rejects every capacity that is not a power of two, whatever the code does.',
      ],
      answerKey: { correct: 0 },
      hints: ['Write 13 & 5 and 13 % 6 in binary or decimal and compare them.'],
      difficulty: 2,
      verify: {
        checks: [
          drv([], '  printf("%d %d %d %d\\n", 13 & 7, 13 % 8, 13 & 5, 13 % 6);', '5 5 5 1'),
          drv(RING, '  Ring r;\n  ring_init(&r);', undefined, { files: { 'ring.h': HEAD_SIX, 'main.c': '#include "ring.h"\nint main(void) { Ring r; ring_init(&r); return 0; }\n' }, error: 'power of two' }),
        ],
      },
    },
    {
      key: 'q3',
      type: 'multi_select',
      concepts: ['c-integers', 'c-bits'],
      file: 'ring.c',
      prompt: 'Which statements about `head` and `tail` in this design are true? Select all that apply.',
      choices: [
        'They only ever increase; the slot in use is found by masking them.',
        'The number of stored values is `head - tail`, and `tail` never passes `head`.',
        'Both counters are set back to zero each time the buffer wraps round.',
        'The length is still correct if `head` has wrapped past the largest `size_t` and `tail` has not.',
        'The slot written by a push is `tail & MASK`.',
      ],
      answerKey: { correct: [0, 1, 3] },
      hints: ['Unsigned subtraction is defined modulo 2 to the power of the type width.'],
      difficulty: 4,
      verify: {
        checks: [
          drv(RING, '  Ring r;\n  ring_init(&r);\n  r.tail = (size_t)0 - 2;\n  r.head = 5;\n  printf("%zu\\n", ring_len(&r));', '7'),
          drv(RING, '  Ring r;\n  ring_init(&r);\n  for (int i = 0; i < 5; i++) ring_push(&r, i + 1);\n  int v = 0;\n  ring_pop(&r, &v);\n  ring_pop(&r, &v);\n  ring_push(&r, 60);\n  printf("%zu %zu %d %d\\n", r.head, r.tail, r.data[5], r.data[0]);', '6 2 60 1'),
        ],
      },
    },
    {
      key: 'q4',
      type: 'click_line',
      concepts: ['c-arrays', 'c-integers'],
      file: 'main.c',
      prompt: 'The length printed by `main.c` is larger than the number of slots, and the oldest value has been overwritten. Click the line in the queue implementation that lets one push too many through.',
      answerKey: { file: 'ring.c', range: [15, 15] },
      hints: ['Count how many values are stored when the check runs and compare with the array size.'],
      difficulty: 3,
      verify: {
        fix: { file: 'ring.c', line: 15, text: '    if (ring_len(r) >= RING_CAP) {' },
        check: drv(RING, `${PUSH9}  printf("%d %zu\\n", rc, ring_len(&r));`, '-1 8'),
      },
    },
    {
      key: 'q5',
      type: 'ordered_trace',
      concepts: ['c-functions', 'c-structs'],
      file: 'main.c',
      prompt: 'Start at the entry point and list every function this repo defines that runs, once each, in the order each first starts running.',
      answerKey: { steps: [{ file: 'main.c', name: 'main' }, { file: 'ring.c', name: 'ring_init' }, { file: 'ring.c', name: 'ring_push' }, { file: 'ring.c', name: 'ring_len' }, { file: 'ring.c', name: 'ring_pop' }, { file: 'ring.c', name: 'ring_at' }] },
      hints: [],
      difficulty: 3,
      verify: {
        trace: {
          probes: [
            probe('main.c', 'int main(void) {', 'main'),
            stdio('ring.c', '#include "ring.h"'),
            probe('ring.c', 'void ring_init(Ring *r) {', 'ring_init'),
            probe('ring.c', 'size_t ring_len(const Ring *r) {', 'ring_len'),
            probe('ring.c', 'int ring_push(Ring *r, int value) {', 'ring_push'),
            probe('ring.c', 'int ring_pop(Ring *r, int *out) {', 'ring_pop'),
            probe('ring.c', 'int ring_at(const Ring *r, size_t i, int *out) {', 'ring_at'),
          ],
        },
      },
    },
  ],
};
