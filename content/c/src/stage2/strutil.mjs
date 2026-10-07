import { drv, probe, COUNT_ALLOC } from '../stagelib.mjs';

const SU = ['<stdlib.h>', '"strutil.h"'];
const HOOK = { defines: ['malloc=probe_malloc'] };
export default {
  id: 'c-s2-strutil',
  stage: 2,
  sizeTier: 'small',
  build: { entries: ['main.c', 'strutil.c'], std: 'c17' },
  briefing: {
    about:
      'Five string helpers whose results live on the heap: trim, split on a separator, join with a separator, repeat, and a lookup that skips leading spaces. `main.c` trims a messy line, splits it at commas, trims each piece, joins the pieces and builds a rule line, then frees what it owns.',
    files: [
      { path: 'strutil.h', role: 'Declarations, with a comment marking which functions hand back memory.' },
      { path: 'strutil.c', role: 'The helpers, including a private copy routine they share.' },
      { path: 'main.c', role: 'Calls each helper once and frees the results.' },
    ],
    lessons: ['c-strings', 'c-malloc', 'c-ownership', 'c-memory-bugs', 'c-pointer-arith'],
    lookFor: [
      'For every function, decide who owns the memory that comes back: the caller, the callee, or the input string itself.',
      'For each allocation, write the number of bytes asked for next to the number of bytes the code then writes.',
      'Follow the shared private routine: who calls it, and what each caller does with the pointer it returns.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'short_answer',
      concepts: ['c-malloc', 'c-strings'],
      file: 'main.c',
      prompt: 'In `main.c`, how many bytes does the repeat helper ask `malloc` for when it is called with the text `=-` and a count of 4?',
      answerKey: { accept: ['8'], match: 'number' },
      hints: ['Read the allocation line in the helper, not the text it later builds.'],
      difficulty: 2,
      verify: { checks: [drv(SU, '  char *r = str_repeat("=-", 4);\n  free(r);', 'malloc 8', HOOK, COUNT_ALLOC)] },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['c-malloc', 'c-memory-bugs'],
      file: 'main.c',
      prompt: 'A memory checker reports a one-byte heap overflow from the final store of the repeat helper. Click the line whose arithmetic is responsible.',
      answerKey: { file: 'strutil.c', range: [35, 35] },
      hints: ['What does a C string need beyond its visible characters?'],
      difficulty: 3,
      verify: {
        fix: { file: 'strutil.c', line: 35, text: '    char *out = malloc(len * times + 1);' },
        check: drv(SU, '  char *r = str_repeat("=-", 4);\n  free(r);', 'malloc 9', HOOK, COUNT_ALLOC),
      },
    },
    {
      key: 'q3',
      type: 'multi_select',
      concepts: ['c-ownership', 'c-malloc'],
      file: 'strutil.h',
      prompt: 'Which of these results must the caller eventually pass to `free` (directly or through the list-freeing helper)? Select all that apply.',
      choices: [
        'The string returned by the trim helper.',
        'The string returned by the repeat helper.',
        'The string returned by the join helper.',
        'The array and every piece returned by the split helper.',
        'The pointer returned by the skip-space helper.',
        'The `parts` array passed in to the join helper.',
      ],
      answerKey: { correct: [0, 1, 2, 3] },
      hints: ['One of these results points into memory the caller already holds.'],
      difficulty: 3,
      verify: {
        checks: [drv(SU, '  const char *s = "  hi";\n  printf("%d\\n", str_skip_space(s) == s + 2);', '1')],
        reasoning: 'strutil.h comments mark trim, repeat, join and split as "new" (malloc in copy_n, str_repeat, str_join, str_split); str_skip_space returns s plus an offset; join only reads its parts array, which main frees with str_free_list (the caller owns what it passed in).',
      },
    },
    {
      key: 'q4',
      type: 'ordered_trace',
      concepts: ['c-functions', 'c-ownership'],
      file: 'main.c',
      prompt: 'Start at the entry point and list every function this repo defines that runs, once each, in the order each first starts running. Private helpers count.',
      answerKey: {
        steps: [
          { file: 'main.c', name: 'main' },
          { file: 'strutil.c', name: 'str_trim' },
          { file: 'strutil.c', name: 'str_skip_space' },
          { file: 'strutil.c', name: 'copy_n' },
          { file: 'strutil.c', name: 'str_split' },
          { file: 'strutil.c', name: 'str_join' },
          { file: 'strutil.c', name: 'str_repeat' },
          { file: 'strutil.c', name: 'str_free_list' },
        ],
      },
      hints: [],
      difficulty: 3,
      verify: {
        trace: {
          probes: [
            probe('main.c', 'int main(void) {', 'main'),
            probe('strutil.c', 'const char *str_skip_space(const char *s) {', 'str_skip_space'),
            probe('strutil.c', 'static char *copy_n(const char *s, size_t n) {', 'copy_n'),
            probe('strutil.c', 'char *str_trim(const char *s) {', 'str_trim'),
            probe('strutil.c', 'char *str_repeat(const char *s, size_t times) {', 'str_repeat'),
            probe('strutil.c', 'char *str_join(char **parts, size_t n, const char *sep) {', 'str_join'),
            probe('strutil.c', 'char **str_split(const char *s, char sep, size_t *n) {', 'str_split'),
            probe('strutil.c', 'void str_free_list(char **parts, size_t n) {', 'str_free_list'),
            { file: 'strutil.c', from: '#include <ctype.h>', to: '#include <ctype.h>\n#include <stdio.h>' },
          ],
        },
      },
    },
    {
      key: 'q5',
      type: 'free_text',
      concepts: ['c-ownership', 'c-strings', 'c-memory-bugs'],
      file: 'strutil.c',
      task: 'explain-file',
      prompt: 'Explain how `strutil.c` builds its results and who owns them: how trim, split and join size and fill their memory, how the lookup differs from the others, and where one of the helpers writes past what it allocated.',
      rubric: [
        { id: 'trim', point: 'Explains trim skips leading spaces with the skip-space helper (a pointer into the input, no copy), measures the trailing spaces, and returns an owned copy made by the private copy routine.', weight: 2 },
        { id: 'split', point: 'Explains split counts separators to size the pointer array, copies each piece to its own allocation, reports the count through the out parameter, and is released with the list helper (each piece, then the array).', weight: 2 },
        { id: 'join', point: 'Explains join first adds up the piece lengths and the separators between them, allocates that plus one for the terminator, then copies pieces and separators and ends with a NUL.', weight: 2 },
        { id: 'repeat', point: 'Explains repeat allocates length times count with no byte for the terminator and then stores the NUL at index length times count, one byte past the allocation.', weight: 3 },
        { id: 'owner', point: 'States that every function except the skip-space lookup returns memory the caller owns and must free.', weight: 1 },
      ],
      hints: [],
      difficulty: 4,
      verify: {
        evidence: {
          trim: 'strutil.c:7-31 (skip-space, copy_n, str_trim)',
          split: 'strutil.c:70-94, 96-101',
          join: 'strutil.c:46-68',
          repeat: 'strutil.c:33-44 (malloc len*times; out[len*times] = 0)',
          owner: 'strutil.h:7-13, main.c frees',
        },
      },
    },
  ],
};
