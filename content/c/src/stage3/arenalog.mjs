import { readFileSync } from 'node:fs';
import { probe, stdio } from '../stagelib.mjs';

const TESTS = { entries: ['test.c', 'mem.c', 'log.c', 'report.c'] };
const file = (name) => readFileSync(new URL(`../../repos/c-s3-arenalog/files/${name}`, import.meta.url), 'utf8');
const memC = file('mem.c');
const PATCHED_MEM = memC.replace('    return (x + align - 1) & ~(align - 1);', '    return (x + align) & ~(align - 1);');
const LEAK_OUT = '[error] cannot open report "quarterly"\nlive allocations: ';
const FAIL4 = { defines: ['ALLOC_FAIL_AT=4'] };

export default {
  id: 'c-s3-arenalog',
  stage: 3,
  sizeTier: 'medium',
  build: { entries: ['main.c', 'mem.c', 'log.c', 'report.c'], std: 'c17' },
  briefing: {
    about:
      'A small reporting program built on its own memory layer. `mem.c` has a counting heap wrapper (it can be told to fail the Nth allocation) and a bump-pointer arena. `log.c` is a variadic logger that formats into the arena, with a `LOG` macro that drops low-priority messages. `report.c` builds a table with a `goto` cleanup ladder. The Makefile has debug and failure-test modes selected with `-D` flags, and `proposed.patch` is a colleague\'s change to `mem.c`.',
    files: [
      { path: 'mem.h', role: 'The tracked heap, the Arena type and its operations, with the alignment rule in a comment.' },
      { path: 'mem.c', role: 'The live-block counter, the optional failure injection, and the arena operations.' },
      { path: 'log.h', role: 'Log levels, the LOG_LEVEL switch, the Logger type and the LOG macro.' },
      { path: 'log.c', role: 'Variadic formatting into the arena, and the flush that prints the kept lines.' },
      { path: 'report.h', role: 'The Report and Row types and the four operations.' },
      { path: 'report.c', role: 'Opening a report with a cleanup ladder, adding rows, printing and closing.' },
      { path: 'main.c', role: 'Opens a three-row report, adds four rows, prints, logs and checks for leaks.' },
      { path: 'test.c', role: 'Unit tests of the arena, the logger and the report, with their own main.' },
      { path: 'Makefile', role: 'Builds the program and the tests, plus the debug and failtest modes.' },
      { path: 'proposed.patch', role: 'A proposed change to mem.c, as a unified diff with a commit message.' },
    ],
    lessons: ['c-allocators', 'c-errors', 'c-preprocessor', 'c-tools', 'c-memory-bugs', 'c-ownership', 'c-integers'],
    lookFor: [
      'Read `proposed.patch` hunk by hunk: what the old line and the new line each compute.',
      'In `report_open`, number the allocations in order and, for each `goto`, list what is allocated at that moment and what the label below releases.',
      'Read the target-specific variables in the Makefile and say which targets they affect, and what `clean` does before them.',
      'In `log_msg`, follow the `va_list` copies: where each one is started, used and ended.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'ordered_trace',
      concepts: ['c-allocators', 'c-headers-tu'],
      file: 'main.c',
      prompt: 'List the functions defined in `mem.c` that run for the default program, once each, in the order each first starts.',
      answerKey: {
        steps: [
          { file: 'mem.c', name: 'arena_init' },
          { file: 'mem.c', name: 'tracked_malloc' },
          { file: 'mem.c', name: 'arena_strdup' },
          { file: 'mem.c', name: 'arena_alloc' },
          { file: 'mem.c', name: 'align_up' },
          { file: 'mem.c', name: 'arena_used' },
          { file: 'mem.c', name: 'arena_free' },
          { file: 'mem.c', name: 'tracked_free' },
          { file: 'mem.c', name: 'tracked_live' },
        ],
      },
      hints: ['The logger\'s own arena is set up before the report is opened.'],
      difficulty: 3,
      verify: {
        trace: {
          probes: [
            stdio('mem.c', '#include "mem.h"'),
            probe('mem.c', 'void *tracked_malloc(size_t n) {', 'tracked_malloc'),
            probe('mem.c', 'void tracked_free(void *p) {', 'tracked_free'),
            probe('mem.c', 'size_t tracked_live(void) {', 'tracked_live'),
            probe('mem.c', 'static size_t align_up(size_t x, size_t align) {', 'align_up'),
            probe('mem.c', 'int arena_init(Arena *a, size_t cap) {', 'arena_init'),
            probe('mem.c', 'void *arena_alloc(Arena *a, size_t n, size_t align) {', 'arena_alloc'),
            probe('mem.c', 'char *arena_strdup(Arena *a, const char *s) {', 'arena_strdup'),
            probe('mem.c', 'size_t arena_used(const Arena *a) {', 'arena_used'),
            probe('mem.c', 'void arena_free(Arena *a) {', 'arena_free'),
          ],
        },
      },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['c-errors', 'c-memory-bugs', 'c-allocators', 'c-preprocessor'],
      file: 'main.c',
      prompt:
        'Suppose `#define ALLOC_FAIL_AT 4` is added at the top of `mem.c`, so that the fourth allocation fails. The report cannot open, and the last line says `live allocations: 1`. Click the line, in the file that opens the report, that leaves the allocation behind.',
      answerKey: { file: 'report.c', range: [31, 32] },
      hints: ['Number the allocations in the order they happen and see which are released by the labels below.'],
      difficulty: 4,
      verify: {
        fix: { file: 'report.c', line: 32, text: '    tracked_free(r);\n    return NULL;' },
        check: { ...FAIL4, output: `${LEAK_OUT}0` },
      },
    },
    {
      key: 'q3',
      type: 'mcq',
      concepts: ['c-allocators', 'c-tools'],
      file: 'proposed.patch',
      prompt: 'Suppose `proposed.patch` is applied to `mem.c`. Reading its new expression and `test.c`, what happens when the tests are built against it and run?',
      choices: [
        'Every test still passes; the patch only changes how much slack the arena leaves.',
        'The first test fails, because an 8-byte block now lands at offset 16.',
        'The first test passes, then the full-arena test fails, because even an empty arena cannot hand out a block as large as itself.',
        'The build fails, because `align_up` is declared `static`.',
      ],
      answerKey: { correct: 2 },
      hints: ['Evaluate the new expression for an offset that is already aligned, including an alignment of 1.'],
      difficulty: 4,
      verify: {
        checks: [{ ...TESTS, files: { 'mem.c': PATCHED_MEM }, output: 'ok arena_alignment', trap: 'unreachable' }],
        reasoning: 'With (x + align) & ~(align - 1): align_up(0,1) = 1, so alloc(16,1) in a 16-byte arena starts at 1 and 16 > 16 - 1 fails; test_arena_alignment still passes (offsets 1 -> used 2, then align_up(2,8) = 8, used 16).',
      },
    },
    {
      key: 'q4',
      type: 'short_answer',
      concepts: ['c-allocators'],
      file: 'main.c',
      prompt: 'The table line printed by `main.c` ends with `arena N of 128 bytes`. What is N? Work it out from the row labels and the arena code.',
      answerKey: { accept: ['17'], match: 'number' },
      hints: ['Labels are copied with their terminating NUL, one byte alignment.'],
      difficulty: 3,
      verify: {
        checks: [{ output: 'quarterly (3 of 3 rows, arena 17 of 128 bytes)\n  north     100\n  south     200\n  east      300\n[info] added north\n[info] added south\n[info] added east\n[warn] row 3 (west) not added\nlive allocations: 0' }],
      },
    },
    {
      key: 'q5',
      type: 'mcq',
      concepts: ['c-tools', 'c-preprocessor', 'c-errors'],
      file: 'Makefile',
      prompt: 'You run `make failtest`. Read the Makefile and `test.c`: what happens?',
      choices: [
        'Every test prints ok and the test program exits normally.',
        'The only test that is built runs and stops the program with a failed assertion, so no ok line is printed.',
        'The build fails, because `ALLOC_FAIL_AT` is not defined in any source file.',
        'Only `arenalog` is rebuilt, in debug mode, and no test runs.',
      ],
      answerKey: { correct: 1 },
      hints: ['The target-specific variable is added to CFLAGS for this target and its prerequisites.'],
      difficulty: 4,
      verify: {
        checks: [{ ...TESTS, defines: ['ALLOC_FAIL_AT=3'], output: '', trap: 'unreachable' }],
        reasoning: 'Makefile: "failtest: CFLAGS += -DALLOC_FAIL_AT=4" applies to failtest and its prerequisites (clean, arenatest and their objects); the recipe runs ./arenatest. test.c compiles test_open_failure_releases_everything only when ALLOC_FAIL_AT is defined; main() then runs only test_open_failure_releases_everything; the third allocation (rows) fails and, with the leak in report_open, its assert on tracked_live() fails (GNU make manual, "Target-specific Variable Values").',
      },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['c-preprocessor', 'c-allocators', 'c-parsing'],
      file: 'log.c',
      task: 'data-flow',
      prompt:
        'Follow `LOG(&lg, LOG_INFO, "added %s", labels[i])` from `main.c` to the line printed by `log_flush`: what the macro expands to and when it does nothing, how the message is measured and written with a variable argument list, where the text lives, and what happens to a message when the logger is full.',
      graderContext: [
        { file: 'log.c', name: 'log_msg' },
        { file: 'log.c', name: 'log_flush' },
        { file: 'mem.c', name: 'arena_alloc' },
      ],
      rubric: [
        { id: 'macro', point: 'Explains LOG expands to a do { } while (0) block that compares the level with LOG_LEVEL (info by default, changeable with -D) and calls log_msg only when the level is high enough, so a debug message is not even formatted.', weight: 2 },
        { id: 'valist', point: 'Explains log_msg uses va_start and va_copy so the format can be walked twice: vsnprintf with a null buffer measures the message, and a second vsnprintf on the copy writes it; both lists are ended with va_end.', weight: 3 },
        { id: 'store', point: 'Explains the line is stored in the logger arena: arena_alloc gives prefix plus message plus one byte, the level prefix and a space are written first, and the pointer is kept in lines[].', weight: 2 },
        { id: 'full', point: 'Explains when LOG_KEEP lines are already kept (or the arena has no room) the message is counted in dropped instead of stored, and log_flush reports the number.', weight: 2 },
        { id: 'flush', point: 'Explains log_flush prints each kept line with puts, then resets the count and dropped counter, while the arena memory stays in use until arena_free.', weight: 1 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          macro: 'log.h:9-13 (LOG_LEVEL default), log.h:29-35 (LOG macro), main.c:19-31',
          valist: 'log.c:15-33 (va_start, va_copy, two vsnprintf, va_end)',
          store: 'log.c:25-31, mem.c:45-52',
          full: 'log.c:23-24, 35-44',
          flush: 'log.c:35-44, main.c:36-37',
        },
      },
    },
  ],
};
