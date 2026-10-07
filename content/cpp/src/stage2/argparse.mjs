// cpp-s2-argparse: a small command-line option parser (expected, optional, string_view).
const PRE = '#include <iostream>\n#include "args.hpp"\nint main() {\n';
const probe = (body) => ({ entries: ['probe.cpp', 'args.cpp'], files: { 'probe.cpp': PRE + body + '    return 0;\n}\n' } });
const tp = (file, from) => ({ file, from, to: `${from}\n    puts("@@trace ${/(\w+)\(/.exec(from)[1]}");` });

export default {
  id: 'cpp-s2-argparse',
  stage: 2,
  sizeTier: 'small',
  build: { entries: ['main.cpp', 'args.cpp'], std: 'c++23' },
  run: { output: 'output=report.txt level=1 verbose=yes inputs=a.txt,b.txt\noutput=a.out level=3 verbose=no inputs=-v\nerror: bad number: --level=abc\nerror: unknown flag: --depth=2\nerror: missing value: --output' },
  briefing: {
    about: 'A command-line option parser. `parse_args` takes the arguments as strings and returns either an `Options` value or a `Failure`, using `std::expected` so nothing is thrown. It understands `-v`, `--verbose`, `--output` and `--level`, each value as `--name=value` or `--name value`, and `--` to mean "everything after this is an input". `main.cpp` parses five argument lists and prints each result.',
    files: [
      { path: 'args.hpp', role: 'Options, Failure, Option and the parser declarations.' },
      { path: 'args.cpp', role: 'describe, parse_int, split_option and parse_args.' },
      { path: 'main.cpp', role: 'Parses five sample argument lists and prints the outcome.' },
    ],
    lessons: ['cpp-vocab-types', 'cpp-string', 'cpp-lifetime', 'cpp-streams'],
    lookFor: [
      'How `--name=value` and `--name value` reach the same code, and which variable holds the value in each case.',
      'What the `string_view` fields of `Option` point into, and who owns that memory.',
      'What `parse_int` checks after `from_chars`, and what it does not check.',
      'Each `return std::unexpected(...)` and which error it reports.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'mcq',
      concepts: ['cpp-vocab-types', 'cpp-string'],
      file: 'args.cpp',
      prompt: 'The parser receives these arguments, in order: `-v`, `--level=3`, `in.txt`, `--`, `--output`, `-x`. What result does it produce?',
      choices: [
        'Level 3, verbose, and three inputs: `in.txt`, `--output` and `-x`.',
        'Level 3, verbose, one input `in.txt`; `--output` then fails with a missing value.',
        'It fails with an unknown flag error for `-x`.',
        'Level 3, not verbose, one input `in.txt`.',
      ],
      answerKey: { correct: 0 },
      hints: ['Follow what `inputs_only` does to every argument after `--`.'],
      difficulty: 2,
      verify: {
        checks: [
          { ...probe('    auto p = parse_args({"-v", "--level=3", "in.txt", "--", "--output", "-x"});\n    std::cout << p->level << " " << p->verbose << " " << p->inputs.size() << " " << p->inputs[1] << p->inputs[2] << "\\n";'), output: '3 1 3 --output-x' },
        ],
      },
    },
    {
      key: 'q2',
      type: 'short_answer',
      concepts: ['cpp-vocab-types'],
      file: 'main.cpp',
      prompt: 'The only argument is `--level`, with nothing after it. What exact line does the report print for it?',
      answerKey: { accept: ['error: missing value: --level'], match: 'exact' },
      hints: ['Use the same format as the last line of the sample output, with this flag.'],
      difficulty: 2,
      verify: {
        checks: [
          { ...probe('    auto p = parse_args({"--level"});\n    std::cout << "error: " << describe(p.error().error) << ": " << p.error().arg << "\\n";'), output: 'error: missing value: --level' },
        ],
      },
    },
    {
      key: 'q3',
      type: 'click_line',
      concepts: ['cpp-vocab-types', 'cpp-string'],
      file: 'args.hpp',
      prompt: 'The tool accepts `--level=12x` and carries on with level 12, when it should refuse the number. Click the line that lets it through.',
      answerKey: { file: 'args.cpp', range: [17, 17] },
      hints: ['Think about what `from_chars` reports through the pointer it returns.'],
      difficulty: 3,
      verify: {
        fix: { file: 'args.cpp', line: 17, text: '    if (result.ec != std::errc() || result.ptr != text.data() + text.size()) {' },
        check: { ...probe('    auto p = parse_args({"--level=12x"});\n    std::cout << (p ? "accepted" : "rejected") << "\\n";'), output: 'rejected' },
      },
    },
    {
      key: 'q4',
      type: 'ordered_trace',
      concepts: ['cpp-vocab-types', 'cpp-streams'],
      file: 'args.hpp',
      prompt: 'List the functions the program reaches, in the order each first starts, from the entry point to the one that turns an error code into text. Include the entry point, the printing helper and the parser functions.',
      answerKey: { steps: [{ file: 'main.cpp', name: 'main' }, { file: 'main.cpp', name: 'report' }, { file: 'args.cpp', name: 'parse_args' }, { file: 'args.cpp', name: 'split_option' }, { file: 'args.cpp', name: 'parse_int' }, { file: 'args.cpp', name: 'describe' }] },
      hints: [],
      difficulty: 3,
      verify: {
        trace: {
          probes: [
            tp('main.cpp', 'int main() {'),
            { file: 'main.cpp', from: '#include <iostream>', to: '#include <cstdio>\n#include <iostream>' },
            tp('main.cpp', 'static void report(const std::vector<std::string>& args) {'),
            { file: 'args.cpp', from: '#include <charconv>', to: '#include <charconv>\n#include <cstdio>' },
            tp('args.cpp', 'const char* describe(ParseError error) {'),
            tp('args.cpp', 'std::expected<int, ParseError> parse_int(std::string_view text) {'),
            tp('args.cpp', 'Option split_option(std::string_view arg) {'),
            tp('args.cpp', 'std::expected<Options, Failure> parse_args(const std::vector<std::string>& args) {'),
          ],
        },
      },
    },
    {
      key: 'q5',
      type: 'mcq',
      concepts: ['cpp-lifetime', 'cpp-string'],
      file: 'args.hpp',
      prompt: 'An `Option` returned by `split_option` holds `string_view`s. Which of these statements leaves the `Option` pointing at destroyed memory once the statement has finished?',
      choices: [
        'Option o = split_option(args[0]); where args is a vector that outlives o.',
        'Option o = split_option(std::string("--level=3"));',
        'Option o = split_option("--level=3");',
        'Option o = split_option(std::string_view(args[1])); where args outlives o.',
      ],
      answerKey: { correct: 1 },
      hints: ['A view borrows. Ask who owns the characters in each case, and when that owner ends.'],
      difficulty: 4,
      verify: {
        reasoning: 'Option views borrow from the argument (args.hpp:23). std::string("--level=3") is a temporary destroyed at the end of the full expression (C++ [class.temporary]), so o.name and o.value dangle; reading them is undefined behaviour and is not run. The other three borrow from storage that outlives o: the vector element, the string literal (static storage) and the same vector element. The safe cases are run below.',
        checks: [
          { ...probe('    const std::vector<std::string> args = {"--level=3", "--output=x"};\n    Option a = split_option(args[0]);\n    Option b = split_option("--level=4");\n    Option c = split_option(std::string_view(args[1]));\n    std::cout << a.name << *a.value << b.name << *b.value << c.name << *c.value << "\\n";'), output: '--level3--level4--outputx' },
        ],
      },
    },
  ],
};
