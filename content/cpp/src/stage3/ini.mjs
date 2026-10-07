// cpp-s3-ini: an INI parser that keeps going after bad lines and reports each with its line number.
const PRE = '#include <iostream>\n#include <string>\n#include "ini.hpp"\nint main() {\n';
const probe = (body) => ({ entries: ['probe.cpp', 'ini.cpp', 'strutil.cpp'], files: { 'probe.cpp': PRE + body + '    return 0;\n}\n' } });
const tp = (file, from) => ({ file, from, to: `${from}\n    puts("\\n@@trace ${/(\w+)\(/.exec(from)[1]}");` });
const OUT = `[] 1 key
[server] 3 keys
port 8080
timeout none
keys 4
line 7: section is missing ']'
line 9: missing key before '='
line 10: missing '='
line 11: section name is empty`;

export default {
  id: 'cpp-s3-ini',
  stage: 3,
  sizeTier: 'medium',
  build: { entries: ['main.cpp', 'ini.cpp', 'report.cpp', 'strutil.cpp'], std: 'c++23' },
  run: { output: OUT },
  briefing: {
    about: 'A parser for INI-style settings that keeps going after a bad line and reports each problem with its line number. `classify` looks at one line and says whether it is blank, a comment, a `[section]`, a `key = value` pair or invalid; its results are `string_view`s into the line. `parse` walks the text line by line, lower-cases names, stores pairs in a `map` of sections and collects `Issue`s. `report` formats the issues and a per-section summary, and `strutil` holds the string helpers. `main.cpp` parses a sample with four bad lines.',
    files: [
      { path: 'strutil.hpp', role: 'Declarations of trim, to_lower and starts_with.' },
      { path: 'strutil.cpp', role: 'The string helpers; trim returns a view.' },
      { path: 'ini.hpp', role: 'Line, Issue and Document, plus classify and parse.' },
      { path: 'ini.cpp', role: 'Line classification, Document lookups and the line-by-line parse.' },
      { path: 'report.hpp', role: 'Declarations of format_issue and summarize.' },
      { path: 'report.cpp', role: 'Formats issues and the per-section summary.' },
      { path: 'main.cpp', role: 'Parses a sample with four bad lines and prints the results.' },
    ],
    lessons: ['cpp-string', 'cpp-containers', 'cpp-lifetime', 'cpp-vocab-types', 'cpp-headers-odr', 'cpp-cmake', 'cpp-streams'],
    lookFor: [
      'Read `CMakeLists.txt` first: what is the library, what is the executable, and which source files does each take.',
      'Which functions return views and which return owned strings, and what each view points into.',
      'What state `parse` carries from one line to the next, and which line kinds change it.',
      'How each kind of invalid line is reported, and what `parse` does after reporting it.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'ordered_trace',
      concepts: ['cpp-string', 'cpp-containers'],
      file: 'ini.hpp',
      prompt: 'List the functions that start while the sample is read and reported, in the order each first starts: the entry point, the function that handles the whole text, the one that examines one line, the whitespace helper, the case helper, the summary formatter and the issue formatter.',
      answerKey: { steps: [{ file: 'main.cpp', name: 'main' }, { file: 'ini.cpp', name: 'parse' }, { file: 'ini.cpp', name: 'classify' }, { file: 'strutil.cpp', name: 'trim' }, { file: 'strutil.cpp', name: 'to_lower' }, { file: 'report.cpp', name: 'summarize' }, { file: 'report.cpp', name: 'format_issue' }] },
      hints: ['The case helper first runs when a section header is stored.'],
      difficulty: 3,
      verify: {
        trace: {
          probes: [
            { file: 'main.cpp', from: '#include <iostream>', to: '#include <cstdio>\n#include <iostream>' },
            tp('main.cpp', 'int main() {'),
            { file: 'ini.cpp', from: '#include "strutil.hpp"', to: '#include <cstdio>\n\n#include "strutil.hpp"' },
            tp('ini.cpp', 'Line classify(std::string_view raw) {'),
            tp('ini.cpp', 'Document parse(std::string_view text) {'),
            { file: 'strutil.cpp', from: '#include <cctype>', to: '#include <cctype>\n#include <cstdio>' },
            tp('strutil.cpp', 'std::string_view trim(std::string_view text) {'),
            tp('strutil.cpp', 'std::string to_lower(std::string_view text) {'),
            { file: 'report.cpp', from: '#include "report.hpp"', to: '#include "report.hpp"\n\n#include <cstdio>' },
            tp('report.cpp', 'std::string format_issue(const Issue& issue) {'),
            tp('report.cpp', 'std::string summarize(const Document& doc) {'),
          ],
        },
      },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['cpp-string', 'cpp-vocab-types'],
      file: 'ini.hpp',
      prompt: 'A settings text that does not end with a newline loses the last character of its final line: `port=8080` is stored as `808`. Click the line that causes it.',
      answerKey: { file: 'ini.cpp', range: [68, 68] },
      hints: ['When there is no newline, `find` returns `npos`. What should the end of the last line be then?'],
      difficulty: 3,
      verify: {
        fix: { file: 'ini.cpp', line: 68, text: '            end = text.size();' },
        check: { ...probe('    const ini::Document doc = ini::parse("port=8080");\n    std::cout << doc.get("", "port", "none") << "\\n";'), output: '8080' },
      },
    },
    {
      key: 'q3',
      type: 'mcq',
      concepts: ['cpp-containers', 'cpp-vocab-types'],
      file: 'main.cpp',
      prompt: 'In the sample, the header `[client` is missing its closing bracket, and the next line is `timeout = 30`. Where is `timeout` stored, and what does the lookup of section `client`, key `timeout` print?',
      choices: [
        'In section client; the lookup prints 30.',
        'In section server, because the broken header did not change the current section; the lookup prints none.',
        'In the global section; the lookup prints none.',
        'Nowhere, because an invalid line stops the parse; the lookup prints none.',
      ],
      answerKey: { correct: 1 },
      hints: ['Find which line kinds assign to `current`.'],
      difficulty: 4,
      verify: {
        checks: [
          { ...probe('    const ini::Document doc = ini::parse("[Server]\\nhost = a\\n[client\\ntimeout = 30\\n");\n    std::cout << *doc.find("server", "timeout") << " " << doc.get("client", "timeout", "none") << " " << doc.issues.size() << "\\n";'), output: '30 none 1' },
        ],
      },
    },
    {
      key: 'q4',
      type: 'multi_select',
      concepts: ['cpp-lifetime', 'cpp-string'],
      file: 'ini.hpp',
      prompt: 'Which statements about the string views in this library are true? Select all that apply.',
      choices: [
        'The `name` and `value` of a `Line` point into the text that was passed to `classify`.',
        'A `Document` returned by `parse` stays valid after the input text is destroyed, because it stores `std::string` copies.',
        'After `Line line = classify(std::string("a=1"));` the views in `line` are still valid on the next statement.',
        'The `value` of an Invalid line, the reason text, points at a string literal, so it survives even when the input text is gone.',
      ],
      answerKey: { correct: [0, 1, 3] },
      hints: ['A temporary `std::string` ends at the end of the full expression that created it.'],
      difficulty: 4,
      verify: {
        checks: [
          { ...probe('    ini::Document doc;\n    ini::Line bad;\n    {\n        const std::string text = "name = a\\n[oops\\n";\n        doc = ini::parse(text);\n        bad = ini::classify("[oops");\n    }\n    std::cout << doc.get("", "name", "none") << " " << bad.value << "\\n";'), output: "a section is missing ']'" },
        ],
        reasoning: 'Statement 3 is false: std::string("a=1") is a temporary destroyed at the end of the full expression ([class.temporary]); the views in `line` then dangle, and reading them is undefined behaviour, so it is not run. Statements 1, 2 and 4 are read from ini.cpp:29-57 (views from trim/substr of raw), ini.cpp:82 (std::string copies) and the string-literal reasons at ini.cpp:40, 44, 50, 54 (literals have static storage duration).',
      },
    },
    {
      key: 'q5',
      type: 'free_text',
      concepts: ['cpp-containers', 'cpp-lifetime', 'cpp-vocab-types'],
      file: 'ini.cpp',
      task: 'explain-file',
      prompt: 'After a broken section header, the keys that follow it are stored in the wrong section and the header is reported as an issue. Explain the root cause in the parse function using its state, say why a correct header does not have this problem, describe the smallest fix in words, and describe a regression test with a neighbouring case whose result must not change.',
      rubric: [
        { id: 'state', point: 'parse keeps `current`, the name of the section that pairs are stored in; it is only assigned in the Section case.', weight: 3 },
        { id: 'invalid', point: 'An Invalid line (the broken header) only records an Issue and leaves `current` unchanged, so the following pairs go into the previous section.', weight: 3 },
        { id: 'valid', point: 'A correct header takes the Section case, which assigns `current` and creates the section, so its keys land in the right place.', weight: 1 },
        { id: 'fix', point: 'On an invalid header, stop storing pairs until the next valid header (a skip flag or a state that discards pairs); the invalid line still reports its issue.', weight: 2 },
        { id: 'test', point: 'A test: text `[a]\\nx=1\\n[b\\ny=2\\n` must have no `y` in section a and one issue at line 3; a neighbour `[a]\\nx=1\\n[b]\\ny=2\\n` must still store y in b.', weight: 2 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          state: 'ini.cpp:61 `std::string current;`, assigned only in the Section case (ini.cpp:78).',
          invalid: 'ini.cpp:84-86 the Invalid case pushes an issue and nothing else; q3 check prints "30 none 1" (timeout found in server, nothing in client, one issue).',
          valid: 'ini.cpp:77-80 Section case: current = to_lower(name); doc.sections[current].',
          fix: 'A skip flag set in the Invalid case for a "[" line and cleared in the Section case is the smallest state change.',
          test: 'q3 check shows the current behaviour; the fixed behaviour is the expected one by the description.',
        },
      },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['cpp-cmake', 'cpp-headers-odr', 'cpp-string'],
      file: 'ini.hpp',
      task: 'codebase-summary',
      prompt: 'Summarise this project for a new teammate: how it is built, how the files depend on each other, how bad input is handled, and which functions return views and which return owned strings.',
      rubric: [
        { id: 'build', point: 'CMakeLists.txt builds a static library `ini` from ini.cpp, report.cpp and strutil.cpp, and an `ini_demo` executable from main.cpp that links it.', weight: 2 },
        { id: 'layers', point: 'strutil is the bottom layer; ini.cpp uses it; report.cpp formats Document and Issue from ini.hpp; main.cpp uses ini and report.', weight: 2 },
        { id: 'errors', point: 'Bad lines do not stop the parse: each becomes an Issue with a 1-based line number and a reason, and parsing continues.', weight: 3 },
        { id: 'views', point: 'trim and classify return views into their input; Document, the stored names and values, and Issue messages are owned std::string copies.', weight: 3 },
      ],
      hints: [],
      difficulty: 3,
      verify: {
        evidence: {
          build: 'CMakeLists.txt:7-12 add_library(ini STATIC ini.cpp report.cpp strutil.cpp), add_executable(ini_demo main.cpp), target_link_libraries.',
          layers: 'ini.cpp:3 includes strutil.hpp; report.hpp includes ini.hpp; main.cpp includes ini.hpp and report.hpp.',
          errors: 'ini.cpp:84-86 pushes an Issue and the loop continues; main.cpp output lists four issues with line numbers.',
          views: 'strutil.hpp:9 trim returns std::string_view; ini.hpp Line holds string_views; ini.cpp:82 and 85 convert to std::string.',
        },
      },
    },
  ],
};
