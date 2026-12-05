import { lineOf, probe, probeTest, repoFile, spanOf } from '../stagelib.mjs';

const ID = 'rust-s2-kvconfig';
const MAIN = repoFile(ID, 'src/main.rs');
const SAMPLE = repoFile(ID, 'sample.conf');
const sig = (s) => MAIN.split('\n')[lineOf(MAIN, s) - 1];

const hash = lineOf(MAIN, "match raw.split_once('#')");
const dup = lineOf(MAIN, 'if self.sections.values().any(');
const [insA, insB] = spanOf(MAIN, 'fn insert(');
const [clA, clB] = spanOf(MAIN, 'fn classify(');
const [parA, parB] = spanOf(MAIN, 'fn parse(');
const [runA, runB] = spanOf(MAIN, 'fn run(');
const aboveLogging = lineOf(SAMPLE, '[logging]');

export default {
  id: ID,
  stage: 2,
  sizeTier: 'small',
  runs: [
    { mode: 'run', args: ['sample.conf'], output: '[global]\nname = demo\n\n[logging]\nfile = \nlevel = info\n\n[server]\ncolor = \nhost = 127.0.0.1\nmotd = Hello = World\nport = 8080' },
    { mode: 'run', args: ['shared.conf'], exit: 1, stderr: "kvconfig: line 7: duplicate key 'host' in [admin]" },
    { mode: 'test' },
  ],
  briefing: {
    about:
      'A reader for configuration files made of `key = value` lines grouped under `[section]` headers, with `#` comments. It parses the whole file or stops at the first broken line with an error that names the line number. With no flags it prints the file back in sorted form; `--get section.key` prints one value. The Study console shows the run on `sample.conf`, the run on `shared.conf`, which ends with an error, and the unit tests.',
    files: [
      { path: 'src/main.rs', role: 'The whole program: the error enum, line classifying, parsing into sections, rendering, the command line and unit tests.' },
    ],
    lessons: ['rust-result', 'rust-error-design', 'rust-enums-match', 'rust-option', 'rust-strings', 'rust-lifetimes'],
    lookFor: [
      'Read each recorded run next to the format rules in the README and check every value and every message against them.',
      'Follow one line of the file through the functions that cut it up, and write what each function hands to the next.',
      'Find every place a `?` can return early, and name the error type that comes out of it.',
      'For every check that rejects something, write down the exact condition and the set of inputs it applies to, and compare it with the README.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'click_line',
      concepts: ['rust-strings', 'rust-option'],
      file: 'sample.conf',
      prompt: 'In the recorded run on sample.conf, the key `color` prints with an empty value, but the file gives it `#ff8800`. Click the line in the program that cuts the value off.',
      answerKey: { file: 'src/main.rs', range: [hash, hash] },
      hints: ['The README says what starts an inline comment. Compare it with the text the code searches for.'],
      difficulty: 2,
      verify: {
        fix: { file: 'src/main.rs', line: hash, text: '    match raw.split_once(" # ") {' },
        check: probeTest('println!("probe {:?}", parse("color = #ff8800\\n").unwrap().get(GLOBAL, "color"));', { contains: 'probe Some("#ff8800")' }),
      },
    },
    {
      key: 'q2',
      type: 'click_function',
      concepts: ['rust-collections', 'rust-result'],
      file: 'shared.conf',
      prompt: 'The README says the same key may appear in different sections, yet running the program on shared.conf ends with a duplicate-key error. Click the function whose check rejects the second `host`.',
      answerKey: { file: 'src/main.rs', name: 'insert' },
      hints: ['Which collection does the check search: the current section or all of them?'],
      difficulty: 3,
      verify: {
        fix: { file: 'src/main.rs', line: dup, text: '        if self.sections.get(section).is_some_and(|entries| entries.contains_key(key)) {' },
        check: probeTest('println!("probe {:?}", parse("[a]\\nx = 1\\n[b]\\nx = 2\\n").map(|c| c.get("b", "x").map(str::to_string)));', { contains: 'probe Ok(Some("2"))' }),
      },
    },
    {
      key: 'q3',
      type: 'ordered_trace',
      concepts: ['rust-result', 'rust-strings', 'rust-option'],
      file: 'src/main.rs',
      prompt: 'The program is asked for the single value `server.port` of sample.conf. Put the functions that are called into the order in which each one is first entered.',
      answerKey: { steps: ['main', 'run', 'parse', 'classify', 'strip_comment', 'insert', 'get'].map((name) => ({ file: 'src/main.rs', name })) },
      hints: ['Parsing finishes before the lookup starts, and the whole file is not printed when a single value is asked for.'],
      difficulty: 3,
      verify: {
        trace: {
          args: ['--get', 'server.port', 'sample.conf'],
          probes: [
            probe('src/main.rs', sig('fn main() -> ExitCode {'), 'main'),
            probe('src/main.rs', sig('fn run('), 'run'),
            probe('src/main.rs', sig('fn parse('), 'parse'),
            probe('src/main.rs', sig('fn classify('), 'classify'),
            probe('src/main.rs', sig('fn strip_comment('), 'strip_comment'),
            probe('src/main.rs', sig('    fn insert('), 'insert'),
            probe('src/main.rs', sig('    fn get('), 'get'),
          ],
        },
      },
    },
    {
      key: 'q4',
      type: 'short_answer',
      concepts: ['rust-error-design', 'rust-strings'],
      file: 'sample.conf',
      prompt: 'The line `retries 3` (no equals sign) is added directly above the `[logging]` header of sample.conf. Which line number does the error message of the program give?',
      answerKey: { accept: [String(aboveLogging)], match: 'number' },
      hints: ['Count the blank line in front of the header too.'],
      difficulty: 3,
      verify: {
        checks: [
          { args: ['sample.conf'], files: { 'sample.conf': SAMPLE.replace('[logging]', 'retries 3\n[logging]') }, exit: 1, stderr: `kvconfig: line ${aboveLogging}: expected 'key = value', found 'retries 3'` },
        ],
      },
    },
    {
      key: 'q5',
      type: 'free_text',
      concepts: ['rust-result', 'rust-error-design', 'rust-strings', 'rust-collections'],
      file: 'src/main.rs',
      task: 'explain-file',
      prompt: 'Explain how main.rs turns the text of a configuration file into sections and keys, how an error travels from the line that causes it to the message the user sees, and where a correct file can still be read wrongly or rejected wrongly.',
      rubric: [
        { id: 'lines', point: 'Says parse walks the text line by line with enumerate, numbers lines from 1 (index + 1), keeps the current section (starting as "global") and hands each line to classify.', weight: 1 },
        { id: 'classify', point: 'Says classify removes comments and surrounding whitespace, treats an empty result as blank, a [name] as a section header, and anything else as key = value split at the first equals sign (so the value may contain more equals signs), and returns an error value naming the line when a header is unclosed, a name is empty or there is no equals sign.', weight: 2 },
        { id: 'errors', point: 'Says errors are ConfigError values with a Display message, that ? returns them early from parse and run, that run returns Box<dyn Error> so io errors, config errors and plain strings all convert, and that main prints the message to stderr and exits with failure.', weight: 2 },
        { id: 'hash', point: 'Says strip_comment cuts the line at the first "#" anywhere (not only at " # " as the README says), so a value such as #ff8800 is lost and the key gets an empty value instead of an error.', weight: 3 },
        { id: 'dup', point: 'Says insert detects duplicates by searching every section for the key, so the same key in two different sections is rejected although the README allows it; the check should look only at the current section.', weight: 2 },
      ],
      hints: [],
      difficulty: 4,
      verify: {
        evidence: {
          lines: `src/main.rs:${parA}-${parB} (enumerate, index + 1, section starts as GLOBAL, classify per line)`,
          classify: `src/main.rs:${clA}-${clB} (strip_comment, Blank, strip_prefix('['), split_once('='), the three error values)`,
          errors: `src/main.rs:${runA}-${runB} (Box<dyn Error>, ? on io, ConfigError and ok_or(&str)) and main's Err arm printing "kvconfig: {err}" and returning ExitCode::FAILURE`,
          hash: `src/main.rs:${hash} (split_once('#')); the recorded run on sample.conf prints "color = " with nothing after it`,
          dup: `src/main.rs:${dup} (sections.values().any(...)) inside insert ${insA}-${insB}; the recorded run on shared.conf ends in a duplicate-key error for the second host`,
        },
      },
    },
  ],
};
