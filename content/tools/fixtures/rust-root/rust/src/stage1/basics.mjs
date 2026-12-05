// Test fixture for content/tools/build-rust.test.ts: two tiny Rust lessons (not content; never published).
const F = (code) => '```rust\n' + code + '```';
export default [
  {
    concept: 'rust-fx-values',
    lesson: {
      mentalModel: 'let binds a name to a value: `let x = 3;`. This lesson adds two names and prints `7`.',
      snippet: 'fn main() {\n    let x = 3;\n    let y = 4;\n    println!("{}", x + y);\n}\n',
      gotcha: 'A let binding is immutable unless it says mut.',
      verify: { output: '7' },
    },
    questions: [
      { key: 'a', type: 'predict_output', difficulty: 1, prompt: `What does this program print?\n${F('fn main() {\n    let n = 2;\n    println!("{} {}", n, n * 5);\n}\n')}`, hints: [], verify: {} },
      {
        key: 'b',
        type: 'mcq',
        difficulty: 1,
        prompt: 'Which keyword starts a function definition?',
        choices: ['func', 'def', 'fn'],
        answerKey: { correct: 2 },
        hints: [],
        verify: { checks: [{ code: 'fn f() -> i32 {\n    1\n}\nfn main() {\n    println!("{}", f());\n}\n', output: '1' }] },
      },
      {
        key: 'c',
        type: 'short_answer',
        difficulty: 2,
        prompt: `rustc rejects this program. Which error code does it report?\n${F('fn main() {\n    let x = 1;\n    x = 2;\n    println!("{x}");\n}\n')}`,
        answerKey: { accept: ['E0384'], match: 'text' },
        hints: [],
        verify: { checks: [{ code: 'fn main() {\n    let x = 1;\n    x = 2;\n    println!("{x}");\n}\n', error: { code: 'E0384', line: 3 } }] },
      },
      {
        key: 'd',
        type: 'spot_error',
        difficulty: 2,
        prompt: `Which line keeps this from compiling?\n${F('fn main() {\n    let x = 1;\n    x += 1;\n    println!("{x}");\n}\n')}`,
        answerKey: { lines: [2] },
        hints: [],
        verify: { fix: { line: 2, text: '    let mut x = 1;' }, intended: '2' },
      },
    ],
  },
  {
    concept: 'rust-fx-moves',
    questions: [
      {
        key: 'a',
        type: 'mcq',
        difficulty: 1,
        prompt: `On which line does rustc report the error?\n${F('fn main() {\n    let s = String::from("a");\n    let t = s;\n    println!("{s} {t}");\n}\n')}`,
        choices: ['2', '3', '4'],
        answerKey: { correct: 2 },
        hints: [],
        verify: { checks: [{ code: 'fn main() {\n    let s = String::from("a");\n    let t = s;\n    println!("{s} {t}");\n}\n', error: { code: 'E0382', line: 4 } }] },
      },
      {
        key: 'b',
        type: 'fill_blank',
        difficulty: 1,
        prompt: `Fill the blank so it prints \`a a\`.\n${F('fn main() {\n    let s = String::from("a");\n    let t = s.___();\n    println!("{s} {t}");\n}\n')}`,
        answerKey: { blanks: [['clone']] },
        hints: [],
        verify: { output: 'a a' },
      },
      {
        key: 'c',
        type: 'mcq',
        difficulty: 2,
        prompt: 'What happens when this program runs?\n```rust\nfn main() {\n    let v = vec![1, 2, 3];\n    let i = v.len();\n    println!("{}", v[i]);\n}\n```',
        choices: ['It prints 3', 'It panics: index out of bounds', 'It prints 0'],
        answerKey: { correct: 1 },
        hints: [],
        verify: { checks: [{ code: 'fn main() {\n    let v = vec![1, 2, 3];\n    let i = v.len();\n    println!("{}", v[i]);\n}\n', panic: { contains: 'index out of bounds', line: 4 } }] },
      },
      {
        key: 'd',
        type: 'mcq',
        difficulty: 2,
        prompt: 'In a debug build, what does `255u8 + 1` (computed at run time) do?',
        choices: ['Wraps to 0', 'Panics with an overflow', 'Saturates at 255'],
        answerKey: { correct: 1 },
        hints: [],
        verify: {
          checks: [
            { code: 'fn main() {\n    let x: u8 = std::hint::black_box(255);\n    println!("{}", x + 1);\n}\n', panic: 'attempt to add with overflow' },
            { code: 'fn main() {\n    let x: u8 = std::hint::black_box(255);\n    println!("{}", x + 1);\n}\n', profile: 'release', output: '0' },
          ],
        },
      },
    ],
  },
];
