import { lineOf, probe, probeBin, repoFile, spanOf } from '../stagelib.mjs';

const ID = 'rust-s3-ledger';
const f = (p) => repoFile(ID, p);
const MONEY = f('src/money.rs');
const TRANSFER = f('src/commands/transfer.rs');
const WITHDRAW = f('src/commands/withdraw.rs');
const OPEN = f('src/commands/open.rs');
const MODRS = f('src/commands/mod.rs');
const LEDGER = f('src/ledger.rs');
const REPORT = f('src/report.rs');
const EVENT = f('src/event.rs');
const MAIN = f('src/main.rs');
const nth = (text, s) => text.split('\n')[lineOf(text, s) - 1];

const frac = lineOf(MONEY, 'let frac: i64 = frac.parse()');
const bal = lineOf(TRANSFER, 'let balance = ledger.balance(&self.to)?;');
const wd = lineOf(WITHDRAW, 'if balance <= amount {');
const [pcA, pcB] = spanOf(MODRS, 'pub fn parse_command(');
const [exA, exB] = spanOf(LEDGER, 'pub fn execute(');
const [apA, apB] = spanOf(LEDGER, 'fn apply(');

const api = (body, output, extra) => probeBin('use ledger::commands::parse_command;\nuse ledger::Ledger;', `let mut ledger = Ledger::new();\nfor line in ["open a", "open b", "deposit a 100", "deposit b 5"] {\n    ledger.execute(parse_command(line).unwrap().as_ref()).unwrap();\n}\n${body}`, output, extra);
const script = (line, contains) => ({ args: ['t.txt'], files: { 't.txt': `open alice\ndeposit alice 10\n${line}\n` }, contains });

