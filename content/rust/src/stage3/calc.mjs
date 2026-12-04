import { lineOf, probe, probeBin, repoFile, spanOf } from '../stagelib.mjs';

const ID = 'rust-s3-calc';
const AST = repoFile(ID, 'calc-core/src/ast.rs');
const PARSER = repoFile(ID, 'calc-core/src/parser.rs');
const LIB = repoFile(ID, 'calc-core/src/lib.rs');
const LEXER = repoFile(ID, 'calc-core/src/lexer.rs');
const EVAL = repoFile(ID, 'calc-core/src/eval.rs');
const CLI = repoFile(ID, 'calc-cli/src/main.rs');
const ERR = repoFile(ID, 'calc-core/src/error.rs');
const nth = (text, s) => text.split('\n')[lineOf(text, s) - 1];

const next = lineOf(PARSER, 'let next_min = prec + 1;');
const parens = lineOf(AST, 'c < p || (c == p && !is_right)');
const [npA, npB] = spanOf(AST, 'fn needs_parens(');
const [exA, exB] = spanOf(PARSER, 'fn expr(');
const core = (uses, body, output) => probeBin(`use calc_core::${uses};`, body, output, { dir: 'calc-core' });
const cli = (stdin, extra = {}) => ({ args: [], stdin, ...extra });

