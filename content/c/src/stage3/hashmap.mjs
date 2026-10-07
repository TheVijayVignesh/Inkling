import { drv, probe, stdio } from '../stagelib.mjs';

const MAP = ['"map.h"'];
const TESTS = { entries: ['test.c', 'map.c', 'util.c'] };
const GROW40 =
  '  Map *m = map_new();\n  char key[8];\n  int found = 0;\n  for (int i = 0; i < 40; i++) {\n    snprintf(key, sizeof key, "k%d", i);\n    map_put(m, key, i);\n  }\n  for (int i = 0; i < 40; i++) {\n    snprintf(key, sizeof key, "k%d", i);\n    int v = 0;\n    if (map_get(m, key, &v)) found++;\n  }\n  printf("%zu %d\\n", map_count(m), found);\n  map_free(m);';

export default {
  id: 'c-s3-hashmap',
  stage: 3,
  sizeTier: 'medium',
  build: { entries: ['main.c', 'map.c', 'util.c'], std: 'c17' },
  briefing: {
    about:
      'A string-keyed hash map with chained buckets, used by a word counter. `map.h` shows only an opaque `Map` and its operations; `map.c` holds the real layout, the hash, growth and removal. `util.c` has allocation helpers. `main.c` counts the words of a sentence and prints each count; `test.c` holds the unit tests and the `Makefile` builds the program and the tests.',
    files: [
      { path: 'map.h', role: 'The public interface: an opaque Map, a visitor callback type and the operations with their contracts.' },
      { path: 'map.c', role: 'The private Entry and Map structs, hashing, the chain lookup, insert, delete, growth and release.' },
      { path: 'util.h', role: 'Declarations of the two allocation helpers.' },
      { path: 'util.c', role: 'malloc and string copy wrappers that stop the program when memory runs out.' },
      { path: 'main.c', role: 'Splits a sentence into words, counts them with the map and prints the table.' },
      { path: 'test.c', role: 'Unit tests of the map, with their own main.' },
      { path: 'Makefile', role: 'Builds the word counter and the test program, and says which objects depend on which headers.' },
    ],
    lessons: ['c-hash-tables', 'c-ownership', 'c-headers-tu', 'c-function-pointers', 'c-tools', 'c-linked-structures'],
    lookFor: [
      'Start at `main.c` and follow one word through `next_word`, `map_get` and `map_put` into `map.c`; note where each function is declared and where it is defined.',
      'In `slot_for`, work out what the pointer-to-pointer returned is, and how `map_put` and `map_del` use it.',
      'Read the growth step: which buckets does it walk, and where does each entry it moves end up?',
      'Find every place a key string is allocated, copied or freed, and who is responsible each time.',
      'Read the Makefile prerequisites next to the `#include` lines of each source file.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'ordered_trace',
      concepts: ['c-hash-tables', 'c-headers-tu', 'c-function-pointers'],
      file: 'main.c',
      prompt:
        'Start at the entry point and list the functions defined in the file that holds the entry point and in `map.c` that run for the default program, once each, in the order each first starts. Functions of `util.c` do not count.',
      answerKey: {
        steps: [
          { file: 'main.c', name: 'main' },
          { file: 'map.c', name: 'map_new' },
          { file: 'main.c', name: 'next_word' },
          { file: 'map.c', name: 'map_get' },
          { file: 'map.c', name: 'slot_for' },
          { file: 'map.c', name: 'hash_key' },
          { file: 'map.c', name: 'map_put' },
          { file: 'map.c', name: 'rehash' },
          { file: 'map.c', name: 'map_count' },
          { file: 'map.c', name: 'map_buckets' },
          { file: 'map.c', name: 'map_each' },
          { file: 'main.c', name: 'show' },
          { file: 'map.c', name: 'map_free' },
        ],
      },
      hints: ['Remember that a function can start before the function that calls it finishes.'],
      difficulty: 3,
      verify: {
        trace: {
          probes: [
            stdio('map.c', '#include "map.h"'),
            probe('main.c', 'int main(void) {', 'main'),
            probe('main.c', 'static int next_word(const char **text, char *buf, size_t size) {', 'next_word'),
            probe('main.c', 'static void show(const char *key, int value, void *user) {', 'show'),
            probe('map.c', 'static size_t hash_key(const char *s) {', 'hash_key'),
            probe('map.c', 'static Entry **slot_for(const Map *m, const char *key) {', 'slot_for'),
            probe('map.c', 'Map *map_new(void) {', 'map_new'),
            probe('map.c', 'void map_free(Map *m) {', 'map_free'),
            probe('map.c', 'static int rehash(Map *m, size_t new_n) {', 'rehash'),
            probe('map.c', 'int map_put(Map *m, const char *key, int value) {', 'map_put'),
            probe('map.c', 'int map_get(const Map *m, const char *key, int *value) {', 'map_get'),
            probe('map.c', 'size_t map_count(const Map *m) {', 'map_count'),
            probe('map.c', 'size_t map_buckets(const Map *m) {', 'map_buckets'),
            probe('map.c', 'void map_each(const Map *m, MapVisit visit, void *user) {', 'map_each'),
          ],
        },
      },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['c-hash-tables', 'c-linked-structures', 'c-memory-bugs'],
      file: 'main.c',
      prompt:
        'The program prints `distinct=9` but lists only seven words, and the printed counts add up to 13 although the text has 15 words. Click the line in the map implementation that makes words disappear.',
      answerKey: { file: 'map.c', range: [77, 77] },
      hints: ['The count still includes the missing words, so the table lost them while resizing.', 'Compare the number of buckets in the old table with the number the loop visits.'],
      difficulty: 3,
      verify: {
        fix: { file: 'map.c', line: 77, text: '    for (size_t i = 0; i < m->nbuckets; i++) {' },
        check: drv(MAP, GROW40, '40 40'),
      },
    },
    {
      key: 'q3',
      type: 'mcq',
      concepts: ['c-tools', 'c-hash-tables'],
      file: 'test.c',
      prompt: 'Build `test.c` with `map.c` and `util.c` and run it. Which test is the first to fail with the current `map.c`?',
      choices: [
        'The test that checks a replaced value keeps the count at one.',
        'The test that changes its key buffer after inserting.',
        'The test that deletes the same key twice.',
        'The test that inserts 40 keys and reads them all back.',
      ],
      answerKey: { correct: 3 },
      hints: ['The program prints a line for each test it passes, in order.'],
      difficulty: 3,
      verify: {
        checks: [{ ...TESTS, output: 'ok put_and_get\nok replace_keeps_count\nok key_is_copied\nok delete', trap: 'unreachable' }],
      },
    },
    {
      key: 'q4',
      type: 'multi_select',
      concepts: ['c-ownership', 'c-headers-tu'],
      file: 'map.h',
      prompt: 'Which statements about ownership and the header split are true for this map? Select all that apply.',
      choices: [
        'After `map_put(m, buf, 1)` the caller may overwrite `buf`; the map keeps its own copy of the key.',
        'The key pointer given to a visitor may safely be stored by it and used after `map_each` returns, whatever else happens to the map.',
        '`map_del` releases both the entry and the key copy it holds.',
        '`map_free` must walk the chains before it frees the bucket array, or it loses the way to the entries.',
        'The caller of `map_get` owns a string it must free.',
        '`main.c` can read `m->count` directly because it includes `map.h`.',
      ],
      answerKey: { correct: [0, 2, 3] },
      hints: ['Ask for each statement which file can see the layout of Map and who calls malloc for what.'],
      difficulty: 4,
      verify: {
        checks: [
          drv(MAP, '  Map *m = map_new();\n  char buf[8];\n  snprintf(buf, sizeof buf, "one");\n  map_put(m, buf, 1);\n  snprintf(buf, sizeof buf, "two");\n  int v = 0;\n  printf("%d %d\\n", map_get(m, "one", &v), map_get(m, "two", &v));\n  map_free(m);', '1 0'),
          drv(MAP, '  Map *m = map_new();\n  printf("%zu\\n", m->count);', undefined, { error: 'incomplete' }),
        ],
        reasoning: 'map.c:93-109 (map_put stores xstrdup(key)); map.c:120-131 (map_del frees e->key then e); map.c:55-70 (map_free reads m->buckets[i] chains, then frees m->buckets, then m); map.h:20-21 documents the key as valid only during the call; map_get returns a value through an int pointer, no string.',
      },
    },
    {
      key: 'q5',
      type: 'mcq',
      concepts: ['c-tools', 'c-headers-tu'],
      file: 'Makefile',
      prompt: 'You change only `util.h` and run `make wordcount`. What does make do?',
      choices: [
        'It compiles `util.o` and `map.o` again, then links the program again.',
        'It compiles every object again, because a header changed.',
        'It compiles only `util.o`, then links.',
        'It does nothing, because no `.c` file changed.',
      ],
      answerKey: { correct: 0 },
      hints: ['Read the lines that name an object, a colon and the headers.'],
      difficulty: 3,
      verify: {
        reasoning:
          'Makefile lines "map.o: map.h util.h" and "util.o: util.h" add util.h as a prerequisite of map.o and util.o only; main.o depends on map.h (and its own main.c) and is up to date, so make recompiles util.o and map.o (GNU make manual, "Rules" and "Using Implicit Rules": an out-of-date prerequisite triggers the pattern rule %.o: %.c), then relinks wordcount because two of its prerequisites are newer. `#include "util.h"` appears in map.c and util.c only (grep).',
      },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['c-hash-tables', 'c-ownership', 'c-linked-structures'],
      file: 'main.c',
      task: 'data-flow',
      prompt:
        'Follow a word from the sentence in `main.c` to the table the program prints: how it is cut out of the text, how it is stored, what happens to the table when it fills up, and why `distinct=9` is printed while only seven words appear in the listing.',
      graderContext: [
        { file: 'main.c', name: 'next_word' },
        { file: 'map.c', name: 'map_put' },
        { file: 'map.c', name: 'slot_for' },
        { file: 'map.c', name: 'rehash' },
        { file: 'map.c', name: 'map_each' },
      ],
      rubric: [
        { id: 'scan', point: 'Explains next_word copies the next lower-case word into a buffer that is reused, and main looks the old count up with map_get and stores count + 1 with map_put.', weight: 2 },
        { id: 'store', point: 'Explains map_put finds the chain link with slot_for (hash of the key modulo the bucket count, then a walk comparing strings) and, for a new key, stores a strdup copy so reusing the buffer is safe.', weight: 2 },
        { id: 'grow', point: 'Explains that when count times 4 passes bucket count times 3 the table doubles through rehash, which moves each entry to the bucket its hash selects in the larger table.', weight: 2 },
        { id: 'loss', point: 'Explains the rehash loop stops before the last old bucket, so entries there are never moved: they become unreachable (and leak) although count still counts them.', weight: 3 },
        { id: 'print', point: 'Explains map_each walks only the reachable chains, so the lost words are not listed and the printed counts add up to fewer words than were read.', weight: 2 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          scan: 'main.c:19-38 (next_word), main.c:45-50',
          store: 'map.c:35-41, 93-109 (slot_for, xstrdup of the key)',
          grow: 'map.c:72-91, 106-108 (rehash called when count * 4 > nbuckets * 3)',
          loss: 'map.c:77 (i + 1 < m->nbuckets); output "distinct=9" with seven rows',
          print: 'map.c:141-147 (map_each), main.c:54-55',
        },
      },
    },
  ],
};