export default {
  id: ID,
  stage: 3,
  sizeTier: 'medium',
  runs: [
    { mode: 'run', args: ['sample.txt'], output: "+ opened alice\n+ opened bob\n+ deposited 100.00 to alice\n+ deposited 12.05 to bob\n+ withdrew 40.00 from alice\nline 7: error: insufficient funds in alice: has 60.00, needs 60.00\n+ withdrew 50.00 from bob\n+ deposited 50.00 to alice\nline 9: error: no account named carol\nline 10: error: the amount must be more than zero\nbalances:\n  alice 110.00\n  bob -37.95" },
    { mode: 'test' },
  ],
  briefing: {
    about:
      'An event-sourced bank ledger. A script of commands (`open`, `deposit`, `withdraw`, `transfer`) is read line by line. Each command is a small struct behind a trait object that looks at the current state and decides which events to record, or refuses. The ledger applies the events, which is the only way a balance changes, and keeps them in a log from which the whole state can be rebuilt. Errors are separate types for parsing, for the ledger and for the script, joined with `From`. The README states the rules. The Study console shows a run on `sample.txt` and the tests.',
    files: [
      { path: 'src/lib.rs', role: 'Declares the modules and shows the flow from script line to new state.' },
      { path: 'src/error.rs', role: 'The error enums of each layer, their messages, and the `From` conversions between them.' },
      { path: 'src/money.rs', role: 'The `Money` type in cents: parsing from text, display, checked addition, and unit tests.' },
      { path: 'src/event.rs', role: 'The `Event` enum, the facts that are logged, and how they are printed.' },
      { path: 'src/ledger.rs', role: 'Balances and the log; `execute` asks a command to decide, `apply` changes state, `replay` rebuilds it.' },
      { path: 'src/commands/mod.rs', role: 'The `Command` trait, the helper that rejects zero amounts, and `parse_command` that builds trait objects.' },
      { path: 'src/commands/open.rs', role: 'The command that opens an account, refusing a name that exists.' },
      { path: 'src/commands/deposit.rs', role: 'The command that adds money to an account.' },
      { path: 'src/commands/withdraw.rs', role: 'The command that takes money out of an account, refusing if the balance is too small.' },
      { path: 'src/commands/transfer.rs', role: 'The command that moves money between two accounts as two events.' },
      { path: 'src/report.rs', role: 'Runs a script against a new ledger and builds the report lines and the failure count.' },
      { path: 'src/main.rs', role: 'Reads the script file and prints the report.' },
      { path: 'tests/ledger.rs', role: 'Integration tests through the public API: balances, transfers, replay and refused commands.' },
    ],
    lessons: ['rust-trait-objects', 'rust-error-design', 'rust-modules-cargo', 'rust-std-traits', 'rust-patterns', 'rust-result', 'rust-testing'],
    lookFor: [
      'Compare each balance and each message in the recorded run with the rules of the README, one script line at a time.',
      'For every command, list what its check reads and what its events change, and compare both with the README rule for that command.',
      'Find the single place where balances change, and check that every other function only reads them.',
      'Track how a failure in a small function reaches the printed line: which `?` converts it, and into which type.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'click_line',
      concepts: ['rust-std-traits', 'rust-strings', 'rust-result'],
      file: 'sample.txt',
      prompt: 'In the recorded run, the script line `deposit bob 12.5` leaves bob with 12.05, although the README says 12.5 means twelve dollars fifty. Click the line that turns the part after the decimal point into cents.',
      answerKey: { file: 'src/money.rs', range: [frac, frac] },
      hints: ['What number does the text "5" parse to, and what should "5" mean after a decimal point?'],
      difficulty: 3,
      verify: {
        fix: { file: 'src/money.rs', line: frac, text: '        let frac: i64 = format!("{frac:0<2}").parse().map_err(|_| ParseMoneyError::Digits)?;' },
        check: probeBin('use ledger::Money;', 'println!("{} {} {}", "12.5".parse::<Money>().unwrap(), "12.05".parse::<Money>().unwrap(), "12".parse::<Money>().unwrap());', '12.50 12.05 12.00'),
      },
    },
    {
      key: 'q2',
      type: 'click_function',
      concepts: ['rust-trait-objects', 'rust-result'],
      file: 'sample.txt',
      prompt: 'In the recorded run the transfer from bob to alice of 50 goes through, although bob holds far less, and bob ends with a negative balance. Click the function that checks whether the transfer is allowed.',
      answerKey: { file: 'src/commands/transfer.rs', name: 'decide' },
      hints: ['The refusal message of this check names the sender. Whose balance does the comparison actually read?'],
      difficulty: 3,
      verify: {
        fix: { file: 'src/commands/transfer.rs', line: bal, text: '        let balance = ledger.balance(&self.from)?;' },
        check: api('let result = ledger.execute(parse_command("transfer b a 50").unwrap().as_ref());\nprintln!("{}", result.unwrap_err());', 'insufficient funds in b: has 5.00, needs 50.00'),
      },
    },
    {
      key: 'q3',
      type: 'ordered_trace',
      concepts: ['rust-trait-objects', 'rust-modules-cargo', 'rust-result'],
      file: 'src/main.rs',
      prompt: 'The program is started on a script file that contains the single line `open a`. Arrange these functions in the order in which each one is first entered.',
      answerKey: {
        steps: [
          { file: 'src/main.rs', name: 'main' },
          { file: 'src/report.rs', name: 'run' },
          { file: 'src/report.rs', name: 'step' },
          { file: 'src/commands/mod.rs', name: 'parse_command' },
          { file: 'src/ledger.rs', name: 'execute' },
          { file: 'src/commands/open.rs', name: 'decide' },
          { file: 'src/ledger.rs', name: 'apply' },
          { file: 'src/event.rs', name: 'fmt' },
        ],
      },
      hints: ['The command is decided before any state changes, and the event is printed only after it has been applied.'],
      difficulty: 4,
      verify: {
        trace: {
          args: ['one.txt'],
          files: { 'one.txt': 'open a\n' },
          probes: [
            probe('src/main.rs', nth(MAIN, 'fn main() -> ExitCode {'), 'main'),
            probe('src/report.rs', nth(REPORT, 'pub fn run('), 'run'),
            probe('src/report.rs', nth(REPORT, 'fn step('), 'step'),
            probe('src/commands/mod.rs', nth(MODRS, 'pub fn parse_command('), 'parse_command'),
            probe('src/ledger.rs', nth(LEDGER, '    pub fn execute('), 'execute'),
            probe('src/commands/open.rs', nth(OPEN, '    fn decide('), 'decide'),
            probe('src/ledger.rs', nth(LEDGER, '    fn apply('), 'apply'),
            probe('src/event.rs', nth(EVENT, '    fn fmt('), 'fmt'),
          ],
        },
      },
    },
    {
      key: 'q4',
      type: 'multi_select',
      concepts: ['rust-error-design', 'rust-result', 'rust-trait-objects'],
      file: 'src/ledger.rs',
      prompt: 'An account `alice` is open and holds 10. Which of these script lines make the ledger report an error? Select all that apply.',
      choices: [
        '`open alice`',
        '`deposit alice 0.50`',
        '`withdraw alice 20`',
        '`transfer alice alice 5`',
        '`deposit alice 5.001`',
      ],
      answerKey: { correct: [0, 2, 3, 4] },
      hints: ['Four different error types can come out of the three layers; try each line against the code that handles it.'],
      difficulty: 3,
      verify: {
        checks: [
          script('open alice', 'line 3: error: account alice is already open'),
          script('deposit alice 0.50', '+ deposited 0.50 to alice'),
          script('withdraw alice 20', 'line 3: error: insufficient funds in alice: has 10.00, needs 20.00'),
          script('transfer alice alice 5', 'line 3: error: cannot transfer to the same account'),
          script('deposit alice 5.001', 'line 3: error: bad amount: at most two decimals'),
        ],
      },
    },
    {
      key: 'q5',
      type: 'short_answer',
      concepts: ['rust-enums-match', 'rust-collections'],
      file: 'src/event.rs',
      prompt: 'A script opens alice, opens bob, deposits 100 into alice, deposits 100 into bob, and transfers 30 from alice to bob. How many events are in the ledger log afterwards?',
      answerKey: { accept: ['6'], match: 'number' },
      hints: ['Count the events each command records; one of the commands records more than one.'],
      difficulty: 2,
      verify: {
        checks: [
          probeBin('use ledger::commands::parse_command;\nuse ledger::Ledger;', 'let mut ledger = Ledger::new();\nfor line in ["open alice", "open bob", "deposit alice 100", "deposit bob 100", "transfer alice bob 30"] {\n    ledger.execute(parse_command(line).unwrap().as_ref()).unwrap();\n}\nprintln!("{}", ledger.events().len());', '6'),
        ],
      },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['rust-trait-objects', 'rust-error-design', 'rust-enums-match', 'rust-result'],
      file: 'src/ledger.rs',
      task: 'data-flow',
      prompt: 'Follow one script line from its text to the printed report: how it becomes a command, who decides what it records, where state changes, and how a failure reaches the output. Then say where the recorded run on sample.txt shows the code breaking the rules of the README.',
      graderContext: [
        { file: 'src/commands/mod.rs', name: 'parse_command' },
        { file: 'src/report.rs', name: 'step' },
        { file: 'src/ledger.rs', name: 'execute' },
        { file: 'src/ledger.rs', name: 'apply' },
        { file: 'src/commands/transfer.rs', name: 'decide' },
      ],
      rubric: [
        { id: 'parse', point: 'Says parse_command splits the line into words, matches the shape and builds the command struct as a Box<dyn Command>, and that the amount is parsed with ? so a ParseMoneyError becomes ParseError::BadAmount through From, and step turns ParseError and LedgerError into ScriptError the same way so run can print "line N: error: ...".', weight: 2 },
        { id: 'decide', point: 'Says Ledger::execute calls command.decide(&self) on the trait object, which only reads the ledger and returns the events to record (one for most commands, two for a transfer) or an error, so a refused command changes nothing.', weight: 2 },
        { id: 'apply', point: 'Says the events are applied one by one by the private apply, the only place balances change, then appended to the log, and that replay builds the same state from the log alone.', weight: 1 },
        { id: 'transfer', point: 'Says the transfer check reads the balance of the receiving account (self.to) instead of the sender, so an underfunded sender is approved when the receiver is rich, as in the recorded run where bob ends at -37.95.', weight: 2 },
        { id: 'frac', point: 'Says Money parsing turns the decimals text "5" into 5 cents without padding to two digits, so 12.5 becomes 12.05 instead of 12.50.', weight: 2 },
        { id: 'withdraw', point: 'Says withdraw refuses when balance <= amount, so taking the exact balance is refused ("has 60.00, needs 60.00") although the README says a withdrawal may take the whole balance.', weight: 1 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          parse: `src/commands/mod.rs:${pcA}-${pcB} (parse_command, amount.parse()?), src/error.rs (From impls), src/report.rs step and the error line in run`,
          decide: `src/ledger.rs:${exA}-${exB} (execute) and the Command trait in src/commands/mod.rs; src/commands/transfer.rs returns two events`,
          apply: `src/ledger.rs:${apA}-${apB} (apply, private) and replay`,
          transfer: `src/commands/transfer.rs:${bal} (ledger.balance(&self.to)); the recorded run ends with "bob -37.95"`,
          frac: `src/money.rs:${frac} (frac.parse()); the recorded run shows "deposited 12.05 to bob"`,
          withdraw: `src/commands/withdraw.rs:${wd} (<=); the recorded run shows "line 7: error: insufficient funds in alice: has 60.00, needs 60.00"`,
        },
      },
    },
  ],
};