export default {
  id: ID,
  stage: 3,
  sizeTier: 'medium',
  runs: [
    { mode: 'run', args: ['--show', 'sample.txt'], output: '1 + 2 * 3 = 7\n(1 + 2) * 3 = 9\n(2 ^ 3) ^ 2 = 64\n10 - 4 - 2 = 8\n-2 ^ 2 = -4' },
    { mode: 'run', args: ['--show', 'errors.txt'], exit: 1, stderr: 'error: unclosed parenthesis' },
    { mode: 'test' },
  ],
  briefing: {
    about:
      'A calculator for integer arithmetic, built as a workspace of two crates. `calc-core` is a library that turns text into tokens, builds an expression tree by precedence climbing, evaluates it with checked 64-bit arithmetic and writes a tree back as text. `calc-cli` is a command-line front end that reads one expression per line, prints the result (or, with `--show`, the expression as the parser understood it) and draws a caret under the position of an error. The README states the rules of the language.',
    files: [
      { path: 'calc-core/src/lib.rs', role: 'Declares the modules and the two entry points, `parse` and `evaluate`.' },
      { path: 'calc-core/src/error.rs', role: 'One error enum per stage, the `CalcError` that wraps them, `From` conversions and messages.' },
      { path: 'calc-core/src/lexer.rs', role: 'Turns text into tokens with their byte positions, and its unit tests.' },
      { path: 'calc-core/src/ast.rs', role: 'The expression tree, operator precedence and associativity, and `Display` that writes a tree back as text.' },
      { path: 'calc-core/src/parser.rs', role: 'The recursive precedence-climbing parser that builds the tree from tokens.' },
      { path: 'calc-core/src/eval.rs', role: 'Evaluates a tree with checked arithmetic and reports overflow, zero division and bad exponents.' },
      { path: 'calc-core/tests/evaluate.rs', role: 'Integration tests: values, error stages and positions, and simple round trips through `Display`.' },
      { path: 'calc-cli/src/main.rs', role: 'Reads the input, runs `parse` and `eval` per line and prints results and errors.' },
      { path: 'calc-cli/src/render.rs', role: 'Formats an error with the source line and a caret under the position.' },
    ],
    lessons: ['rust-enums-match', 'rust-box-rc', 'rust-result', 'rust-error-design', 'rust-modules-cargo', 'rust-testing', 'rust-std-traits'],
    lookFor: [
      'Follow one expression through every function from `main` to the printed line and note the type that crosses each boundary.',
      'Take each rule of the README and find the one place in the library that enforces it, then test the rule on a case with three operands.',
      'Check that the text `Display` writes for a tree would parse back into the same tree.',
      'Find every `?` and say which `From` conversion it uses to turn one stage error into another.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'click_line',
      concepts: ['rust-enums-match', 'rust-box-rc', 'rust-result'],
      file: 'sample.txt',
      prompt: 'The README says `^` is right associative, so `2 ^ 3 ^ 2` is 512. The recorded run on sample.txt shows the parser grouping it as `(2 ^ 3) ^ 2`, which is 64. Click the line that decides where the right operand of an operator starts.',
      answerKey: { file: 'calc-core/src/parser.rs', range: [next, next] },
      hints: ['An operator that groups to the right must let its own operator appear again in its right operand.'],
      difficulty: 3,
      verify: {
        fix: { file: 'calc-core/src/parser.rs', line: next, text: '            let next_min = if op.right_assoc() { prec } else { prec + 1 };' },
        check: core('evaluate', 'println!("{:?}", evaluate("2 ^ 3 ^ 2"));', 'Ok(512)'),
      },
    },
    {
      key: 'q2',
      type: 'click_function',
      concepts: ['rust-std-traits', 'rust-enums-match'],
      file: 'sample.txt',
      prompt: 'In the recorded run, `10 - (4 - 2)` is shown as `10 - 4 - 2 = 8`, but the text shown would be 4 if it were typed in. Click the function that decides whether an operand is written in parentheses.',
      answerKey: { file: 'calc-core/src/ast.rs', name: 'needs_parens' },
      hints: ['Compare the cases of an operand on the left and on the right of an operator with the same precedence.'],
      difficulty: 3,
      verify: {
        fix: { file: 'calc-core/src/ast.rs', line: parens, text: '    c < p || (c == p && is_right != parent.right_assoc())' },
        check: core('parse', 'println!("{}", parse("10 - (4 - 2)").unwrap());\nprintln!("{}", parse("1 - 2 - 3").unwrap());', '10 - (4 - 2)\n1 - 2 - 3'),
      },
    },
    {
      key: 'q3',
      type: 'ordered_trace',
      concepts: ['rust-result', 'rust-modules-cargo', 'rust-iterators'],
      file: 'calc-cli/src/main.rs',
      prompt: 'The program is started with `--show` and given the single line `1 + 2`. Put these functions in the order in which each one is first entered.',
      answerKey: {
        steps: [
          { file: 'calc-cli/src/main.rs', name: 'main' },
          { file: 'calc-cli/src/main.rs', name: 'answer' },
          { file: 'calc-core/src/lib.rs', name: 'parse' },
          { file: 'calc-core/src/lexer.rs', name: 'tokenize' },
          { file: 'calc-core/src/parser.rs', name: 'expr' },
          { file: 'calc-core/src/parser.rs', name: 'prefix' },
          { file: 'calc-core/src/eval.rs', name: 'eval' },
          { file: 'calc-core/src/ast.rs', name: 'fmt' },
        ],
      },
      hints: ['The result is computed before the text of the line is built, and building the text starts with the tree.'],
      difficulty: 4,
      verify: {
        trace: {
          args: ['--show'],
          stdin: '1 + 2\n',
          probes: [
            probe('calc-cli/src/main.rs', nth(CLI, 'fn main() -> ExitCode {'), 'main'),
            probe('calc-cli/src/main.rs', nth(CLI, 'fn answer('), 'answer'),
            probe('calc-core/src/lib.rs', nth(LIB, 'pub fn parse('), 'parse'),
            probe('calc-core/src/lexer.rs', nth(LEXER, 'pub fn tokenize('), 'tokenize'),
            probe('calc-core/src/parser.rs', nth(PARSER, '    fn expr('), 'expr'),
            probe('calc-core/src/parser.rs', nth(PARSER, '    fn prefix('), 'prefix'),
            probe('calc-core/src/eval.rs', nth(EVAL, 'pub fn eval('), 'eval'),
            probe('calc-core/src/ast.rs', nth(AST, '    fn fmt(&self, f: &mut fmt::Formatter<\'_>) -> fmt::Result {'), 'fmt'),
          ],
        },
      },
    },
    {
      key: 'q4',
      type: 'multi_select',
      concepts: ['rust-error-design', 'rust-result', 'rust-enums-match'],
      file: 'calc-core/src/eval.rs',
      prompt: 'Which of these input lines make the program report an error? Select all that apply.',
      choices: ['`2 ^ -1`', '`-9223372036854775808`', '`9223372036854775807 + 1`', '`0 ^ 0`', '`-(-5)`'],
      answerKey: { correct: [0, 1, 2] },
      hints: ['Follow each line through the lexer, the parser and the evaluator in turn; an error can come from any of the three.'],
      difficulty: 4,
      verify: {
        checks: [
          cli('2 ^ -1\n', { exit: 1, stderr: 'error: negative exponent' }),
          cli('-9223372036854775808\n', { exit: 1, stderr: 'error: number does not fit in 64 bits' }),
          cli('9223372036854775807 + 1\n', { exit: 1, stderr: 'error: arithmetic overflow' }),
          cli('0 ^ 0\n', { output: '1' }),
          cli('-(-5)\n', { output: '5' }),
        ],
      },
    },
    {
      key: 'q5',
      type: 'short_answer',
      concepts: ['rust-strings', 'rust-error-design'],
      file: 'calc-cli/src/render.rs',
      prompt: 'The line `2 * (3 + 4` is missing its closing parenthesis. The error message prints the line and a caret under it. Counting the characters of the expression from 1, which character does the caret sit under?',
      answerKey: { accept: ['5'], match: 'number' },
      hints: ['The error stores a position for the opening parenthesis, not for the end of the line. Positions count from 0.'],
      difficulty: 3,
      verify: {
        checks: [cli('2 * (3 + 4\n', { exit: 1, stderr: 'unclosed parenthesis\n  2 * (3 + 4\n      ^' })],
      },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['rust-error-design', 'rust-modules-cargo', 'rust-enums-match', 'rust-box-rc'],
      file: 'calc-core/src/lib.rs',
      task: 'codebase-summary',
      prompt: 'Summarise this workspace for a new maintainer: what each crate does and how the files of the library fit together, how an expression travels from text to a printed result, how errors from the three stages reach the caller, and which two rules of the README the current code breaks.',
      rubric: [
        { id: 'layout', point: 'Says the workspace has a library crate calc-core (lexer, ast, parser, eval, error) and a binary crate calc-cli that depends on it by path, and that lib.rs exposes parse and evaluate.', weight: 1 },
        { id: 'pipeline', point: 'Says text goes through tokenize (tokens with byte positions), the Parser (precedence climbing, building a tree of Expr with Box), and eval (checked arithmetic) in order, and the CLI prints the value or, with --show, the tree via Display.', weight: 2 },
        { id: 'errors', point: 'Says each stage has its own error enum, CalcError wraps them with From impls so ? converts them automatically, and the CLI turns the position into a caret under the source line.', weight: 2 },
        { id: 'assoc', point: 'Says the parser uses prec + 1 for every operator, so ^ groups to the left and 2 ^ 3 ^ 2 is 64, while the README requires right associativity (512).', weight: 2 },
        { id: 'parens', point: 'Says needs_parens parenthesizes an operand at equal precedence on the left instead of the right (it ignores right associativity), so 10 - (4 - 2) is written 10 - 4 - 2, text that means something else.', weight: 2 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          layout: 'Cargo.toml (workspace members), calc-cli/Cargo.toml (path dependency), calc-core/src/lib.rs (mod list, parse, evaluate)',
          pipeline: `calc-core/src/lib.rs:${lineOf(LIB, 'pub fn parse(')}-${lineOf(LIB, 'pub fn parse(') + 3}, parser.rs expr ${exA}-${exB}, eval.rs, calc-cli/src/main.rs answer`,
          errors: `calc-core/src/error.rs (four enums, three From impls, position), lib.rs uses ? in parse and evaluate; calc-cli/src/render.rs caret_line`,
          assoc: `calc-core/src/parser.rs:${next} (prec + 1); the recorded run shows "(2 ^ 3) ^ 2 = 64"`,
          parens: `calc-core/src/ast.rs:${parens} inside needs_parens ${npA}-${npB}; the recorded run shows "10 - 4 - 2 = 8"`,
        },
      },
    },
  ],
};
