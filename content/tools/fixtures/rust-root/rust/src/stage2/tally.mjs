// Test fixture for content/tools/build-stages-rust.test.ts (Stage 2 source shape for a rust repo). Not content; never published.
const probe = (body, output) => ({ files: { 'src/bin/probe.rs': `use tally::Tally;\nfn main() {\n    let mut t = Tally::new();\n${body}}\n` }, bin: 'probe', output });

export default {
  id: 'rust-s2-tally',
  stage: 2,
  sizeTier: 'small',
  runs: [{ mode: 'run', output: 'total 3' }, { mode: 'test' }],
  briefing: {
    about: 'Counts events in three buckets. `src/main.rs` adds a few events and prints the sum; `src/lib.rs` holds the Tally type.',
    files: [
      { path: 'src/main.rs', role: 'Adds sample events and prints the sum.' },
      { path: 'src/lib.rs', role: 'The Tally type: new, add and total.' },
    ],
    lessons: ['rust-fx-values'],
    lookFor: ['Which buckets the sum reads.', 'What happens to a bucket number outside 0 to 2.'],
  },
  questions: [
    {
      key: 'q1',
      type: 'click_line',
      concepts: ['rust-fx-values'],
      file: 'src/main.rs',
      prompt: 'Events counted in the last bucket never show up in the printed sum. Click the line that causes it.',
      answerKey: { file: 'src/lib.rs', range: [16, 16] },
      hints: [],
      difficulty: 2,
      verify: {
        fix: { file: 'src/lib.rs', line: 16, text: '        self.counts.iter().sum()' },
        check: probe('    t.add(2);\n    println!("{}", t.total());\n', '1'),
      },
    },
    {
      key: 'q2',
      type: 'ordered_trace',
      concepts: ['rust-fx-values'],
      file: 'src/main.rs',
      prompt: 'List the functions that run, in the order they start, from the moment the program starts until the result is printed.',
      answerKey: { steps: [{ file: 'src/main.rs', name: 'main' }, { file: 'src/lib.rs', name: 'new' }, { file: 'src/lib.rs', name: 'add' }, { file: 'src/lib.rs', name: 'total' }] },
      hints: [],
      difficulty: 2,
      verify: {
        trace: {
          probes: [
            { file: 'src/main.rs', from: 'fn main() {\n', to: 'fn main() {\n    println!("@@trace main");\n' },
            { file: 'src/lib.rs', from: '    pub fn new() -> Self {\n', to: '    pub fn new() -> Self {\n        println!("@@trace new");\n' },
            { file: 'src/lib.rs', from: '    pub fn add(&mut self, bucket: usize) {\n', to: '    pub fn add(&mut self, bucket: usize) {\n        println!("@@trace add");\n' },
            { file: 'src/lib.rs', from: '    pub fn total(&self) -> u32 {\n', to: '    pub fn total(&self) -> u32 {\n        println!("@@trace total");\n' },
          ],
        },
      },
    },
  ],
};
