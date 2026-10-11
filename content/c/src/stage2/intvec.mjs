import { drv, COUNT_ALLOC } from '../stagelib.mjs';

const IV = ['<stdlib.h>', '"intvec.h"'];
const FAIL = `void *failing_realloc(void *p, size_t n) {
    if (n > 16) {
        return NULL;
    }
    return __builtin_realloc(p, n);
}`;
export default {
  id: 'c-s2-intvec',
  stage: 2,
  sizeTier: 'small',
  build: { entries: ['main.c', 'intvec.c'], std: 'c17' },
  briefing: {
    about:
      'A growable array of `int` values. `IntVec` keeps a heap block, a length and a capacity; pushing into a full vector doubles the block with `realloc`. Insert and remove shift the values after the position. `main.c` pushes five squares, inserts and removes values, frees the vector and prints its state after each step.',
    files: [
      { path: 'intvec.h', role: 'The IntVec type and the six operations.' },
      { path: 'intvec.c', role: 'Growth, push, insert, remove, indexed read and release.' },
      { path: 'main.c', role: 'Exercises the vector and prints length, capacity and contents.' },
    ],
    lessons: ['c-dynamic-array', 'c-malloc', 'c-errors', 'c-memory-bugs', 'c-ownership'],
    lookFor: [
      'Trace the capacity through five pushes and write down every point where the block may be replaced.',
      'For the growth step, list the pointers that exist before and after `realloc` returns, and every way it can return.',
      'Compare how insert and remove use `memmove`: the source, the destination and the count of bytes in each.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'short_answer',
      concepts: ['c-dynamic-array', 'c-integers'],
      file: 'main.c',
      prompt: 'What number follows `cap=` on the line of output that begins `squares:`?',
      answerKey: { accept: ['8'], match: 'number' },
      hints: ['Capacity starts at 0, becomes 2 on the first push, and doubles whenever the vector is full.'],
      difficulty: 2,
      verify: { checks: [drv(['"intvec.h"'], '  IntVec v;\n  iv_init(&v);\n  for (int i = 1; i <= 5; i++) iv_push(&v, i * i);\n  printf("%zu\\n", v.cap);\n  iv_free(&v);', '8')] },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['c-malloc', 'c-errors', 'c-memory-bugs'],
      file: 'main.c',
      prompt: 'When the allocator cannot make the block bigger, a push fails and the numbers already stored can no longer be reached. Click the line in `intvec.c` that throws them away.',
      answerKey: { file: 'intvec.c', range: [19, 19] },
      hints: ['What does the assignment overwrite if `realloc` returns a null pointer?'],
      difficulty: 3,
      verify: {
        fix: {
          file: 'intvec.c',
          line: 19,
          text: '    int *bigger = realloc(v->data, new_cap * sizeof v->data[0]);\n    if (bigger == NULL) {\n        return -1;\n    }\n    v->data = bigger;',
        },
        check: drv(IV, '  IntVec v;\n  iv_init(&v);\n  for (int i = 1; i <= 4; i++) iv_push(&v, i);\n  int rc = iv_push(&v, 5);\n  printf("%d %s\\n", rc, v.data == NULL ? "lost" : "kept");\n  iv_free(&v);', '-1 kept', { defines: ['realloc=failing_realloc'] }, FAIL),
      },
    },
    {
      key: 'q3',
      type: 'mcq',
      concepts: ['c-dynamic-array', 'c-memory-bugs'],
      file: 'intvec.c',
      prompt: 'A caller saves `int *first = &v.data[0];` and then pushes ten more values. Why must it not read `*first` afterwards?',
      choices: [
        'Each push that fills the vector calls `realloc`, which may move the block and free the old one, so `first` can point at freed memory.',
        'Pushing sets every earlier element to zero, so `*first` always reads 0.',
        'A pointer into `data` stops being valid as soon as the length changes, even without a call to `realloc`.',
        'The pointer is only valid while `cap` is below 8, because `grow` stops copying after that.',
      ],
      answerKey: { correct: 0 },
      hints: ['Count how many times the block is replaced by eleven pushes.'],
      difficulty: 3,
      verify: {
        checks: [
          drv(IV, '  IntVec v;\n  iv_init(&v);\n  for (int i = 0; i < 11; i++) iv_push(&v, i);\n  printf("%d\\n", realloc_calls);\n  iv_free(&v);', '4', { defines: ['realloc=probe_realloc'] }, COUNT_ALLOC),
        ],
        reasoning: 'C17 7.22.3.5p4: realloc "deallocates the old object pointed to by ptr and returns a pointer to a new object" (or may return the same address); the old pointer is then indeterminate (7.22.3.3 free, 6.2.4p2). The check shows four reallocations over eleven pushes.',
      },
    },
    {
      key: 'q4',
      type: 'multi_select',
      concepts: ['c-dynamic-array', 'c-ownership'],
      file: 'intvec.c',
      prompt: 'Which calls can leave a pointer taken earlier with `&v.data[i]` dangling? Select all that apply.',
      choices: [
        'A push when the vector is full.',
        'An insert when the vector is full.',
        'A remove.',
        'An indexed read.',
        'The release function.',
      ],
      answerKey: { correct: [0, 1, 4] },
      hints: ['Only calls that can replace or free the block matter, not calls that move values inside it.'],
      difficulty: 4,
      verify: {
        checks: [
          drv(IV, '  IntVec v;\n  iv_init(&v);\n  iv_push(&v, 1);\n  iv_push(&v, 2);\n  printf("%d ", realloc_calls);\n  iv_get(&v, 0);\n  iv_remove(&v, 1);\n  iv_push(&v, 3);\n  printf("%d ", realloc_calls);\n  iv_push(&v, 4);\n  iv_insert(&v, 0, 9);\n  printf("%d\\n", realloc_calls);\n  iv_free(&v);', '1 1 2', { defines: ['realloc=probe_realloc'] }, COUNT_ALLOC),
        ],
      },
    },
    {
      key: 'q5',
      type: 'free_text',
      concepts: ['c-dynamic-array', 'c-malloc', 'c-errors'],
      file: 'intvec.c',
      task: 'explain-file',
      prompt: 'Explain how `intvec.c` stores and moves values: how the capacity grows, how insert and remove keep the values contiguous, what the reads and the release do, and what goes wrong when growth fails.',
      rubric: [
        { id: 'grow', point: 'Explains grow doubles the capacity (2 first) with realloc of capacity times sizeof(int), updating cap only on success, and push or insert call it only when len equals cap.', weight: 2 },
        { id: 'insert', point: 'Explains insert checks index <= len, grows if full, memmoves the (len - index) values one place up, stores the new value and increments len.', weight: 2 },
        { id: 'remove', point: 'Explains remove checks index < len, memmoves the (len - index - 1) values after it one place down, and decrements len, without shrinking the block.', weight: 2 },
        { id: 'safe', point: 'Explains iv_get returns 0 for an index at or past len instead of reading, and iv_free frees the block and resets the struct so a second free is harmless.', weight: 1 },
        { id: 'fail', point: 'Explains v->data is assigned the realloc result directly, so a null result overwrites the only pointer to the old block: the stored values are lost and the old block leaks.', weight: 3 },
      ],
      hints: [],
      difficulty: 4,
      verify: {
        evidence: {
          grow: 'intvec.c:17-33',
          insert: 'intvec.c:35-46',
          remove: 'intvec.c:48-55',
          safe: 'intvec.c:12-15, 57-59',
          fail: 'intvec.c:17-25',
        },
      },
    },
  ],
};
