import { drv, probe } from '../stagelib.mjs';

const NUM = 'from humanize.number import intcomma, naturalsize, ordinal';
const DUR = 'from humanize.duration import clock, naturaltime, precisedelta';

export default {
  id: 'py-s2-humanize',
  stage: 2,
  sizeTier: 'small',
  run: { entry: 'main.py' },
  briefing: {
    about:
      'A package that writes numbers and times for people. `number.py` turns byte counts into "1.5 KiB", adds thousands separators and builds ordinals such as "23rd". `duration.py` splits seconds into units with `divmod`, formats a clock and describes a past or future `datetime` relative to a given "now". `main.py` prints a table of each.',
    files: [
      { path: 'main.py', role: 'Prints sizes, ordinals, relative times and durations for fixed inputs.' },
      { path: 'humanize/__init__.py', role: 'Empty file that makes `humanize` a package.' },
      { path: 'humanize/number.py', role: 'Byte sizes, thousands separators and ordinal suffixes.' },
      { path: 'humanize/duration.py', role: 'Duration splitting, a clock string and relative time from two datetimes.' },
    ],
    lessons: ['py-variables', 'py-formatting', 'py-datetime', 'py-arguments', 'py-conditionals'],
    lookFor: [
      'Follow `divmod` through the unit table with one number of seconds and write the pair it returns at each step.',
      'List every format specification inside an f-string and say what each one controls.',
      'Find the arguments that have defaults and the one that must be passed by name, and check how `main.py` passes them.',
      'Compare each printed line with what a person would write, and note where they differ.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'short_answer',
      concepts: ['py-variables', 'py-formatting'],
      file: 'humanize/number.py',
      prompt: 'Type exactly what `naturalsize(1_048_575)` returns, one byte short of a mebibyte.',
      answerKey: { accept: ['1024.0 KiB'], match: 'exact' },
      hints: ['Divide once by 1024, then look at what the format specification does with the result.'],
      difficulty: 4,
      verify: { checks: [drv(NUM, 'print(naturalsize(1_048_575))', '1024.0 KiB')] },
    },
    {
      key: 'q2',
      type: 'mcq',
      concepts: ['py-variables', 'py-datetime'],
      file: 'humanize/duration.py',
      prompt: '`precisedelta(3725)` prints `1 hour, 2 minutes`, not `1 hour, 125 minutes`. What makes the minutes come out as 2?',
      choices: [
        'The unit table is sorted from small to large, so minutes are taken before hours.',
        '`divmod` returns the whole count and the remainder, and the loop carries the remainder into the next smaller unit.',
        '`int(seconds)` rounds the number down to the nearest multiple of 60.',
        'The `parts` argument limits every unit to two digits.',
      ],
      answerKey: { correct: 1 },
      hints: ['Write the pair `divmod(3725, 3600)` returns, then use its second item for the next unit.'],
      difficulty: 2,
      verify: {
        checks: [
          drv(DUR, 'print(divmod(3725, 3600), divmod(125, 60))', '(1, 125) (2, 5)'),
          drv(DUR, 'print(precisedelta(3725), "|", precisedelta(3725, parts=3))', '1 hour, 2 minutes | 1 hour, 2 minutes, 5 seconds'),
        ],
      },
    },
    {
      key: 'q3',
      type: 'multi_select',
      concepts: ['py-datetime', 'py-arguments'],
      file: 'humanize/duration.py',
      prompt: 'Which statements about the duration functions are true? Select all that apply.',
      choices: [
        '`precisedelta(3725, parts=1)` returns "1 hour".',
        'Subtracting two datetimes gives a `timedelta`, and its `total_seconds()` method gives the length as a float.',
        'When `then` is later than `now`, `naturaltime` describes it with "in".',
        'The unit table has a month entry, so 40 days print as "1 month, 10 days".',
        '`parts` can only be given by keyword, so `precisedelta(3725, 1)` is an error.',
      ],
      answerKey: { correct: [0, 1, 2] },
      hints: ['Call the functions with the arguments in each statement.'],
      difficulty: 3,
      verify: {
        checks: [
          drv(`${DUR}\nfrom datetime import datetime`, 'now = datetime(2026, 10, 27, 12, 0)\nprint(precisedelta(3725, parts=1))\nprint((now - datetime(2026, 10, 27, 11, 0)).total_seconds())\nprint(naturaltime(datetime(2026, 10, 27, 15, 0), now))', '1 hour\n3600.0\nin 3 hours'),
          drv(DUR, 'print(precisedelta(40 * 86400, parts=3))\nprint(precisedelta(3725, 1))', '40 days\n1 hour'),
        ],
      },
    },
    {
      key: 'q4',
      type: 'click_line',
      concepts: ['py-formatting', 'py-dict-set'],
      file: 'main.py',
      prompt: 'The second line of output ends `11st 12nd 13rd` where `11th 12th 13th` is expected. Click the line that makes the exception for the teens.',
      answerKey: { file: 'humanize/number.py', range: [26, 26] },
      hints: ['Which remainder can never be 11, 12 or 13?'],
      difficulty: 3,
      verify: {
        fix: { file: 'humanize/number.py', line: 26, text: '    if number % 100 in (11, 12, 13):' },
        check: drv(NUM, 'print(" ".join(ordinal(n) for n in (1, 11, 12, 13, 21, 101, 111)))', '1st 11th 12th 13th 21st 101st 111th'),
      },
    },
    {
      key: 'q5',
      type: 'ordered_trace',
      concepts: ['py-arguments', 'py-datetime'],
      file: 'main.py',
      prompt: 'Start at `main.py` and list every function of the package that runs, once each, in the order each first starts running.',
      answerKey: {
        steps: [
          { file: 'humanize/number.py', name: 'intcomma' },
          { file: 'humanize/number.py', name: 'naturalsize' },
          { file: 'humanize/number.py', name: 'ordinal' },
          { file: 'humanize/duration.py', name: 'naturaltime' },
          { file: 'humanize/duration.py', name: 'precisedelta' },
          { file: 'humanize/duration.py', name: 'clock' },
        ],
      },
      hints: ['An f-string evaluates its expressions from left to right.'],
      difficulty: 3,
      verify: {
        trace: {
          probes: [
            probe('humanize/number.py', 'def naturalsize(num_bytes, decimals=1):', 'naturalsize'),
            probe('humanize/number.py', 'def intcomma(number):', 'intcomma'),
            probe('humanize/number.py', 'def ordinal(number):', 'ordinal'),
            probe('humanize/duration.py', 'def precisedelta(seconds, parts=2):', 'precisedelta'),
            probe('humanize/duration.py', 'def clock(seconds):', 'clock'),
            probe('humanize/duration.py', 'def naturaltime(then, now, *, parts=1):', 'naturaltime'),
          ],
        },
      },
    },
  ],
};
