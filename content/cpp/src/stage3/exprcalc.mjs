// cpp-s3-exprcalc: a tokenizer, recursive-descent parser and tree evaluator with an RAII scope guard.
const PRE = '#include <iostream>\n#include <type_traits>\n#include "ast.hpp"\n#include "env.hpp"\n#include "lexer.hpp"\n#include "parser.hpp"\nint main() {\n';
const probe = (body) => ({ entries: ['probe.cpp', 'lexer.cpp', 'parser.cpp', 'ast.cpp'], files: { 'probe.cpp': PRE + body + '    return 0;\n}\n' } });
const tp = (file, from) => ({ file, from, to: `${from}\n        puts("\\n@@trace ${/(\w+)\(/.exec(from)[1]}");` });
const OUT = `1 + 2 * 3 => (+ 1 (* 2 3)) = 7
-2 ^ 2 => (neg (^ 2 2)) = -4
2 ^ 3 ^ 2 => (^ 2 (^ 3 2)) = 512
let x = 4 in x * x - 1 => (let x 4 (- (* x x) 1)) = 15
let x = 1 in (let x = 2 in x) + x => (let x 1 (+ (let x 2 x) x)) = 3
10 / (5 - 5) => (/ 10 (- 5 5)) error at 3: division by zero
1 +  => error at 4: expected a value, found end of input
3 $ 4 => error at 2: unexpected character '$'
y + 1 => (+ y 1) error at 0: undefined variable y`;

