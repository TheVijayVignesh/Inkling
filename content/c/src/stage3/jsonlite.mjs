import { readFileSync } from 'node:fs';
import { drv, probe, stdio } from '../stagelib.mjs';

const JSON_H = ['"json.h"'];
const parseC = readFileSync(new URL('../../repos/c-s3-jsonlite/files/parse.c', import.meta.url), 'utf8');
const ITEM = '        if (item == NULL) {\n            return NULL;\n        }';
const variant = (body) => parseC.replace(ITEM, `        if (item == NULL) {\n${body}\n        }`);
const LEAK = '  JValue *v = json_parse("[1, 2, ?]", NULL);\n  printf("%d live=%zu\\n", v == NULL, json_live());';

export default {
  id: 'c-s3-jsonlite',
  stage: 3,
  sizeTier: 'medium',
  build: { entries: ['main.c', 'cursor.c', 'parse.c', 'value.c', 'dump.c'], std: 'c17' },
  briefing: {
    about:
      'A small JSON reader. `json_parse` turns text into a tree of tagged-union nodes (null, bool, number, string, array, object) with a recursive-descent parser over a cursor; `json_free` releases a tree, `json_get` looks a key up and `json_dump` prints it. `json_live` counts nodes still allocated. `main.c` parses five documents, three of them invalid, and `test.c` is the test suite.',
    files: [
      { path: 'json.h', role: 'The public API: the JValue tagged union, JError and the five operations.' },
      { path: 'cursor.h', role: 'The Cursor type and its helper declarations.' },
      { path: 'cursor.c', role: 'Peek, advance, skip whitespace and eat a character or word.' },
      { path: 'internal.h', role: 'Node builders shared by the parser and the value code, with their ownership rules.' },
      { path: 'value.c', role: 'Node creation, the live counter, push and set, recursive free and lookup.' },
      { path: 'parse.c', role: 'The recursive-descent parser: one function per grammar rule, plus error recording.' },
      { path: 'dump.c', role: 'Prints a tree as compact JSON.' },
      { path: 'main.c', role: 'Parses five documents and prints the tree or the error, and the live node count.' },
      { path: 'test.c', role: 'Unit tests with their own main.' },
      { path: 'Makefile', role: 'Builds the demo and the tests from the library objects.' },
    ],
    lessons: ['c-parsing', 'c-enums-unions', 'c-ownership', 'c-errors', 'c-memory-bugs', 'c-malloc'],
    lookFor: [
      'In `parse.c`, list the grammar rule each function handles, and which of them call `parse_value` again.',
      'For every `return` that leaves a function early with NULL, write down which allocations are alive at that moment and who releases them.',
      'Compare how `parse_object` and `parse_array` leave through their error exits.',
      'Read the comment in `internal.h` about ownership, then check each call to `jv_push` and `jv_set` against it.',
      'Look at what `fail` keeps from the second error and later ones.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'ordered_trace',
      concepts: ['c-parsing', 'c-functions', 'c-headers-tu'],
      file: 'main.c',
      prompt:
        'List the functions defined in `parse.c` that run for the default program, once each, in the order each first starts.',
      answerKey: {
        steps: [
          { file: 'parse.c', name: 'json_parse' },
          { file: 'parse.c', name: 'parse_value' },
          { file: 'parse.c', name: 'parse_object' },
          { file: 'parse.c', name: 'parse_string' },
          { file: 'parse.c', name: 'parse_array' },
          { file: 'parse.c', name: 'parse_number' },
          { file: 'parse.c', name: 'parse_literal' },
          { file: 'parse.c', name: 'fail' },
        ],
      },
      hints: ['The first document starts with a brace; follow it from its first key to its last value.'],
      difficulty: 3,
      verify: {
        trace: {
          probes: [
            stdio('parse.c', '#include <ctype.h>'),
            probe('parse.c', 'static void *fail(Cursor *c, const char *message) {', 'fail'),
            probe('parse.c', 'static char *parse_string(Cursor *c) {', 'parse_string'),
            probe('parse.c', 'static JValue *parse_number(Cursor *c) {', 'parse_number'),
            probe('parse.c', 'static JValue *parse_literal(Cursor *c) {', 'parse_literal'),
            probe('parse.c', 'static JValue *parse_array(Cursor *c, int depth) {', 'parse_array'),
            probe('parse.c', 'static JValue *parse_object(Cursor *c, int depth) {', 'parse_object'),
            probe('parse.c', 'static JValue *parse_value(Cursor *c, int depth) {', 'parse_value'),
            probe('parse.c', 'JValue *json_parse(const char *text, JError *err) {', 'json_parse'),
          ],
        },
      },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['c-memory-bugs', 'c-ownership', 'c-errors'],
      file: 'main.c',
      prompt:
        'After the third document fails to parse, the program reports 3 live nodes, and the number never returns to zero although every successful tree was freed. Click the line in the parser that is responsible.',
      answerKey: { file: 'parse.c', range: [121, 121] },
      hints: ['Count what the array has already built when an element fails to parse.', 'Compare this exit with the other exits of the same function.'],
      difficulty: 3,
      verify: {
        fix: { file: 'parse.c', line: 121, text: '            json_free(arr);\n            return NULL;' },
        check: drv(JSON_H, LEAK, '1 live=0'),
      },
    },
    {
      key: 'q3',
      type: 'short_answer',
      concepts: ['c-parsing', 'c-errors'],
      file: 'main.c',
      prompt: 'The fourth document, `{"a": [10, 20, oops]}`, is rejected. What byte offset does the program print after `error at`? Count from 0 at the opening brace.',
      answerKey: { accept: ['15'], match: 'number' },
      hints: ['The error is recorded where the cursor stands when the bad word is first looked at.'],
      difficulty: 3,
      verify: {
        checks: [
          drv(JSON_H, '  JError err = {0, NULL};\n  json_parse("{\\"a\\": [10, 20, oops]}", &err);\n  printf("%zu %s\\n", err.offset, err.message);', '15 unexpected character'),
        ],
      },
    },
    {
      key: 'q4',
      type: 'mcq',
      concepts: ['c-errors', 'c-ownership', 'c-memory-bugs'],
      file: 'parse.c',
      prompt: 'Which change is the smallest correct fix for the leak after a failed array element?',
      choices: [
        'Call `json_free(item)` before returning from the failed-element branch.',
        'Call `json_free` on the array node being built before returning from the failed-element branch.',
        'Call `free` on the array node being built, and leave its items alone.',
        'Remove the early return, so the loop goes on and the array is returned with the items it has.',
      ],
      answerKey: { correct: 1 },
      hints: ['In that branch, one pointer is NULL and the other owns a partly filled tree.'],
      difficulty: 4,
      verify: {
        checks: [
          drv(JSON_H, LEAK, '1 live=0', { files: { 'parse.c': variant('            json_free(arr);\n            return NULL;')} }),
          drv(JSON_H, LEAK, '1 live=3', { files: { 'parse.c': variant('            json_free(item);\n            return NULL;') } }),
          drv(JSON_H, LEAK, '1 live=3', { files: { 'parse.c': variant('            free(arr);\n            return NULL;') } }),
        ],
        reasoning: 'Run results: freeing the array with json_free leaves live=0; json_free(item) frees NULL (a no-op) and leaves 3 nodes; free(arr) releases the node but not items/array (the live counter stays 3, and the items array leaks). The fourth option keeps parsing after an error and returns a tree for invalid input (the error would be lost).',
      },
    },
    {
      key: 'q5',
      type: 'multi_select',
      concepts: ['c-ownership', 'c-enums-unions', 'c-malloc'],
      file: 'internal.h',
      prompt: 'Which statements about ownership in this library are true? Select all that apply.',
      choices: [
        'After `jv_push` returns 0, the array owns the item, and `json_free` on the array frees it.',
        'When `jv_push` fails, the caller still owns the item and must free it.',
        'A J_STR node points into the input text, so the input must outlive the tree.',
        '`json_free(NULL)` is allowed, which is why the error exit of `parse_object` can free `key` and `val` without testing them.',
        '`json_live` counts the bytes in use by the tree.',
        'After a successful `json_parse`, the caller owns the root and must call `json_free` on it once.',
      ],
      answerKey: { correct: [0, 1, 3, 5] },
      hints: ['Read the comment above the builders and the code of the free function.'],
      difficulty: 4,
      verify: {
        checks: [
          drv(JSON_H, '  char text[16] = "\\"abc\\"";\n  JValue *v = json_parse(text, NULL);\n  text[1] = \'X\';\n  json_free(NULL);\n  printf("%s %zu\\n", v->as.string, json_live());\n  json_free(v);\n  printf("%zu\\n", json_live());', 'abc 1\n0'),
        ],
        reasoning: 'internal.h:6-7 documents ownership transfer only on return 0; parse.c:124-128 frees item and arr when jv_push fails; value.c json_free ends with a NULL test; parse.c parse_object `bad:` calls free(key) and json_free(val) which may be NULL; json_live increments in jv_new and decrements per node freed (nodes, not bytes); the string copy is made by parse_string (malloc), shown by the check.',
      },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['c-parsing', 'c-ownership', 'c-errors'],
      file: 'parse.c',
      task: 'data-flow',
      prompt:
        'Follow the text `{"a": [10, 20, oops]}` from the call to `json_parse` until the caller gets NULL: how the parser descends, how the error is recorded and reported, and what is released on the way and what is not.',
      graderContext: [
        { file: 'parse.c', name: 'json_parse' },
        { file: 'parse.c', name: 'parse_value' },
        { file: 'parse.c', name: 'parse_object' },
        { file: 'parse.c', name: 'parse_array' },
        { file: 'parse.c', name: 'fail' },
        { file: 'value.c', name: 'json_free' },
      ],
      rubric: [
        { id: 'descent', point: 'Explains json_parse creates a Cursor and calls parse_value, which looks at the next character to choose object, array, string, literal or number, and nested values call parse_value again with a larger depth (limit 16).', weight: 2 },
        { id: 'record', point: 'Explains fail stores only the first message and the offset (the cursor position minus the start) in the Cursor and returns NULL, and json_parse copies them into the caller JError.', weight: 2 },
        { id: 'unwind', point: 'Explains NULL travels back up through each caller, and parse_object reaches its bad label, which frees the pending key, the pending value and the object itself with json_free.', weight: 2 },
        { id: 'leak', point: 'Explains parse_array returns NULL on a failed element without freeing the array it was building, so that array and the two numbers already parsed stay allocated (three live nodes).', weight: 3 },
        { id: 'owner', point: 'Explains nodes are counted by jv_new and json_free, jv_push and jv_set take ownership only on success, and json_free frees children recursively.', weight: 1 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          descent: 'parse.c:194-228 (parse_value), 230-246 (json_parse)',
          record: 'parse.c:12-18 (fail), 230-246 (json_parse copies it to err)',
          unwind: 'parse.c:140-191 (parse_object, bad: label)',
          leak: 'parse.c:108-137 (line 121 returns without freeing arr) and main.c output "live nodes: 3"',
          owner: 'value.c:12-35, 58-87, internal.h:6-12',
        },
      },
    },
  ],
};
