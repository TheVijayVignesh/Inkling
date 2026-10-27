import { drv, probe } from '../stagelib.mjs';

const IMP = 'from slug.text import camel_case, plural_phrase, slugify, snake_case';
const RULES = 'from slug.rules import pluralise_word';
const SNAKE = 'get_http_response_code';

export default {
  id: 'py-s2-slug',
  stage: 2,
  sizeTier: 'small',
  run: { entry: 'main.py' },
  briefing: {
    about:
      'A small text toolkit in one package. `slugify` turns a title into a URL-safe slug, `snake_case` and `camel_case` convert identifiers, and `plural_phrase` writes "3 boxes" using a table of irregular nouns and word endings. `main.py` runs each helper on a few inputs and prints the results.',
    files: [
      { path: 'main.py', role: 'Calls every helper on sample inputs and prints what comes back.' },
      { path: 'slug/__init__.py', role: 'Empty file that makes `slug` a package.' },
      { path: 'slug/text.py', role: 'Slugs and identifier conversion, built on four compiled regular expressions.' },
      { path: 'slug/rules.py', role: 'Word tables and the rule that makes one noun plural.' },
    ],
    lessons: ['py-regex', 'py-strings', 'py-dict-set', 'py-formatting', 'py-functions'],
    lookFor: [
      'For each compiled pattern in `text.py`, write what it matches (a run of characters, or only a position) and which function applies it.',
      'In `rules.py`, list the order in which a noun is tested, and which test would decide for a noun that fits two of them.',
      'Notice which values are sets, which are a dict and which are a tuple, and how each is used in a test.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'short_answer',
      concepts: ['py-regex', 'py-strings'],
      file: 'slug/text.py',
      prompt: 'Follow the two substitutions of `snake_case`. Type the string that `snake_case("getHTTPResponseCode")` returns.',
      answerKey: { accept: [SNAKE], match: 'exact' },
      hints: ['One pattern matches the position before the last capital of a capital run; the other matches a lower-case letter or digit followed by a capital.'],
      difficulty: 3,
      verify: { checks: [drv(IMP, 'print(snake_case("getHTTPResponseCode"))', SNAKE)] },
    },
    {
      key: 'q2',
      type: 'mcq',
      concepts: ['py-regex', 'py-strings'],
      file: 'slug/text.py',
      prompt: 'In `slugify`, a title like `Rock & Roll -- 2024` ends up with one `-` for each run of punctuation and spaces. Which part of the code is responsible?',
      choices: [
        'The `.strip(sep)` call, which removes repeated separators from the middle of the string.',
        'The `+` in the pattern: one match covers a whole run of characters that are not letters or digits.',
        'The `.lower()` call, which makes neighbouring punctuation collapse into one character.',
        'The `encode("ascii", "ignore")` call, which deletes punctuation before the pattern runs.',
      ],
      answerKey: { correct: 1 },
      hints: ['Compare what the same substitution gives for a pattern with and without the `+`.'],
      difficulty: 2,
      verify: {
        checks: [
          drv(IMP, 'print(slugify("Rock & Roll -- 2024"))', 'rock-roll-2024'),
          drv('import re', 'print(re.sub(r"[^a-z0-9]", "-", "rock & roll"))', 'rock---roll'),
          drv('', 'print("-a--b-".strip("-"))', 'a--b'),
        ],
      },
    },
    {
      key: 'q3',
      type: 'multi_select',
      concepts: ['py-dict-set', 'py-strings'],
      file: 'slug/rules.py',
      prompt: 'Which statements about the noun tables and the plural rule are true? Select all that apply.',
      choices: [
        'A noun in `UNCOUNTABLE` is returned before the endings are looked at, so "sheep" stays "sheep".',
        '`word.endswith(SIBILANTS)` accepts a tuple, so "box" is matched by the "x" entry and becomes "boxes".',
        'The irregular lookup also works for "Child", because the dict ignores letter case.',
        'Supporting one more irregular noun only needs another entry in `IRREGULAR`; the function stays as it is.',
        'Every word ending in "s" gets "es", so "series" becomes "serieses".',
      ],
      answerKey: { correct: [0, 1, 3] },
      hints: ['Dict keys are compared exactly; `endswith` takes a string or a tuple of strings.'],
      difficulty: 3,
      verify: {
        checks: [
          drv(RULES, 'print(pluralise_word("sheep"), pluralise_word("box"), pluralise_word("Child"), pluralise_word("series"))', 'sheep boxes Childs series'),
          drv('from slug import rules', 'rules.IRREGULAR["tooth"] = "teeth"\nprint(rules.pluralise_word("tooth"))', 'teeth'),
        ],
      },
    },
    {
      key: 'q4',
      type: 'click_line',
      concepts: ['py-strings', 'py-formatting'],
      file: 'main.py',
      prompt: 'The last line printed by `main.py` is `4 daies`. Click the line in the package that decides the ending for a noun like that.',
      answerKey: { file: 'slug/rules.py', range: [26, 27] },
      hints: ['Look at what letter comes before the final one in "day" and in "city".'],
      difficulty: 3,
      verify: {
        fix: { file: 'slug/rules.py', line: 26, text: '    if word.endswith("y") and word[-2] not in VOWELS:' },
        check: drv(IMP, 'print(plural_phrase(4, "day"), plural_phrase(3, "city"), plural_phrase(2, "toy"))', '4 days 3 cities 2 toys'),
      },
    },
    {
      key: 'q5',
      type: 'ordered_trace',
      concepts: ['py-regex', 'py-strings'],
      file: 'main.py',
      prompt: 'Start at `main.py` and list every function of the package that runs, once each, in the order each first starts running.',
      answerKey: {
        steps: [
          { file: 'slug/text.py', name: 'slugify' },
          { file: 'slug/text.py', name: 'snake_case' },
          { file: 'slug/text.py', name: 'camel_case' },
          { file: 'slug/text.py', name: 'plural_phrase' },
          { file: 'slug/rules.py', name: 'pluralise_word' },
        ],
      },
      hints: [],
      difficulty: 2,
      verify: {
        trace: {
          probes: [
            probe('slug/text.py', 'def slugify(text, sep="-", max_length=None):', 'slugify'),
            probe('slug/text.py', 'def snake_case(name):', 'snake_case'),
            probe('slug/text.py', 'def camel_case(name, upper_first=False):', 'camel_case'),
            probe('slug/text.py', 'def plural_phrase(count, noun):', 'plural_phrase'),
            probe('slug/rules.py', 'def pluralise_word(word):', 'pluralise_word'),
          ],
        },
      },
    },
  ],
};
