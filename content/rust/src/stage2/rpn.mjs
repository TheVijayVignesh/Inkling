import { lineOf, probe, probeTest, repoFile, spanOf } from '../stagelib.mjs';

const ID = 'rust-s2-rpn';
const MAIN = repoFile(ID, 'src/main.rs');
const SAMPLE = repoFile(ID, 'sample.rpn');
const ERRORS = repoFile(ID, 'errors.rpn');
const sig = (s) => MAIN.split('\n')[lineOf(MAIN, s) - 1];

const rem = lineOf(MAIN, 'Op::Rem => a.checked_rem(b)');
const left = lineOf(MAIN, 'if stack.len() > 2 {');
const range = lineOf(MAIN, 'if b > i64::from(u32::MAX) {');
const [apA, apB] = spanOf(MAIN, 'fn apply(');
const [evA, evB] = spanOf(MAIN, 'fn eval(');

export default {
  id: ID,
  stage: 2,
  sizeTier: 'small',
  runs: [
    { mode: 'run', stdin: SAMPLE, output: '3 4 + = 7\n5 1 2 + 4 * + 3 - = 14\n-7 3 % = -1\n2 10 ^ = 1024\n1 2 = 2' },
    { mode: 'run', stdin: ERRORS, exit: 1, stderr: "line 4: '+' needs two values on the stack" },
    { mode: 'test' },
  ],
  briefing: {
    about:
      'A reverse Polish notation calculator on 64-bit integers. Every line of standard input is an expression such as `5 1 2 + 4 * + 3 -`; numbers are pushed on a stack and each operator takes its two operands from the top. Results go to standard output, errors to standard error with the line number. The README lists the rules of the arithmetic. The Study console shows a run on `sample.rpn`, a run on `errors.rpn` and the unit tests.',
    files: [
      { path: 'src/main.rs', role: 'The whole program: tokens, errors, checked arithmetic, the stack evaluator, the line loop and unit tests.' },
    ],
    lessons: ['rust-numbers', 'rust-enums-match', 'rust-result', 'rust-collections', 'rust-testing'],
    lookFor: [
      'Test every rule of the README against the matching line of the program, one rule at a time.',
      'Compare each recorded result with what the README says it must be, including the signs.',
      'Follow an operand from the stack into the arithmetic and note every conversion and every comparison it meets.',
      'List the inputs the unit tests use, then think of the nearest input they never try.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'click_line',
      concepts: ['rust-numbers', 'rust-option'],
      file: 'README.md',
      prompt: 'The README says `-7 3 %` is 2, but the recorded run on sample.rpn prints -1 for it. Click the line that computes the remainder.',
      answerKey: { file: 'src/main.rs', range: [rem, rem] },
      hints: ['Integer types have more than one remainder method. Which one never returns a negative number for a positive divisor?'],
      difficulty: 2,
      verify: {
        fix: { file: 'src/main.rs', line: rem, text: '        Op::Rem => a.checked_rem_euclid(b),' },
        check: probeTest('println!("probe {:?} {:?}", eval(&tokenize("-7 3 %").unwrap()), eval(&tokenize("7 -3 %").unwrap()));', { contains: 'probe Ok(2) Ok(1)' }),
      },
    },
    {
      key: 'q2',
      type: 'click_function',
      concepts: ['rust-collections', 'rust-result'],
      file: 'sample.rpn',
      prompt: 'The README says an expression must leave exactly one value, yet the recorded run accepts the last line of sample.rpn and prints a result for it. Click the function that looks at what is left on the stack at the end.',
      answerKey: { file: 'src/main.rs', name: 'eval' },
      hints: ['What does the program do with two leftover values, and with three?'],
      difficulty: 3,
      verify: {
        fix: { file: 'src/main.rs', line: left, text: '    if stack.len() > 1 {' },
        check: probeTest('println!("probe {:?} {:?}", eval(&tokenize("1 2").unwrap()), eval(&tokenize("1").unwrap()));', { contains: 'probe Err(Leftover(2)) Ok(1)' }),
      },
    },
    {
      key: 'q3',
      type: 'ordered_trace',
      concepts: ['rust-result', 'rust-enums-match', 'rust-iterators'],
      file: 'src/main.rs',
      prompt: 'The input is the single line `3 4 +`. Put these functions in the order in which each one is first entered.',
      answerKey: { steps: ['main', 'tokenize', 'parse_token', 'eval', 'apply'].map((name) => ({ file: 'src/main.rs', name })) },
      hints: ['The whole line is turned into tokens before the first operator is applied.'],
      difficulty: 3,
      verify: {
        trace: {
          stdin: '3 4 +\n',
          probes: [
            probe('src/main.rs', sig('fn main() -> ExitCode {'), 'main'),
            probe('src/main.rs', sig('fn tokenize('), 'tokenize'),
            probe('src/main.rs', sig('fn parse_token('), 'parse_token'),
            probe('src/main.rs', sig('fn eval('), 'eval'),
            probe('src/main.rs', sig('fn apply('), 'apply'),
          ],
        },
      },
    },
    {
      key: 'q4',
      type: 'mcq',
      concepts: ['rust-numbers', 'rust-option'],
      file: 'src/main.rs',
      prompt: 'The README says the exponent of `^` must be zero or positive, otherwise it is an error. What does the program print for the line `0 -1 ^`?',
      choices: [
        '`line 1: exponent out of range` on standard error.',
        '`0 -1 ^ = 0`, because -1 is converted to an unsigned number of about four billion and zero to that power is zero.',
        '`line 1: arithmetic overflow` on standard error, because the converted exponent is too large for the result.',
        '`0 -1 ^ = 1`, because any number to a negative power is treated as the power zero.',
      ],
      answerKey: { correct: 1 },
      hints: ['What does `-1 as u32` give? Then look at which comparison guards the cast.'],
      difficulty: 4,
      verify: {
        checks: [
          { stdin: '0 -1 ^\n', output: '0 -1 ^ = 0' },
          { stdin: '2 -1 ^\n', exit: 1, stderr: 'line 1: arithmetic overflow' },
        ],
      },
    },
    {
      key: 'q5',
      type: 'free_text',
      concepts: ['rust-numbers', 'rust-option', 'rust-result'],
      file: 'src/main.rs',
      task: 'explain-function',
      prompt: 'Explain what `apply` does for each operator: how it avoids silent wrapping, what happens for a zero divisor and for an exponent, how its `Option` becomes a `Result` the caller can use with `?`, and where its results differ from what the README promises.',
      rubric: [
        { id: 'checked', point: 'Says each arm uses a checked_* method that returns None instead of wrapping or panicking when the result does not fit in an i64 (including i64::MIN / -1 for division).', weight: 2 },
        { id: 'zero', point: 'Says division and remainder test for a zero divisor first, through match guards (Op::Div if b == 0), and return DivideByZero before the checked method is reached.', weight: 1 },
        { id: 'option', point: 'Says the match produces an Option<i64>, and result.ok_or(EvalError::Overflow) turns None into the Overflow error so eval can propagate it with ?.', weight: 2 },
        { id: 'rem', point: 'Says checked_rem is the truncating remainder, so `-7 3 %` gives -1 while the README promises 2; checked_rem_euclid is the one that matches.', weight: 2 },
        { id: 'pow', point: 'Says the exponent guard only rejects values above u32::MAX; a negative exponent passes it and `b as u32` wraps it to a huge unsigned number, so `0 -1 ^` prints 0 and `2 -1 ^` overflows instead of reporting an exponent error.', weight: 3 },
      ],
      hints: [],
      difficulty: 4,
      verify: {
        evidence: {
          checked: `src/main.rs:${lineOf(MAIN, 'Op::Add => a.checked_add(b)')}-${lineOf(MAIN, 'Op::Mul => a.checked_mul(b)')} (checked_add, checked_sub, checked_mul) and the Div arm; apply is ${apA}-${apB}`,
          zero: `src/main.rs:${lineOf(MAIN, 'Op::Div if b == 0')} and ${lineOf(MAIN, 'Op::Rem if b == 0')} (guards before the checked calls)`,
          option: `src/main.rs:${lineOf(MAIN, 'result.ok_or(EvalError::Overflow)')} (ok_or) and the ? in eval at ${lineOf(MAIN, 'stack.push(apply(op, a, b)?)')}`,
          rem: `src/main.rs:${rem} (checked_rem); the recorded run prints "-7 3 % = -1"`,
          pow: `src/main.rs:${range}-${range + 3} (only an upper bound) and ${range + 3} (b as u32); q4 shows 0 -1 ^ = 0`,
        },
      },
    },
  ],
};
