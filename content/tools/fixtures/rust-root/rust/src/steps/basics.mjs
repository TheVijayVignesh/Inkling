// Steps of the Rust fixture lesson rust-fx-values.
export default {
  'rust-fx-values': [
    {
      kind: 'guess',
      prompt: 'What does this print?',
      code: 'fn main() {\n    println!("{}", 3 + 4);\n}\n',
      choices: ['7', '34', 'nothing'],
      correct: 0,
      reveal: 'The numbers are added first, so it prints 7.',
      verify: { checks: [{ code: 'fn main() {\n    println!("{}", 3 + 4);\n}\n', output: '7' }] },
    },
    { kind: 'explain', title: 'println!', text: 'println! shows a value. This prints `42`.', code: 'fn main() {\n    println!("{}", 42);\n}\n' },
    {
      kind: 'explain',
      title: 'stdin',
      text: 'read_line reads one line. With 21 typed in, this prints `42`.',
      code: 'fn main() {\n    let mut s = String::new();\n    std::io::stdin().read_line(&mut s).unwrap();\n    let n: i32 = s.trim().parse().unwrap();\n    println!("{}", n * 2);\n}\n',
      verify: { stdin: '21\n', output: '42' },
    },
    { kind: 'watch', text: 'Watch the snippet run once.' },
    { kind: 'gotcha', text: 'Assigning twice to a binding without mut is error E0384.', code: 'fn main() {\n    let x = 1;\n    x = 2;\n    println!("{x}");\n}\n', expectCompileError: { code: 'E0384', line: 3 } },
    { kind: 'recap', points: ['let binds a name.', 'println! shows a value.'] },
  ],
};