export default {
  id: 'cpp-s3-exprcalc',
  stage: 3,
  sizeTier: 'medium',
  build: { entries: ['main.cpp', 'lexer.cpp', 'parser.cpp', 'ast.cpp'], std: 'c++23' },
  run: { output: OUT },
  briefing: {
    about: 'A small calculator. `lex` turns text into tokens (an `enum class TokenKind` plus text, number and position). `parse` is a recursive-descent parser with one function per grammar rule, from `let ... in ...` at the top down to numbers, names and parentheses; it builds a tree of `Node` objects owned through `std::unique_ptr`. Each node can `eval` itself against an `Environment` and `show` itself in prefix form. `let` binds a name with an RAII `ScopedBinding` that is meant to restore the previous state of the name when the `let` body ends. Every stage returns `std::expected` with an `Error` that carries the source position. `main.cpp` runs nine sample inputs.',
    files: [
      { path: 'lexer.hpp', role: 'Error, TokenKind, Token and the lex declaration.' },
      { path: 'lexer.cpp', role: 'The tokenizer.' },
      { path: 'env.hpp', role: 'Environment and its RAII ScopedBinding.' },
      { path: 'ast.hpp', role: 'The Node interface and the make_* factory declarations.' },
      { path: 'ast.cpp', role: 'The concrete node classes, hidden in an unnamed namespace.' },
      { path: 'parser.hpp', role: 'The grammar as a comment and the parse declaration.' },
      { path: 'parser.cpp', role: 'The recursive-descent Parser class.' },
      { path: 'main.cpp', role: 'Runs nine sample inputs through lex, parse and eval.' },
    ],
    lessons: ['cpp-raii', 'cpp-smart-pointers', 'cpp-virtual', 'cpp-vocab-types', 'cpp-classes', 'cpp-headers-odr', 'cpp-cmake'],
    lookFor: [
      'Read `CMakeLists.txt` and `parser.hpp` first: the targets, and the grammar in the comment.',
      'Which parser function calls which, and how precedence and associativity of `^` and unary minus come from that call order.',
      'Who owns each node, and how ownership moves when a binary node is built.',
      'What `ScopedBinding` records in its constructor and what its destructor is meant to do.',
      'How an error from deep inside travels back to `main` without exceptions.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'ordered_trace',
      concepts: ['cpp-vocab-types', 'cpp-classes'],
      file: 'parser.hpp',
      prompt: 'List the functions that start while the first sample (an addition with a multiplication) is turned into a tree, in the order each first starts: the entry point, the helper that handles one sample, the tokenizer, the public function that builds the tree, then the parser rules from the top rule down: the top rule, the additive rule, the multiplicative rule, the rule for a leading minus, the exponent rule and the rule that reads a number.',
      answerKey: { steps: [{ file: 'main.cpp', name: 'main' }, { file: 'main.cpp', name: 'calculate' }, { file: 'lexer.cpp', name: 'lex' }, { file: 'parser.cpp', name: 'parse' }, { file: 'parser.cpp', name: 'expression' }, { file: 'parser.cpp', name: 'sum' }, { file: 'parser.cpp', name: 'term' }, { file: 'parser.cpp', name: 'unary' }, { file: 'parser.cpp', name: 'power' }, { file: 'parser.cpp', name: 'atom' }] },
      hints: ['Each rule first calls the next-tighter rule before it looks for its own operator.'],
      difficulty: 3,
      verify: {
        trace: {
          probes: [
            { file: 'main.cpp', from: '#include <iostream>', to: '#include <cstdio>\n#include <iostream>' },
            { file: 'main.cpp', from: 'int main() {', to: 'int main() {\n    puts("\\n@@trace main");' },
            { file: 'main.cpp', from: 'static void calculate(const std::string& source) {', to: 'static void calculate(const std::string& source) {\n    puts("\\n@@trace calculate");' },
            { file: 'lexer.cpp', from: '#include <cctype>', to: '#include <cctype>\n#include <cstdio>' },
            { file: 'lexer.cpp', from: 'std::expected<std::vector<Token>, Error> lex(std::string_view source) {', to: 'std::expected<std::vector<Token>, Error> lex(std::string_view source) {\n    puts("\\n@@trace lex");' },
            { file: 'parser.cpp', from: '#include <utility>', to: '#include <cstdio>\n#include <utility>' },
            { file: 'parser.cpp', from: 'std::expected<NodePtr, Error> parse(const std::vector<Token>& tokens) {', to: 'std::expected<NodePtr, Error> parse(const std::vector<Token>& tokens) {\n    puts("\\n@@trace parse");' },
            tp('parser.cpp', '    Parsed expression() {'),
            tp('parser.cpp', '    Parsed sum() {'),
            tp('parser.cpp', '    Parsed term() {'),
            tp('parser.cpp', '    Parsed unary() {'),
            tp('parser.cpp', '    Parsed power() {'),
            tp('parser.cpp', '    Parsed atom() {'),
          ],
        },
      },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['cpp-raii', 'cpp-classes'],
      file: 'main.cpp',
      prompt: 'The text `(let x = 1 in x) + x` should fail, because x only exists inside the `let`. It evaluates to 1 instead: the name stays alive after its scope ends. Click the line that causes it.',
      answerKey: { file: 'env.hpp', range: [29, 29] },
      hints: ['The constructor remembers what the name was before. What should the destructor do when it was not bound before?'],
      difficulty: 4,
      verify: {
        fix: { file: 'env.hpp', line: 29, text: '        ~ScopedBinding() {\n            if (previous_) {\n                env_.vars_[name_] = *previous_;\n            } else {\n                env_.vars_.erase(name_);\n            }\n        }' },
        check: { ...probe('    auto tokens = lex("(let x = 1 in x) + x");\n    auto tree = parse(*tokens);\n    Environment env;\n    const Value v = (*tree)->eval(env);\n    if (v) {\n        std::cout << "value " << *v << "\\n";\n    } else {\n        std::cout << v.error().pos << " " << v.error().message << "\\n";\n    }'), output: '19 undefined variable x' },
      },
    },
    {
      key: 'q3',
      type: 'mcq',
      concepts: ['cpp-vocab-types'],
      file: 'parser.cpp',
      prompt: 'What does the program print after the arrow for the input `-2 ^ 2`?',
      choices: ['(^ (neg 2) 2) = 4', '(neg 2) = -2', '(neg (^ 2 2)) = -4', 'error at 0: unexpected character \'-\''],
      answerKey: { correct: 2 },
      hints: ['Which rule is called first for a leading minus, and what does it call for its operand?'],
      difficulty: 3,
      verify: { checks: [{ output: OUT }] },
    },
    {
      key: 'q4',
      type: 'multi_select',
      concepts: ['cpp-smart-pointers', 'cpp-virtual', 'cpp-headers-odr'],
      file: 'ast.hpp',
      prompt: 'Which statements about the tree are true? Select all that apply.',
      choices: [
        'Each node owns its children through unique_ptr, so destroying the root destroys the whole tree.',
        'The classes Number and Binary can be used directly by main.cpp.',
        'Because Node has a virtual destructor, destroying a derived node through a NodePtr runs the derived destructor.',
        'Copying a NodePtr copies the whole subtree.',
      ],
      answerKey: { correct: [0, 2] },
      hints: ['Check where the concrete classes are defined and which operations std::unique_ptr allows.'],
      difficulty: 4,
      verify: {
        checks: [
          { ...probe('    Number n(1.0);\n    (void)n;'), error: true },
          { ...probe('    NodePtr a = make_number(1.0);\n    NodePtr b = a;\n    (void)b;'), error: true },
        ],
        reasoning: 'Statement 1: ast.cpp holds unique_ptr members (NodePtr lhs_, rhs_, operand_, value_, body_). Statement 3: [expr.delete] and [class.dtor]: deleting a derived object through a pointer to a base with a virtual destructor is defined; ast.hpp:15 declares `virtual ~Node() = default;`. Statements 2 and 4 are false and shown by the two compile errors above (Number is in an unnamed namespace in ast.cpp; unique_ptr is move-only).',
      },
    },
    {
      key: 'q5',
      type: 'free_text',
      concepts: ['cpp-raii', 'cpp-lifetime'],
      file: 'env.hpp',
      task: 'explain-file',
      prompt: 'Explain the root cause of the bug where a name bound by `let` is still visible after the `let` ends. Use the words owner and lifetime for the guard object, say why shadowing, as in `let x = 1 in (let x = 2 in x) + x`, still gives the right answer, give the smallest fix, and describe a regression test with its expected result and a neighbouring case that must not change.',
      rubric: [
        { id: 'guard', point: 'ScopedBinding is a guard object whose lifetime is the body of the let: the constructor saves the previous state with lookup and binds the name; the destructor is the only place the name is released.', weight: 2 },
        { id: 'cause', point: 'The destructor assigns `previous_.value_or(0.0)` to the map, so when there was no previous value the name is left bound to 0 instead of being removed.', weight: 3 },
        { id: 'shadow', point: 'When the name already had a value, previous_ holds it and the destructor writes it back, so the shadowing case still gives the correct result (3).', weight: 2 },
        { id: 'fix', point: 'In the destructor, restore *previous_ if it has a value, otherwise erase the name from the map.', weight: 2 },
        { id: 'test', point: 'A test that evaluates `(let x = 1 in x) + x` and expects the error "undefined variable x" at position 19; the neighbour `let x = 1 in (let x = 2 in x) + x` must still evaluate to 3.', weight: 2 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          guard: 'env.hpp:20-35 ScopedBinding: constructor lines 22-25 (previous_ = env_.lookup(name_)), destructor line 29; ast.cpp Let::eval creates the guard as a local variable.',
          cause: 'env.hpp:29 `env_.vars_[name_] = previous_.value_or(0.0);` operator[] inserts the key; q2 check output without the fix: the second x evaluates.',
          shadow: 'main.cpp sample 5 prints "= 3" (see the run output).',
          fix: 'The q2 fix check replaces line 29 with the if/else and gets "19 undefined variable x".',
          test: 'The q2 check output is "19 undefined variable x" with the fix.',
        },
      },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['cpp-cmake', 'cpp-vocab-types', 'cpp-raii'],
      file: 'parser.hpp',
      task: 'codebase-summary',
      prompt: 'Summarise this project for a new teammate: how it is built, the stages an input goes through and which file holds each, how errors are reported, and who owns the tree and the variable scopes.',
      rubric: [
        { id: 'build', point: 'CMakeLists.txt builds a static library `exprcalc` from lexer.cpp, parser.cpp and ast.cpp, and a `calc` executable from main.cpp that links it.', weight: 2 },
        { id: 'stages', point: 'Text goes through lex (lexer.cpp), parse (parser.cpp, building nodes from ast.cpp) and eval on the root node, driven from main.cpp.', weight: 3 },
        { id: 'errors', point: 'No exceptions: every stage returns std::expected with an Error holding a position and a message; main prints the position.', weight: 2 },
        { id: 'owners', point: 'Nodes own their children through unique_ptr (the parser moves them into new nodes); Let uses an RAII ScopedBinding to give a name a scope.', weight: 2 },
      ],
      hints: [],
      difficulty: 3,
      verify: {
        evidence: {
          build: 'CMakeLists.txt:8-13 add_library(exprcalc STATIC lexer.cpp parser.cpp ast.cpp), add_executable(calc main.cpp), target_link_libraries.',
          stages: 'main.cpp:9-29 calculate calls lex, parse and eval; parser.hpp:14 parse; ast.hpp factories.',
          errors: 'lexer.hpp:9-12 Error; ast.hpp:10 using Value = std::expected<double, Error>; main.cpp prints error.pos.',
          owners: 'ast.cpp unique_ptr members; ast.cpp Let::eval creates the guard; env.hpp:20-35.',
        },
      },
    },
  ],
};
