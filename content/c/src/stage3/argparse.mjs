import { readFileSync } from 'node:fs';
import { drv, probe, stdio } from '../stagelib.mjs';

const AA = ['"args.h"'];
const TESTS = { entries: ['test.c', 'args.c', 'usage.c', 'config.c'] };
const argsC = readFileSync(new URL('../../repos/c-s3-argparse/files/args.c', import.meta.url), 'utf8');
const BUG = '        if (opts[i].long_name != NULL && strncmp(opts[i].long_name, name, len) == 0) {';
const FIXED = '        if (opts[i].long_name != NULL && strlen(opts[i].long_name) == len && strncmp(opts[i].long_name, name, len) == 0) {';
const FIXED_ARGS = argsC.replace(BUG, FIXED);
const PREFIX =
  '  int v = 0;\n  const Option opts[] = {OPT_FLAG_(\'v\', "verbose", v, "more")};\n  char *argv[] = {"t", "--ver"};\n  ArgsResult r = args_parse(opts, ARRAY_LEN(opts), 2, argv);\n  printf("%s %d\\n", args_status_text(r.status), v);';

export default {
  id: 'c-s3-argparse',
  stage: 3,
  sizeTier: 'medium',
  build: { entries: ['main.c', 'args.c', 'usage.c', 'config.c'], std: 'c17' },
  briefing: {
    about:
      'A declarative command line parser. A program lists its options in a table (short name, long name, kind, target variable, optional hook) built with small macros, and `args_parse` walks `argv` filling the targets. `main.c` runs five simulated command lines through it and prints the result and the exit code for each; `test.c` holds the unit tests.',
    files: [
      { path: 'args.h', role: 'The Option table type, the table-building macros, the status codes and the parser interface.' },
      { path: 'args.c', role: 'Option lookup, applying a value by kind, and the main loop over argv.' },
      { path: 'usage.c', role: 'The usage text, the status-to-exit-code mapping and the status names.' },
      { path: 'config.h', role: 'The Config struct that the sample program fills.' },
      { path: 'config.c', role: 'Defaults, the define hook and the printer for Config.' },
      { path: 'main.c', role: 'Builds a table for a Config and runs five simulated command lines.' },
      { path: 'test.c', role: 'Unit tests of the parser with their own main.' },
      { path: 'Makefile', role: 'Builds the tool and the tests; objects depend on args.h or config.h.' },
    ],
    lessons: ['c-function-pointers', 'c-preprocessor', 'c-errors', 'c-strings', 'c-parsing', 'c-tools'],
    lookFor: [
      'Expand one of the table macros by hand and compare the result with the fields of the Option struct, in order.',
      'In the option loop, track the index `i` through a short option with a separate value, an attached value and a long option with `=`.',
      'Read how a long option name is compared with the table, and compare the comparison with the comment on the field in `args.h`.',
      'Find the one place a hook is called, and where its user data comes from.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'ordered_trace',
      concepts: ['c-function-pointers', 'c-functions', 'c-headers-tu'],
      file: 'main.c',
      prompt:
        'List the functions defined in `args.c`, `usage.c` and `config.c` that run for the default program, once each, in the order each first starts.',
      answerKey: {
        steps: [
          { file: 'config.c', name: 'config_init' },
          { file: 'args.c', name: 'args_parse' },
          { file: 'args.c', name: 'find_short' },
          { file: 'args.c', name: 'apply' },
          { file: 'args.c', name: 'find_long' },
          { file: 'config.c', name: 'config_add_define' },
          { file: 'args.c', name: 'stop' },
          { file: 'usage.c', name: 'args_exit_code' },
          { file: 'config.c', name: 'config_print' },
          { file: 'usage.c', name: 'args_status_text' },
          { file: 'usage.c', name: 'args_usage' },
        ],
      },
      hints: ['Follow the first command line completely before the second one starts.'],
      difficulty: 4,
      verify: {
        trace: {
          probes: [
            stdio('args.c', '#include "args.h"'),
            probe('args.c', 'static const Option *find_short(const Option *opts, size_t n, char c) {', 'find_short'),
            probe('args.c', 'static const Option *find_long(const Option *opts, size_t n, const char *name, size_t len) {', 'find_long'),
            probe('args.c', 'static ArgsResult stop(ArgsStatus status, const char *arg, int index) {', 'stop'),
            probe('args.c', 'static int apply(const Option *o, const char *value) {', 'apply'),
            probe('args.c', 'ArgsResult args_parse(const Option *opts, size_t nopts, int argc, char **argv) {', 'args_parse'),
            probe('usage.c', 'void args_usage(const Option *opts, size_t nopts, const char *prog) {', 'args_usage'),
            probe('usage.c', 'int args_exit_code(ArgsStatus status) {', 'args_exit_code'),
            { file: 'usage.c', from: 'const char *args_status_text(ArgsStatus status) {', to: 'const char *args_status_text(ArgsStatus status) {\n    puts("\\n@@trace args_status_text");' },
            probe('config.c', 'void config_init(Config *cfg) {', 'config_init'),
            probe('config.c', 'int config_add_define(const char *kv, void *user) {', 'config_add_define'),
            probe('config.c', 'void config_print(const Config *cfg) {', 'config_print'),
          ],
        },
      },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['c-strings', 'c-parsing', 'c-errors'],
      file: 'main.c',
      prompt:
        'The third command line, `--ver x.txt`, is accepted as if it said `--verbose`, but the header says long names must match exactly. Click the line in the parser that lets the short name through.',
      answerKey: { file: 'args.c', range: [19, 19] },
      hints: ['What does a bounded string comparison say when the second string is shorter than the first?'],
      difficulty: 3,
      verify: {
        fix: { file: 'args.c', line: 19, text: FIXED },
        check: drv(AA, PREFIX, 'unknown option 0'),
      },
    },
    {
      key: 'q3',
      type: 'multi_select',
      concepts: ['c-tools', 'c-parsing'],
      file: 'test.c',
      prompt: 'Read `test.c` as a specification. Which behaviours does it pin down (a change that broke one of them would make a test fail)? Select all that apply.',
      choices: [
        'A short option may carry its value attached to it, as in `-n7`.',
        'A lone `--` ends option parsing, and what follows is not read as options.',
        'An option that needs a value, given last on the line, is reported as missing a value.',
        'A long option may carry its value after an equals sign, as in `--output=x`.',
        'A `-v` that appears after a file name is still read as the verbose flag.',
      ],
      answerKey: { correct: [0, 1, 2] },
      hints: ['Match each choice to a test function name, then to the argv array it uses.'],
      difficulty: 4,
      verify: {
        checks: [
          { ...TESTS, files: { 'args.c': FIXED_ARGS }, output: 'ok flags_and_values\nok missing_value\nok bad_number\nok double_dash_ends_options\nok long_names_are_exact' },
          drv(AA, '  int v = 0;\n  const char *out = "-";\n  const Option opts[] = {OPT_FLAG_(\'v\', "verbose", v, "more"), OPT_STR_(\'o\', "output", out, "file")};\n  char *argv[] = {"t", "a.txt", "-v"};\n  ArgsResult r = args_parse(opts, ARRAY_LEN(opts), 3, argv);\n  printf("%d %d\\n", v, r.first_positional);', '0 1'),
        ],
        reasoning: 'test.c: test_flags_and_values uses -n7, --output x.out; test_missing_value uses --count last; test_double_dash_ends_options uses "--" then -v. No test passes --name=value (the equals form appears only in main.c), and the check shows -v after a file name is not parsed (first_positional stops at 1).',
      },
    },
    {
      key: 'q4',
      type: 'mcq',
      concepts: ['c-preprocessor', 'c-structs'],
      file: 'args.h',
      prompt: 'What does the table entry `OPT_INT_(\'n\', "count", cfg.count, "how many times")` become after the preprocessor has run?',
      choices: [
        'A call to a function named OPT_INT_ that returns an Option.',
        'An Option with kind OPT_FLAG, because the short name is a single letter.',
        'An initialiser for an Option with kind OPT_INT, the address of `cfg.count` as target and a null hook.',
        'An Option that holds a copy of the current value of `cfg.count`.',
      ],
      answerKey: { correct: 2 },
      hints: ['Substitute the four arguments into the macro body, in the order of the Option fields.'],
      difficulty: 2,
      verify: {
        checks: [
          drv(AA, '  int count = 5;\n  Option o = OPT_INT_(\'n\', "count", count, "times");\n  printf("%d %d %d %d\\n", o.kind == OPT_INT, o.target == &count, o.hook == NULL, o.short_name == \'n\');', '1 1 1 1'),
        ],
      },
    },
    {
      key: 'q5',
      type: 'short_answer',
      concepts: ['c-errors', 'c-parsing'],
      file: 'main.c',
      prompt: 'For the fourth command line, `tool4 -n`, which words does the program print for the status (the text before the argument in brackets)?',
      answerKey: { accept: ['missing value'], match: 'text' },
      hints: ['Check what the loop does when `-n` needs a value and no argument follows.'],
      difficulty: 2,
      verify: { checks: [{ output: 'tool1: ok, exit 0\n  verbose=1 help=0 count=3 output=out.txt defines=2 [A=1] [B=2]\n  file: a.txt\n  file: b.txt\ntool2: bad value (--count), exit 2\ntool3: ok, exit 0\n  verbose=1 help=0 count=1 output=- defines=0\n  file: x.txt\ntool4: missing value (-n), exit 2\ntool5: ok, exit 0\n  verbose=0 help=1 count=1 output=- defines=0\n  file: -v\nusage: tool5 [options] [files]\n  -v, --verbose  print more\n  -h, --help     show this text\n  -n, --count    how many times\n  -o, --output   output file\n  -D, --define   add KEY=VALUE' }] },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['c-function-pointers', 'c-parsing', 'c-strings'],
      file: 'args.c',
      task: 'data-flow',
      prompt:
        'Follow the first command line of `main.c` through `args_parse` into the `Config` that is printed: how each kind of argument is recognised, where its value comes from, how it reaches the target variable (including the define hook), where parsing stops, and why the third command line is wrongly accepted.',
      graderContext: [
        { file: 'args.c', name: 'args_parse' },
        { file: 'args.c', name: 'find_short' },
        { file: 'args.c', name: 'find_long' },
        { file: 'args.c', name: 'apply' },
        { file: 'config.c', name: 'config_add_define' },
      ],
      rubric: [
        { id: 'forms', point: 'Explains args_parse skips argv[0] and classifies each argument: -- ends options, anything not starting with - (or a lone -) ends them, a leading -- is a long option with an optional =value, otherwise a short option with an optional attached value.', weight: 2 },
        { id: 'value', point: 'Explains a kind other than flag takes its value from the attached text or, if none, from the next argument (index advanced), with a check that a next argument exists (i + 1 against argc).', weight: 2 },
        { id: 'apply', point: 'Explains apply switches on the option kind: a flag stores 1 through the int pointer, an int is parsed with strtol and range checked, a string stores the pointer, and a call kind runs the hook with the table entry user data (the Config).', weight: 2 },
        { id: 'stop', point: 'Explains parsing stops at the first non-option argument or after --, and first_positional is the index where the remaining file names start; the status and offending argument come back in ArgsResult and usage.c maps the status to the exit code (0 or 2).', weight: 1 },
        { id: 'prefix', point: 'Explains find_long compares only len characters with strncmp, so a shorter name such as ver matches the start of verbose; there is no check that the table name has the same length.', weight: 3 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          forms: 'args.c:55-95',
          value: 'args.c:79-89',
          apply: 'args.c:31-53, config.c:16-23',
          stop: 'args.c:55-65, 99-101; usage.c:16-18; main.c output tool1/tool5',
          prefix: 'args.c:19 and the tool3 output "ok, exit 0, verbose=1"',
        },
      },
    },
  ],
};
