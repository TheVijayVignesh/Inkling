// cpp-s2-wordfreq: split text into string_views, count with a map, order with stable_sort and a lambda.
const PRE = '#include <iostream>\n#include <string>\n#include "words.hpp"\nint main() {\n';
const probe = (body) => ({ entries: ['probe.cpp', 'words.cpp'], files: { 'probe.cpp': PRE + body + '    return 0;\n}\n' } });
const tp = (file, from) => ({ file, from, to: `${from}\n    puts("@@trace ${/(\w+)\(/.exec(from)[1]}");` });

export default {
  id: 'cpp-s2-wordfreq',
  stage: 2,
  sizeTier: 'small',
  build: { entries: ['main.cpp', 'words.cpp'], std: 'c++23' },
  run: { output: 'words: 24\nthe 5\ndog 4\nfox 4\na 2' },
  briefing: {
    about: 'A word-frequency counter. `split_words` cuts a text into words (letters and apostrophes) and returns `std::string_view`s that point into the original text. `top_words` lower-cases each word into an owned `std::string`, counts them in a `std::map`, orders the counts with `std::stable_sort` and a lambda, and keeps the first n. `main.cpp` counts a fixed paragraph.',
    files: [
      { path: 'words.hpp', role: 'The Count struct and the three function declarations.' },
      { path: 'words.cpp', role: 'Splitting, lower-casing and counting.' },
      { path: 'main.cpp', role: 'Counts a fixed paragraph and prints the top four.' },
    ],
    lessons: ['cpp-string', 'cpp-vector', 'cpp-containers', 'cpp-algorithms', 'cpp-callables', 'cpp-lifetime'],
    lookFor: [
      'What every `string_view` returned by `split_words` points into, and what happens to them when `top_words` returns.',
      'What order the map iterates in, and how that decides the order of equal counts after `stable_sort`.',
      'What the lambda compares, and what happens for two entries with the same count.',
      'How the result is cut down to n entries.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'mcq',
      concepts: ['cpp-algorithms', 'cpp-containers'],
      file: 'words.cpp',
      prompt: 'The text is `b a c a b d` and n is 3. In what order does the function return the words?',
      choices: ['a, b, c', 'b, a, c', 'a, b, d', 'c, d, a'],
      answerKey: { correct: 0 },
      hints: ['The map iterates in alphabetical order, and a stable sort keeps equal elements in their existing order.'],
      difficulty: 2,
      verify: {
        checks: [
          { ...probe('    for (const Count& c : top_words("b a c a b d", 3)) std::cout << c.word << c.count << " ";\n    std::cout << "\\n";'), output: 'a2 b2 c1' },
        ],
      },
    },
    {
      key: 'q2',
      type: 'short_answer',
      concepts: ['cpp-string', 'cpp-vector'],
      file: 'words.cpp',
      prompt: 'How many words does the splitter find in the text `don\'t stop-me now`? Answer with a number.',
      answerKey: { accept: ['4'], match: 'exact' },
      hints: ['Check which characters count as part of a word.'],
      difficulty: 2,
      verify: {
        checks: [
          { ...probe('    auto w = split_words("don\'t stop-me now");\n    std::cout << w.size() << "\\n";'), output: '4' },
        ],
      },
    },
    {
      key: 'q3',
      type: 'click_line',
      concepts: ['cpp-vector', 'cpp-vocab-types'],
      file: 'words.hpp',
      prompt: 'Asking for the top ten words of a text with only two different words returns ten entries, eight of them empty with a count of zero. Click the line that causes it.',
      answerKey: { file: 'words.cpp', range: [48, 48] },
      hints: ['What does resizing a vector to a larger size do to the new elements?'],
      difficulty: 3,
      verify: {
        fix: { file: 'words.cpp', line: 48, text: '    if (all.size() > n) {\n        all.resize(n);\n    }' },
        check: { ...probe('    std::cout << top_words("b a b", 10).size() << "\\n";'), output: '2' },
      },
    },
    {
      key: 'q4',
      type: 'ordered_trace',
      concepts: ['cpp-string', 'cpp-algorithms'],
      file: 'words.hpp',
      prompt: 'List the functions that start while the program prints its first lines, in the order each first starts: the entry point, then the splitter, its character test, the counting function and the case-folding helper.',
      answerKey: { steps: [{ file: 'main.cpp', name: 'main' }, { file: 'words.cpp', name: 'split_words' }, { file: 'words.cpp', name: 'is_word_char' }, { file: 'words.cpp', name: 'top_words' }, { file: 'words.cpp', name: 'lower' }] },
      hints: [],
      difficulty: 3,
      verify: {
        trace: {
          probes: [
            tp('main.cpp', 'int main() {'),
            { file: 'main.cpp', from: '#include <iostream>', to: '#include <cstdio>\n#include <iostream>' },
            { file: 'words.cpp', from: '#include <cctype>', to: '#include <cctype>\n#include <cstdio>' },
            tp('words.cpp', 'static bool is_word_char(char c) {'),
            tp('words.cpp', 'std::vector<std::string_view> split_words(std::string_view text) {'),
            tp('words.cpp', 'std::string lower(std::string_view word) {'),
            tp('words.cpp', 'std::vector<Count> top_words(std::string_view text, std::size_t n) {'),
          ],
        },
      },
    },
    {
      key: 'q5',
      type: 'mcq',
      concepts: ['cpp-lifetime', 'cpp-string'],
      file: 'words.hpp',
      prompt: 'A caller passes a temporary `std::string` to the counting function and keeps the returned vector after the temporary is destroyed. What is true about the words in the result?',
      choices: [
        'They are still valid: each Count owns its word, and the views into the text were only used before the function returned.',
        'They are views into the destroyed string, so reading them is undefined behaviour.',
        'They are invalid because the map that held them was destroyed when the function returned.',
        'They are valid only if the text was a string literal.',
      ],
      answerKey: { correct: 0 },
      hints: ['Find where the text of a Count is created, and what `lower` returns.'],
      difficulty: 4,
      verify: {
        checks: [
          { ...probe('    std::vector<Count> r = top_words(std::string("b a b"), 2);\n    std::cout << r[0].word << r[0].count << r[1].word << r[1].count << "\\n";'), output: 'b2a1' },
        ],
      },
    },
  ],
};
