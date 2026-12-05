import { lineOf, probe, probeTest, repoFile, spanOf } from '../stagelib.mjs';

const ID = 'rust-s2-todo';
const MAIN = repoFile(ID, 'src/main.rs');
const sig = (s) => MAIN.split('\n')[lineOf(MAIN, s) - 1];

const concat = lineOf(MAIN, 'words.concat()');
const newId = lineOf(MAIN, 'let id = self.items.len() as u32 + 1;');
const [pcA, pcB] = spanOf(MAIN, 'fn parse_command(');
const [addA, addB] = spanOf(MAIN, 'fn add(&mut self');

export default {
  id: ID,
  stage: 2,
  sizeTier: 'small',
  runs: [
    { mode: 'run', args: ['list', '--all'], output: '[x]  1  Order flour\n[ ]  3  Bake bread\n[ ]  4  Call the bank' },
    { mode: 'run', args: ['add', 'Buy', 'oat', 'milk'], output: 'added 4: Buyoatmilk' },
    { mode: 'test' },
  ],
  briefing: {
    about:
      'A command-line task list. The items live in `todo.txt`, one per line as `id|state|text`. Each run reads the file, applies one command given as arguments (`list`, `add`, `done`, `rm`), saves the file when the command changes something and prints the result. The Study console shows two runs started from the same `todo.txt`, and the unit tests.',
    files: [
      { path: 'src/main.rs', role: 'The whole program: command and error types, argument parsing, the item store, execution, file handling, tests.' },
    ],
    lessons: ['rust-enums-match', 'rust-patterns', 'rust-structs', 'rust-option', 'rust-result', 'rust-collections'],
    lookFor: [
      'Compare what the README promises about each field of an item with todo.txt and with what each command writes back.',
      'Run each command by hand against the recorded input and compare the printed text with what you typed.',
      'Read the slice patterns of the argument parser as a table: which argument lists reach which command.',
      'Notice what the tests cover and what none of them touch.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'click_line',
      concepts: ['rust-patterns', 'rust-strings'],
      file: 'README.md',
      prompt: 'In the recorded run that adds `Buy oat milk`, the program reports the new item as `Buyoatmilk`, while the README says the words are joined with single spaces. Click the line that builds the text of the new item.',
      answerKey: { file: 'src/main.rs', range: [concat, concat] },
      hints: ['The words arrive as a slice of strings. Which slice method joins them, and what does it put between them?'],
      difficulty: 2,
      verify: {
        fix: { file: 'src/main.rs', line: concat, text: '        [cmd, words @ ..] if cmd == "add" && !words.is_empty() => Ok(Command::Add(words.join(" "))),' },
        check: probeTest('println!("probe {:?}", parse_command(&["add".to_string(), "buy".to_string(), "milk".to_string()]));', { contains: 'probe Ok(Add("buy milk"))' }),
      },
    },
    {
      key: 'q2',
      type: 'click_function',
      concepts: ['rust-collections', 'rust-structs'],
      file: 'todo.txt',
      prompt: 'todo.txt holds the ids 1, 3 and 4, yet the recorded run that creates an item reports the id 4, which "Call the bank" already has. Click the function that chooses the id of a new item.',
      answerKey: { file: 'src/main.rs', name: 'add' },
      hints: ['What does the number of items have to do with the highest id once an item has been removed?'],
      difficulty: 3,
      verify: {
        fix: { file: 'src/main.rs', line: newId, text: '        let id = self.items.iter().map(|item| item.id).max().map_or(1, |highest| highest + 1);' },
        check: probeTest('let mut store = Store::parse("1|open|a\\n3|open|b\\n4|open|c\\n").unwrap();\nprintln!("probe {}", store.add("d".to_string()));', { contains: 'probe 5' }),
      },
    },
    {
      key: 'q3',
      type: 'ordered_trace',
      concepts: ['rust-result', 'rust-enums-match', 'rust-structs'],
      file: 'src/main.rs',
      prompt: 'The program is started with the arguments `done 3`. Put these functions in the order in which each one is first entered.',
      answerKey: { steps: ['main', 'run', 'parse_command', 'parse', 'execute', 'find_mut', 'to_text'].map((name) => ({ file: 'src/main.rs', name })) },
      hints: ['The command is parsed before the file is read, and the file is written after the command has run.'],
      difficulty: 3,
      verify: {
        trace: {
          args: ['done', '3'],
          probes: [
            probe('src/main.rs', sig('fn main() -> ExitCode {'), 'main'),
            probe('src/main.rs', sig('fn run('), 'run'),
            probe('src/main.rs', sig('fn parse_command('), 'parse_command'),
            probe('src/main.rs', sig('    fn parse('), 'parse'),
            probe('src/main.rs', sig('fn execute('), 'execute'),
            probe('src/main.rs', sig('    fn find_mut('), 'find_mut'),
            probe('src/main.rs', sig('    fn to_text('), 'to_text'),
          ],
        },
      },
    },
    {
      key: 'q4',
      type: 'mcq',
      concepts: ['rust-option', 'rust-error-design'],
      file: 'src/main.rs',
      prompt: 'What happens when the program is started with `done 0`?',
      choices: [
        'It stops with an arithmetic overflow, because the id is turned into a position by subtracting one.',
        'It prints a usage message, because 0 is not accepted as a number.',
        'It prints `no item with id 0` and exits with failure.',
        'It marks the first item done, because 0 is the position of the first item.',
      ],
      answerKey: { correct: 2 },
      hints: ['Follow the id from the argument parser to the place that looks for the item.'],
      difficulty: 3,
      verify: {
        checks: [{ args: ['done', '0'], exit: 1, stderr: 'todo: no item with id 0' }, { args: ['done', 'zero'], exit: 1, stderr: 'usage: todo list' }],
      },
    },
    {
      key: 'q5',
      type: 'free_text',
      concepts: ['rust-patterns', 'rust-enums-match', 'rust-result'],
      file: 'src/main.rs',
      task: 'explain-function',
      prompt: 'Explain what `parse_command` does: which argument lists reach which command, how the patterns and their conditions decide, what happens to an argument list that fits none of them and to an id that is not a number, and what is wrong with the text of a new item.',
      rubric: [
        { id: 'slice', point: 'Says the match is on the slice of arguments and each arm is a slice pattern ([cmd], [cmd, flag], [cmd, words @ ..], [cmd, id]) that fixes how many arguments there are, with `words @ ..` capturing the rest.', weight: 2 },
        { id: 'guards', point: 'Says the guards (if cmd == "list", flag == "--all", !words.is_empty()) choose the command by name, so the same shape [cmd, id] reaches done or rm by the guard, and add needs at least one word.', weight: 2 },
        { id: 'variants', point: 'Says each arm builds a Command enum variant: List { all }, Add(String), Done(u32), Remove(u32), and the result is a Result so errors are values.', weight: 1 },
        { id: 'errors', point: 'Says an argument list that fits no arm (empty, unknown command, wrong count) reaches `_` and gives TodoError::Usage, and parse_id turns a parse failure into the same error with map_err and ? so `done zero` is a usage error.', weight: 2 },
        { id: 'concat', point: 'Says words.concat() glues the words together with nothing between them, so `add Buy oat milk` becomes "Buyoatmilk"; join(" ") would give the single spaces the README promises.', weight: 3 },
      ],
      hints: [],
      difficulty: 4,
      verify: {
        evidence: {
          slice: `src/main.rs:${pcA + 1}-${pcB - 1} (the match on args and its slice patterns)`,
          guards: `src/main.rs:${pcA + 2}-${pcA + 6} (the guards on cmd, flag and words)`,
          variants: `src/main.rs:${lineOf(MAIN, 'enum Command')}-${lineOf(MAIN, 'enum Command') + 5} and the Ok(Command::...) arms`,
          errors: `src/main.rs:${lineOf(MAIN, '_ => Err(TodoError::Usage)')} (the catch-all arm) and ${lineOf(MAIN, 'fn parse_id')} (map_err to Usage); \`done zero\` is checked in q4`,
          concat: `src/main.rs:${concat} (words.concat()) and the recorded run that prints "added 4: Buyoatmilk"; the README says single spaces`,
        },
      },
    },
  ],
};
