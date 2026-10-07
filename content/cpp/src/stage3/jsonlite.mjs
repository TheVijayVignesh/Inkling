// cpp-s3-jsonlite: an immutable JSON value (shared node) with a recursive-descent parser and positioned errors.
const PRE = '#include <iostream>\n#include "json.hpp"\nusing jsonlite::Json;\nint main() {\n';
const probe = (body) => ({ entries: ['probe.cpp', 'json.cpp', 'dump.cpp', 'parser.cpp'], files: { 'probe.cpp': PRE + body + '    return 0;\n}\n' } });
const tp = (file, from) => ({ file, from, to: `${from}\n    puts("\\n@@trace ${/(\w+)\(/.exec(from)[1]}");` });
const OUT = String.raw`{"name":"lite","none":null,"ok":true,"size":3.5,"tags":["a","b\n"]}
name=lite tags=2 missing=null
shared 1 equal 1
error at 6: unexpected character
error at 5: expected ':'
error at 0: invalid literal
error at 5: unterminated string`;

export default {
  id: 'cpp-s3-jsonlite',
  stage: 3,
  sizeTier: 'medium',
  build: { entries: ['main.cpp', 'json.cpp', 'dump.cpp', 'parser.cpp'], std: 'c++23' },
  run: { output: OUT },
  briefing: {
    about: 'A small JSON library. `Json` is an immutable value: it holds one `shared_ptr<const Node>` whose node is a `std::variant` of null, bool, number, string, array and object, so copies are cheap and share the node. Typed accessors return a neutral value on a type mismatch, and `operator[]` returns a shared null for a missing index or key. `Json::parse` runs a recursive-descent `Parser` over a borrowed `string_view` and returns `std::expected<Json, ParseError>`, where the error carries the offset of the problem. `dump` turns a value back into text. `main.cpp` parses a document, prints it, copies it and parses four broken inputs. `CMakeLists.txt` builds a library and a demo executable.',
    files: [
      { path: 'json.hpp', role: 'The Json value type, ParseError and the public API.' },
      { path: 'json.cpp', role: 'The shared node, constructors, accessors and equality.' },
      { path: 'dump.cpp', role: 'Json::dump and string escaping.' },
      { path: 'parser.hpp', role: 'The Parser class declaration.' },
      { path: 'parser.cpp', role: 'The recursive-descent parser and Json::parse.' },
      { path: 'main.cpp', role: 'A demonstration: parse, print, copy, and four parse errors.' },
    ],
    lessons: ['cpp-vocab-types', 'cpp-smart-pointers', 'cpp-containers', 'cpp-lifetime', 'cpp-conversions', 'cpp-string', 'cpp-cmake'],
    lookFor: [
      'Start with `CMakeLists.txt` and `json.hpp`: which targets exist, and what the public API promises.',
      'What a copy of `Json` copies, and why the node is `const`.',
      'The chain of parser functions from `Json::parse` to the leaves, and which ones call each other.',
      'How an error travels from a deep call back to `main`, and what `std::expected` replaces here.',
      'Every place text is turned into characters (parse_string) and back (write_escaped).',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'ordered_trace',
      concepts: ['cpp-vocab-types', 'cpp-containers'],
      file: 'json.hpp',
      prompt: 'List the functions that start while the sample document is parsed and then printed, in the order each first starts: the entry point, the library function that takes the text, the parser function that handles the whole document, the ones that read an object, a string, an array, a number and a literal, and finally the serialiser.',
      answerKey: { steps: [{ file: 'main.cpp', name: 'main' }, { file: 'parser.cpp', name: 'parse' }, { file: 'parser.cpp', name: 'parse_document' }, { file: 'parser.cpp', name: 'parse_object' }, { file: 'parser.cpp', name: 'parse_string' }, { file: 'parser.cpp', name: 'parse_array' }, { file: 'parser.cpp', name: 'parse_number' }, { file: 'parser.cpp', name: 'parse_literal' }, { file: 'dump.cpp', name: 'dump' }] },
      hints: ['The text is an object whose first key is a string, then a string value, then an array.'],
      difficulty: 3,
      verify: {
        trace: {
          probes: [
            { file: 'main.cpp', from: '#include <iostream>', to: '#include <cstdio>\n#include <iostream>' },
            tp('main.cpp', 'int main() {'),
            { file: 'parser.cpp', from: '#include <cctype>', to: '#include <cctype>\n#include <cstdio>' },
            { file: 'dump.cpp', from: '#include <iomanip>', to: '#include <cstdio>\n#include <iomanip>' },
            tp('parser.cpp', 'std::expected<Json, ParseError> Parser::parse_document() {'),
            tp('parser.cpp', 'Parser::Result Parser::parse_literal(std::string_view word, const Json& value) {'),
            tp('parser.cpp', 'Parser::Result Parser::parse_number() {'),
            tp('parser.cpp', 'std::expected<std::string, ParseError> Parser::parse_string() {'),
            tp('parser.cpp', 'Parser::Result Parser::parse_array(int depth) {'),
            tp('parser.cpp', 'Parser::Result Parser::parse_object(int depth) {'),
            tp('parser.cpp', 'std::expected<Json, ParseError> Json::parse(std::string_view text) {'),
            tp('dump.cpp', 'std::string Json::dump() const {'),
          ],
        },
      },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['cpp-string', 'cpp-streams'],
      file: 'json.hpp',
      prompt: 'A string containing a backslash is parsed and printed again. The printed text has lost a backslash, so it is no longer the same JSON. Click the line that causes it.',
      answerKey: { file: 'dump.cpp', range: [14, 14] },
      hints: ['What does the C++ literal `"\\\\"` contain, and what does JSON need for one backslash?'],
      difficulty: 3,
      verify: {
        fix: { file: 'dump.cpp', line: 14, text: String.raw`            case '\\': out << "\\\\"; break;` },
        check: { ...probe(String.raw`    auto j = Json::parse(R"("a\\b")");
    std::cout << j->dump() << "\n";
`), output: String.raw`"a\\b"` },
      },
    },
    {
      key: 'q3',
      type: 'mcq',
      concepts: ['cpp-vocab-types', 'cpp-string'],
      file: 'main.cpp',
      prompt: 'The document `{"a": [1, 2,]}` is parsed. What does the result report?',
      choices: [
        'error at 12: unexpected character',
        "error at 11: expected ',' or ']'",
        'error at 13: unexpected end of input',
        'No error: the trailing comma is accepted and the array holds 1 and 2.',
      ],
      answerKey: { correct: 0 },
      hints: ['After a comma the array parser asks for another value. Count the offset of the character that value starts at.'],
      difficulty: 3,
      verify: {
        checks: [
          { ...probe(String.raw`    auto r = Json::parse(R"({"a": [1, 2,]})");
    std::cout << "error at " << r.error().offset << ": " << r.error().message << "\n";
`), output: 'error at 12: unexpected character' },
        ],
      },
    },
    {
      key: 'q4',
      type: 'mcq',
      concepts: ['cpp-smart-pointers', 'cpp-vocab-types'],
      file: 'json.cpp',
      prompt: 'What does `const Json copy = doc;` do when `doc` holds an array of a million numbers?',
      choices: [
        'It copies the million elements into a new array, so the two values are independent.',
        'It moves the elements, so `doc` becomes null.',
        'It copies a shared_ptr to the same const node, so no element is copied and both values show the same data.',
        'It copies the shared_ptr, and a later change through `copy` is visible through `doc`.',
      ],
      answerKey: { correct: 2 },
      hints: ['Look at the only data member of `Json`, and at the word `const` in its type.'],
      difficulty: 3,
      verify: { checks: [{ output: OUT }], reasoning: 'json.hpp holds only `std::shared_ptr<const Node> node_`; the implicit copy constructor copies the pointer and increments the count. main.cpp prints "shared 1" because copy.fields() and doc.fields() return the same object. Nothing can change through `copy` because the node is const and Json has no mutating member.' },
    },
    {
      key: 'q5',
      type: 'free_text',
      concepts: ['cpp-vocab-types', 'cpp-lifetime'],
      file: 'parser.cpp',
      task: 'explain-file',
      prompt: 'The text `[1] x` is parsed and the result is the array `[1]`, with no error, although `x` follows it. Explain the root cause in the function that handles the whole document, say why a broken array such as `[1,` is still rejected, give the smallest fix, and describe a regression test: its input, the expected result, and a neighbouring input whose result must not change.',
      rubric: [
        { id: 'cause', point: 'The trailing-text check compares `pos_ > text_.size()`; `pos_` never exceeds the size, so the condition is never true and trailing characters are never reported.', weight: 3 },
        { id: 'others', point: 'Errors inside the value are reported by the value-level parse functions as they run; the document check only concerns what follows a complete value, so `[1,` is still rejected.', weight: 1 },
        { id: 'fix', point: 'Compare with `<` (or use `!at_end()`) so that any remaining character after skip_space returns the error.', weight: 2 },
        { id: 'regress', point: 'A test that parses `[1] x` and expects an error at offset 4 ("unexpected trailing characters").', weight: 2 },
        { id: 'neighbour', point: 'A neighbouring case that must stay accepted: `[1]` or `[1]  ` (trailing whitespace is skipped before the check).', weight: 2 },
      ],
      hints: [],
      difficulty: 4,
      verify: {
        evidence: {
          cause: 'parser.cpp:57 `if (pos_ > text_.size())`; pos_ only advances over existing characters.',
          others: 'parser.cpp:194-219 parse_array returns fail("expected \',\' or \']\'") at the end of input; main.cpp shows error at 6/5/0/5 for broken inputs.',
          fix: 'parser.cpp:50-61: skip_space() runs just before the check, so `pos_ < text_.size()` is true exactly when a non-space character remains.',
          regress: 'fail() uses pos_, which after skip_space is 4 for `[1] x`.',
          neighbour: 'skip_space() at parser.cpp:55 consumes trailing whitespace, leaving pos_ equal to the size.',
        },
      },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['cpp-cmake', 'cpp-vocab-types', 'cpp-smart-pointers'],
      file: 'json.hpp',
      task: 'codebase-summary',
      prompt: 'Write a short summary of this library for a new teammate: how the project is built, what a `Json` value is and what copying it means, how text becomes a value and how a failure is reported, and which file to open for each job.',
      rubric: [
        { id: 'build', point: 'CMakeLists.txt builds a static `jsonlite` library from json.cpp, dump.cpp and parser.cpp, plus a `jsonlite_demo` executable from main.cpp that links it; C++23 with warnings on.', weight: 2 },
        { id: 'value', point: 'Json is an immutable value: one shared_ptr to a const Node holding a std::variant; copies share the node.', weight: 3 },
        { id: 'parse', point: 'Json::parse creates a Parser over a borrowed string_view and runs a recursive descent (document, value, array/object/string/number/literal).', weight: 2 },
        { id: 'errors', point: 'Failures are values: std::expected<Json, ParseError> with an offset and message, not exceptions; accessors return neutral values on a type mismatch.', weight: 2 },
        { id: 'files', point: 'A file map: json.hpp (API), json.cpp (node and accessors), dump.cpp (serialising), parser.hpp/.cpp (parsing), main.cpp (demo).', weight: 1 },
      ],
      hints: [],
      difficulty: 3,
      verify: {
        evidence: {
          build: 'CMakeLists.txt:8-13 add_library(jsonlite json.cpp dump.cpp parser.cpp), add_executable(jsonlite_demo main.cpp), target_link_libraries.',
          value: 'json.hpp:55-58 and json.cpp:8-10 (Node holds the variant); json.cpp:17-25 constructors build const nodes.',
          parse: 'parser.cpp:261-264 Json::parse; parser.cpp:50-98 parse_document and parse_value.',
          errors: 'json.hpp:12-15 ParseError; json.hpp:52 std::expected return type; json.cpp:31-57 neutral accessors.',
          files: 'The briefing file list.',
        },
      },
    },
  ],
};
