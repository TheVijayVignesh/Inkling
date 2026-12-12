import { lineOf, probe, probeTest, repoFile, spanOf, textOfLine } from '../stagelib.mjs';

const ID = 'rust-s2-wordfreq';
const MAIN = repoFile(ID, 'src/main.rs');
const SAMPLE = repoFile(ID, 'sample.txt');
const sig = (s) => lineOf(MAIN, s) && MAIN.split('\n')[lineOf(MAIN, s) - 1];

const lower = lineOf(MAIN, '.to_ascii_lowercase()');
const filter = lineOf(MAIN, '.filter(|&(_, n)| n > opts.min)');
const [selA, selB] = spanOf(MAIN, 'fn select<');
const [cwA, cwB] = spanOf(MAIN, 'fn count_words');
const [nmA, nmB] = spanOf(MAIN, 'fn normalize');

const cli = (stdin, output) => ({ stdin, output });

export default {
  id: ID,
  stage: 2,
  sizeTier: 'small',
  runs: [
    { mode: 'run', args: ['--top', '8'], stdin: SAMPLE, output: '10  the\n 4  baker\n 4  said\n 3  stale\n 3  Éclair\n 3  éclair\n 2  is\n 2  shop\n55 words, 32 distinct' },
    { mode: 'run', args: ['--top', '6', '--min', '3'], stdin: SAMPLE, output: '10  the\n 4  baker\n 4  said\n55 words, 32 distinct' },
    { mode: 'test' },
  ],
  briefing: {
    about:
      'A command-line word counter. It reads text from standard input, splits it into words, counts how often each one occurs and prints the most frequent ones, one row per word, followed by a line with the totals. `--top N` limits the rows and `--min N` hides rare words. The Study console shows two recorded runs on `sample.txt`, a few lines about a baker.',
    files: [
      { path: 'src/main.rs', role: 'The whole program: argument parsing, word normalising and counting, row selection, rendering and unit tests.' },
    ],
    lessons: ['rust-strings', 'rust-collections', 'rust-iterators', 'rust-closures', 'rust-result', 'rust-testing'],
    lookFor: [
      'Follow one token of the input, such as `"Don\'t,"`, through every function it passes and write the key it is counted under.',
      'Compare each recorded run with what the README promises for that flag, row by row.',
      'For each standard-library method that is applied to the input text, read what its documentation promises and think of an input the unit tests never use.',
      'Check every boundary in the program (a count, a limit, a threshold) against the sentence in the README that states it.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'click_line',
      concepts: ['rust-strings', 'rust-iterators'],
      file: 'src/main.rs',
      prompt: 'In main.rs, the recorded run lists `Éclair` and `éclair` as two separate rows with 3 occurrences each, although they are the same word. Click the line that leaves the two spellings different.',
      answerKey: { file: 'src/main.rs', range: [lower, lower] },
      hints: ['The two words differ only in their first letter, which is not in A to Z.', 'For each method that changes letters, read in its documentation which letters it changes.'],
      difficulty: 2,
      verify: {
        fix: { line: lower, text: '        .to_lowercase()' },
        check: probeTest('println!("probe same={}", normalize("Éclair") == normalize("éclair"));', { contains: 'probe same=true' }),
      },
    },
    {
      key: 'q2',
      type: 'click_function',
      concepts: ['rust-closures', 'rust-iterators', 'rust-collections'],
      file: 'src/main.rs',
      prompt: 'The README says `--min N` hides words that occur fewer than N times. In the second recorded run of main.rs, `--min 3` also hides words that occur exactly 3 times. Click the function that decides which rows are shown.',
      answerKey: { file: 'src/main.rs', name: 'select' },
      hints: ['Compare the operator in the closure with the word "fewer".'],
      difficulty: 3,
      verify: {
        fix: { line: filter, text: '    ranked.into_iter().filter(|&(_, n)| n >= opts.min).take(opts.top).collect()' },
        check: probeTest('println!("probe {:?}", select(&count_words("a a a b b c"), &Options { top: 5, min: 2 }));', { contains: 'probe [("a", 3), ("b", 2)]' }),
      },
    },
    {
      key: 'q3',
      type: 'ordered_trace',
      concepts: ['rust-result', 'rust-strings', 'rust-iterators'],
      file: 'src/main.rs',
      prompt: 'Put these functions in the order in which each one first starts running when the program is run on the sample text.',
      answerKey: {
        steps: ['main', 'parse_args', 'count_words', 'normalize', 'select', 'render'].map((name) => ({ file: 'src/main.rs', name })),
      },
      hints: ['Only `main` is called by the runtime; every other function is called from a function that is already running.'],
      difficulty: 2,
      verify: {
        trace: {
          probes: [
            probe('src/main.rs', sig('fn main() -> ExitCode {'), 'main'),
            probe('src/main.rs', sig('fn parse_args('), 'parse_args'),
            probe('src/main.rs', sig('fn count_words('), 'count_words'),
            probe('src/main.rs', sig('fn normalize('), 'normalize'),
            probe('src/main.rs', sig('fn select<'), 'select'),
            probe('src/main.rs', sig('fn render('), 'render'),
          ],
        },
      },
    },
    {
      key: 'q4',
      type: 'short_answer',
      concepts: ['rust-strings', 'rust-collections'],
      file: 'src/main.rs',
      prompt: 'The input is the single line `"Don\'t," she said — don\'t!` (the dash is an em dash with spaces around it). How many distinct words does the last line of the report say?',
      answerKey: { accept: ['3'], match: 'number' },
      hints: ['Write the key each of the five pieces is counted under; one of them has no letters.'],
      difficulty: 3,
      verify: {
        checks: [
          cli('"Don\'t," she said — don\'t!\n', "2  don't\n1  said\n1  she\n4 words, 3 distinct"),
        ],
      },
    },
    {
      key: 'q5',
      type: 'free_text',
      concepts: ['rust-strings', 'rust-collections', 'rust-iterators'],
      file: 'src/main.rs',
      task: 'explain-function',
      prompt: 'Explain what `count_words` and the function it calls for every token do with a line of text: how the text is cut into words, what a word is counted under, what is skipped, what the map and the total hold at the end, and where two spellings that look like one word can still become different entries.',
      rubric: [
        { id: 'split', point: 'Says the text is cut at whitespace (split_whitespace) into tokens and each token is passed to normalize.', weight: 1 },
        { id: 'trim', point: 'Says normalize trims characters that are not letters or digits from both ends (so quotes, commas and "!" go) but keeps punctuation inside a word, such as the apostrophe of "don\'t" or the hyphen of "best-before".', weight: 2 },
        { id: 'skip', point: 'Says a token that is empty after trimming (a lone dash or quote) is skipped and counted neither as a word nor in the total.', weight: 1 },
        { id: 'count', point: 'Says the BTreeMap counts per normalized word with entry(...).or_insert(0) += 1, keeps keys in sorted order, and total counts every counted word including repeats while counts.len() is the number of distinct words.', weight: 2 },
        { id: 'ascii', point: 'Says that to_ascii_lowercase only changes A to Z, so a capital letter outside ASCII such as É stays upper case and "Éclair" and "éclair" become two different keys (to_lowercase would fold both).', weight: 3 },
      ],
      hints: [],
      difficulty: 4,
      verify: {
        evidence: {
          split: `src/main.rs:${lineOf(MAIN, 'text.split_whitespace()')} (split_whitespace) then normalize(token)`,
          trim: `src/main.rs:${nmA}-${nmB} (trim_matches with !c.is_alphanumeric(); interior characters are untouched; the sample shows "don't" and "best-before" as rows)`,
          skip: `src/main.rs:${lineOf(MAIN, 'if word.is_empty()')}-${lineOf(MAIN, 'if word.is_empty()') + 2} (continue before the counters change)`,
          count: `src/main.rs:${cwA}-${cwB} (entry().or_insert(0), total += 1); the recorded run shows "55 words, 32 distinct"`,
          ascii: `src/main.rs:${lower} (to_ascii_lowercase) and the recorded run, which lists Éclair and éclair as separate rows`,
        },
      },
    },
  ],
};
