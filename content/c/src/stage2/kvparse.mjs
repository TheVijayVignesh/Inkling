import { drv } from '../stagelib.mjs';

const KV = ['"kv.h"'];
const cases = ['=5\\n', '[]\\n', 'name = \\n', '; comment = 4\\n', 'k=0x10\\n', '  key  =  7  \\n'];
export default {
  id: 'c-s2-kvparse',
  stage: 2,
  sizeTier: 'small',
  build: { entries: ['main.c', 'kv.c'], std: 'c17' },
  briefing: {
    about:
      'A reader for INI-style settings: `[section]` headers, `key = number` lines, and comments that start with `;` or `#`. `kv_parse` fills an array of entries and reports the first bad line; `kv_get` looks an entry up by section and key. `main.c` parses a built-in sample, prints every entry and looks two of them up.',
    files: [
      { path: 'kv.h', role: 'The KvEntry record, the name length limit and the two public functions with their contract.' },
      { path: 'kv.c', role: 'Line splitting, trimming, number parsing, section tracking, the parser and the lookup.' },
      { path: 'main.c', role: 'Parses a sample configuration, prints the entries and checks two lookups.' },
    ],
    lessons: ['c-parsing', 'c-strings', 'c-errors', 'c-io-basics', 'c-integers'],
    lookFor: [
      'Follow one line of text from the input through each trimming step to the moment its key and value are stored.',
      'List the conditions that jump to the error label, and say what each one is protecting against.',
      'Follow the key text from an input line to the stored entry, and then to the strings that `main.c` hands to the lookup.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'short_answer',
      concepts: ['c-parsing', 'c-strings'],
      file: 'main.c',
      prompt: 'Type, exactly as printed, the first line of output of `main.c`.',
      answerKey: { accept: ['net.port =8080'], match: 'exact' },
      hints: ['Look at which characters end up in the key before the equals sign was overwritten.'],
      difficulty: 3,
      verify: { checks: [{ output: 'net.port =8080\nnet.retries=3\nui.width   =120\nnet.port: missing\nui.width: missing' }] },
    },
    {
      key: 'q2',
      type: 'mcq',
      concepts: ['c-parsing', 'c-errors'],
      file: 'kv.c',
      prompt: 'The text is `[a]` on line 1 and `retries = 12abc` on line 2. After `strtol` converts the value text, where does its end pointer point, and what does `kv_parse` do?',
      choices: [
        'At the `a`; the line is rejected and the function returns -1 with line 2 reported.',
        'At the terminating NUL; the value 12 is stored.',
        'At the `a`; 12 is stored and the rest of the line is ignored.',
        'At the start of the text; the value 0 is stored.',
      ],
      answerKey: { correct: 0 },
      hints: ['The parser requires the end pointer to land on the terminating NUL.'],
      difficulty: 2,
      verify: {
        checks: [
          drv(
            KV,
            '  char text[64] = "";\n  size_t n = fread(text, 1, sizeof text - 1, stdin);\n  text[n] = \'\\0\';\n  KvEntry e[4];\n  int bad = 0;\n  int rc = kv_parse(text, e, 4, &bad);\n  printf("%d %d\\n", rc, bad);',
            '-1 2',
            { stdin: '[a]\nretries = 12abc\n' },
            '',
          ),
        ],
        reasoning: 'strtol (C17 7.22.1.4p8) stores in *endptr a pointer to the final string, the first character not converted: "abc" begins at the a; parse_number (kv.c:26-35) rejects *end != 0.',
      },
    },
    {
      key: 'q3',
      type: 'multi_select',
      concepts: ['c-parsing', 'c-errors'],
      file: 'kv.c',
      prompt: 'Which of these single lines does `kv_parse` reject, returning -1? Select all that apply.',
      choices: [
        'A line holding only `=5`.',
        'A section header with an empty name, `[]`.',
        'A line with a key and an equals sign but nothing after it, `name =`.',
        'A comment line, `; comment = 4`.',
        'A value written as `0x10`, in `k=0x10`.',
        'Spaces on both sides of everything, `  key  =  7  `.',
      ],
      answerKey: { correct: [0, 1, 2, 4] },
      hints: ['Parse each line by hand: classify it, then ask what `strtol` with base 10 does.'],
      difficulty: 4,
      verify: {
        checks: [
          drv(
            KV,
            `  const char *cases[] = {"${cases.join('", "')}"};\n  for (size_t i = 0; i < sizeof cases / sizeof cases[0]; i++) {\n    KvEntry e[2];\n    int bad = 0;\n    printf("%d ", kv_parse(cases[i], e, 2, &bad));\n  }\n  printf("\\n");`,
            '-1 -1 -1 0 -1 1',
          ),
        ],
      },
    },
    {
      key: 'q4',
      type: 'click_line',
      concepts: ['c-parsing', 'c-strings'],
      file: 'main.c',
      prompt: 'Looking up `net` and `port` fails although the sample text has that setting. Click the line in the parser that stores the wrong text.',
      answerKey: { file: 'kv.c', range: [76, 76] },
      hints: ['Compare how the section name, the key and the value are cleaned before they are stored.'],
      difficulty: 3,
      verify: {
        fix: { file: 'kv.c', line: 76, text: '        snprintf(out[count].key, KV_NAME, "%s", trim_end(s));' },
        check: drv(KV, '  KvEntry e[2];\n  int bad = 0;\n  long v = 0;\n  int n = kv_parse("[net]\\nport = 80\\n", e, 2, &bad);\n  printf("%d %ld\\n", kv_get(e, (size_t)n, "net", "port", &v), v);', '1 80'),
      },
    },
    {
      key: 'q5',
      type: 'free_text',
      concepts: ['c-parsing', 'c-errors', 'c-strings'],
      file: 'kv.c',
      task: 'explain-file',
      prompt: 'Explain how `kv.c` turns text into entries: how it splits and cleans a line, how it tells a header from a setting, how a number is checked, what happens on a bad line, and why the lookups in `main.c` print `missing`.',
      rubric: [
        { id: 'lines', point: 'Explains the text is walked one line at a time using strcspn for the line length, each line is copied into a bounded buffer and counted, then its ends are trimmed.', weight: 2 },
        { id: 'classify', point: 'Explains blank lines and lines starting with ; or # are skipped, a line starting with [ is a header whose name (up to the ]) becomes the current section until the next header, and anything else needs an = with a non-empty key.', weight: 2 },
        { id: 'number', point: 'Explains parse_number uses strtol with errno cleared and rejects a value if nothing converted, if the end pointer is not at the terminating NUL, or if errno is ERANGE.', weight: 2 },
        { id: 'error', point: 'Explains every rejection jumps to the bad label, which stores the 1-based line number through bad_line and returns -1 (entries stored earlier stay in the array).', weight: 2 },
        { id: 'bug', point: 'Explains the key keeps its trailing spaces because only the whole line was trimmed at its end, so "port " is stored and kv_get compares "port" with it and finds nothing.', weight: 3 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          lines: 'kv.c:37-58 (strcspn, memcpy, lineno++, trim_end(trim_start))',
          classify: 'kv.c:56-72',
          number: 'kv.c:26-35',
          error: 'kv.c:63, 72, 81-83',
          bug: 'kv.c:73-76 and main.c output "net.port =8080"',
        },
      },
    },
  ],
};
