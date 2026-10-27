import { drv } from '../stagelib.mjs';

const IMP = 'from tinyini.reader import convert, loads';
const ERR = 'from tinyini.errors import DuplicateSection, IniError\nfrom tinyini.reader import loads';

export default {
  id: 'py-s2-tinyini',
  stage: 2,
  sizeTier: 'small',
  run: { entry: 'main.py' },
  briefing: {
    about:
      'A small reader for INI configuration text. `loads` walks the lines of a string, `parse_line` classifies each one as a section header, a key = value pair or something to skip, and `convert` turns a value into a bool, int, float or string. `main.py` reads `settings.ini` from disk, prints it, and feeds four broken documents to `loads` to show its errors.',
    files: [
      { path: 'main.py', role: 'Loads settings.ini, prints every section, and shows the errors raised for four broken documents.' },
      { path: 'settings.ini', role: 'The demo configuration file: two sections, comments, a float, a boolean and a URL.' },
      { path: 'tinyini/__init__.py', role: 'Empty file that makes `tinyini` a package.' },
      { path: 'tinyini/errors.py', role: 'IniError with a line number, and its subclass for repeated sections.' },
      { path: 'tinyini/reader.py', role: 'Line parsing, comment stripping, value conversion, and the functions that read text or a file.' },
    ],
    lessons: ['py-files-formats', 'py-strings', 'py-exception-design', 'py-dict-set', 'py-exceptions'],
    lookFor: [
      'Follow one line of `settings.ini` through every function that touches it and write the value it becomes.',
      'List each place an error is raised and which line number goes into it.',
      'Check what the text of a value looks like after each string method has run on it.',
      'Look at how the exception classes are related and which `except` clause could catch each of them.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'short_answer',
      concepts: ['py-variables', 'py-exceptions', 'py-files-formats'],
      file: 'tinyini/reader.py',
      prompt: 'Type exactly what Python prints for `convert("1e3")`.',
      answerKey: { accept: ['1000.0'], match: 'exact' },
      hints: ['The loop tries the converters in order and moves on when one fails.'],
      difficulty: 3,
      verify: { checks: [drv(IMP, 'print(convert("1e3"))', '1000.0'), drv(IMP, 'print(repr(convert("007")), repr(convert("Yes")), repr(convert("1.5.2")))', "7 True '1.5.2'")] },
    },
    {
      key: 'q2',
      type: 'mcq',
      concepts: ['py-exceptions', 'py-classes'],
      file: 'tinyini/errors.py',
      prompt: '`main.py` catches the duplicate-section problem with `except IniError`. Why does that work, and what does it give the program?',
      choices: [
        'The duplicate-section class derives from `IniError`, so one clause handles both, while a clause for the subclass would miss a plain `IniError`.',
        'Python matches an `except` clause by the message text, which both errors share.',
        'Every exception in a module is caught by the first `except` clause that names the module.',
        'The subclass copies the line number from the base class, and that is what the clause tests.',
      ],
      answerKey: { correct: 0 },
      hints: ['Raise each class inside a `try` and try each `except` clause against it.'],
      difficulty: 3,
      verify: {
        checks: [
          drv(ERR, 'try:\n    loads("[a]\\n[a]")\nexcept IniError as err:\n    print(type(err).__name__, isinstance(err, ValueError))', 'DuplicateSection True'),
          drv(ERR, 'try:\n    loads("x = 1")\nexcept DuplicateSection:\n    print("caught")', undefined, { error: { type: 'IniError', contains: 'outside any section' } }),
        ],
      },
    },
    {
      key: 'q3',
      type: 'multi_select',
      concepts: ['py-dict-set', 'py-strings', 'py-files-formats'],
      file: 'tinyini/reader.py',
      prompt: 'Which statements about the dict that `loads` returns are true? Select all that apply.',
      choices: [
        'When a key appears twice in one section, the later value replaces the earlier one.',
        'A value written as `x = 1` is stored as the string "1".',
        'A `;` inside a value with no space before it, as in `x = a;b`, stays in the value.',
        'The same key in two different sections gives two independent entries.',
        'All sections share one inner dict, so a key in one section is visible in the others.',
      ],
      answerKey: { correct: [0, 2, 3] },
      hints: ['Parse a short document in a driver and print the whole dict.'],
      difficulty: 3,
      verify: {
        checks: [
          drv('from tinyini.reader import loads', 'print(loads("[a]\\nx = 1\\nx = 2"))\nprint(loads("[a]\\nx = a;b"))\nprint(loads("[a]\\nx = 1\\n[b]\\nx = 2"))', "{'a': {'x': 2}}\n{'a': {'x': 'a;b'}}\n{'a': {'x': 1}, 'b': {'x': 2}}"),
        ],
      },
    },
    {
      key: 'q4',
      type: 'click_line',
      concepts: ['py-strings', 'py-files-formats'],
      file: 'main.py',
      prompt: 'In the output, the `url` of the first section stops after `?q`, losing everything from the second equals sign on. Click the line that cuts each pair into a name and a value.',
      answerKey: { file: 'tinyini/reader.py', range: [44, 44] },
      hints: ['What does a slice of a list keep when the text had more than two parts?'],
      difficulty: 3,
      verify: {
        fix: { file: 'tinyini/reader.py', line: 44, text: '    key, _, value = text.partition("=")' },
        check: drv(IMP, 'print(loads("[a]\\nu = x?q=1&r=2")["a"]["u"])', 'x?q=1&r=2'),
      },
    },
    {
      key: 'q5',
      type: 'free_text',
      concepts: ['py-files-formats', 'py-strings', 'py-exceptions'],
      file: 'tinyini/reader.py',
      task: 'explain-file',
      prompt: 'Explain how `reader.py` turns INI text into a dict: what each helper does with one line, how a value gets its type, where errors are raised and what they tell the caller, and where a value can come out wrong.',
      rubric: [
        { id: 'loop', point: 'Explains loads walks the text with splitlines and enumerate starting at 1, sends each line to parse_line, skips None results, and builds a dict of sections that is filled by header and pair items.', weight: 2 },
        { id: 'classify', point: 'Explains parse_line returns None for blank and comment lines, a section item for a bracketed header, and a pair item with the stripped key and a value that has its inline comment removed.', weight: 2 },
        { id: 'convert', point: 'Explains convert checks the yes/no words first, then tries int and float in order, catching ValueError to move on, and falls back to the original string.', weight: 2 },
        { id: 'errors', point: 'Explains errors are IniError instances carrying the line number (key outside a section, missing equals sign, unclosed header) and a repeated section raises its subclass DuplicateSection.', weight: 1 },
        { id: 'split', point: 'Explains the pair is split with split("=")[:2], which silently drops everything after the second equals sign, so a value that contains = (a URL query) is cut short.', weight: 3 },
      ],
      hints: [],
      difficulty: 4,
      verify: {
        evidence: {
          loop: 'tinyini/reader.py:48-66 (enumerate(..., start=1), parse_line, continue on None)',
          classify: 'tinyini/reader.py:33-45 and 24-30 (strip_inline_comment)',
          convert: 'tinyini/reader.py:9-21',
          errors: 'tinyini/reader.py:40, 43, 59, 62 and tinyini/errors.py',
          split: 'tinyini/reader.py:44 and the url line of main.py output (https://example.org/search?q)',
        },
      },
    },
  ],
};
