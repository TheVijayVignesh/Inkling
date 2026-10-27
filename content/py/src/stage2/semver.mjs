import { drv, probe, repoFile } from '../stagelib.mjs';

const IMP = 'from semver.version import Version';
const version = repoFile('py-s2-semver', 'semver/version.py');
const NO_TOTAL = version.replace('@total_ordering\n', '');

export default {
  id: 'py-s2-semver',
  stage: 2,
  sizeTier: 'small',
  run: { entry: 'main.py' },
  briefing: {
    about:
      'A package for semantic versions such as `1.2.0-rc.2`. `Version.parse` reads the text with a regular expression, the class compares, hashes and bumps versions, and `InvalidVersion` reports bad text. `main.py` sorts a list that has duplicates and release candidates, counts the distinct ones, and bumps a version.',
    files: [
      { path: 'main.py', role: 'Sorts, deduplicates and bumps a list of versions and shows three rejected strings.' },
      { path: 'semver/__init__.py', role: 'Empty file that makes `semver` a package.' },
      { path: 'semver/errors.py', role: 'The exception raised for text that is not a version.' },
      { path: 'semver/version.py', role: 'The Version class: parsing, equality, ordering, hashing, bump and printing.' },
    ],
    lessons: ['py-classes', 'py-dunder', 'py-itertools-functools', 'py-regex', 'py-exceptions'],
    lookFor: [
      'Write down which fields `__eq__` and `__hash__` use, and check that two equal versions always give the same hash.',
      'Take two versions with the same three core numbers and write down which helper supplies the key that decides their order.',
      'Find every method that returns `NotImplemented`, and what Python does next with that value.',
      'Read `_pre_key` and work out how `rc.2` and `rc.10` are ordered.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'short_answer',
      concepts: ['py-exceptions', 'py-regex'],
      file: 'semver/errors.py',
      prompt: 'Which exception class does `Version.parse("1.2")` raise? Type its name exactly.',
      answerKey: { accept: ['InvalidVersion'], match: 'exact' },
      hints: ['The pattern needs three numbers; see what `fullmatch` returns when it fails.'],
      difficulty: 2,
      verify: { checks: [drv(IMP, 'try:\n    Version.parse("1.2")\nexcept ValueError as err:\n    print(type(err).__name__)', 'InvalidVersion')] },
    },
    {
      key: 'q2',
      type: 'mcq',
      concepts: ['py-itertools-functools', 'py-dunder'],
      file: 'semver/version.py',
      prompt: 'The class defines `__eq__` and `__lt__` only, yet `Version.parse("1.0.0") >= Version.parse("0.9.0")` works. What makes that possible?',
      choices: [
        'Python rewrites `a >= b` as `not a < b` for every class without asking.',
        'The `_core` helper returns a tuple, and tuples already know every comparison.',
        'The class decorator derives `<=`, `>` and `>=` from `__eq__` and `__lt__`.',
        'Defining `__hash__` adds the missing comparison methods.',
      ],
      answerKey: { correct: 2 },
      hints: ['Remove the decorator line in a copy and try the comparison again.'],
      difficulty: 3,
      verify: {
        checks: [
          drv(IMP, 'print(Version.parse("1.0.0") >= Version.parse("0.9.0"))', 'True'),
          drv(IMP, 'Version.parse("1.0.0") >= Version.parse("0.9.0")', undefined, { files: { 'semver/version.py': NO_TOTAL }, error: 'TypeError' }),
        ],
      },
    },
    {
      key: 'q3',
      type: 'multi_select',
      concepts: ['py-dunder', 'py-dict-set', 'py-classes'],
      file: 'semver/version.py',
      prompt: 'Which statements about equality and hashing of versions are true? Select all that apply.',
      choices: [
        'Two separately parsed `1.2.0` objects are equal, because `__eq__` compares fields and not identity.',
        'The set in `main.py` keeps one `1.2.0` because equal objects also give equal hashes.',
        'A class that defines `__eq__` and no `__hash__` can still be put in a set.',
        '`Version.parse("1.2.0") == "1.2.0"` raises a `TypeError`.',
        '`Version(1, 2) == Version(1, 2, 0)` is true, because the defaults fill the missing numbers.',
      ],
      answerKey: { correct: [0, 1, 4] },
      hints: ['When `__eq__` returns `NotImplemented` on both sides, Python falls back to identity.'],
      difficulty: 4,
      verify: {
        checks: [
          drv(IMP, 'a = Version.parse("1.2.0")\nb = Version.parse("1.2.0")\nprint(a == b, a is b, len({a, b}), Version(1, 2) == Version(1, 2, 0))', 'True False 1 True'),
          drv('', 'class P:\n    def __eq__(self, other):\n        return True\n\n\n{P()}', undefined, { error: 'TypeError' }),
          drv(IMP, 'print(Version.parse("1.2.0") == "1.2.0")', 'False'),
        ],
      },
    },
    {
      key: 'q4',
      type: 'click_line',
      concepts: ['py-itertools-functools', 'py-dunder'],
      file: 'main.py',
      prompt: 'The first line printed by the program puts `1.2.0` before `1.2.0-alpha`, but a final release must sort after its pre-releases. Click the line that orders two entries which share the three core numbers.',
      answerKey: { file: 'semver/version.py', range: [47, 47] },
      hints: ['Compare how `()` and `("alpha",)` order as tuples.'],
      difficulty: 4,
      verify: {
        fix: { file: 'semver/version.py', line: 47, text: '        return (not self.pre, self._pre_key()) < (not other.pre, other._pre_key())' },
        check: drv(IMP, 'texts = ["1.2.0", "1.2.0-alpha", "1.2.0-rc.10", "1.2.0-rc.2"]\nprint(*[str(v) for v in sorted(map(Version.parse, texts))])', '1.2.0-alpha 1.2.0-rc.2 1.2.0-rc.10 1.2.0'),
      },
    },
    {
      key: 'q5',
      type: 'ordered_trace',
      concepts: ['py-classes', 'py-dunder'],
      file: 'main.py',
      prompt: 'Start at `main.py` and list the functions defined in `semver/version.py` that run, once each, in the order each first starts running.',
      answerKey: {
        steps: [
          { file: 'semver/version.py', name: 'parse' },
          { file: 'semver/version.py', name: '__init__' },
          { file: 'semver/version.py', name: '__lt__' },
          { file: 'semver/version.py', name: '_core' },
          { file: 'semver/version.py', name: '_pre_key' },
          { file: 'semver/version.py', name: '__str__' },
          { file: 'semver/version.py', name: '__hash__' },
          { file: 'semver/version.py', name: '__eq__' },
          { file: 'semver/version.py', name: 'bump' },
        ],
      },
      hints: ['`sorted` and `set` each call a special method of the class before the line that prints.'],
      difficulty: 4,
      verify: {
        trace: {
          probes: [
            probe('semver/version.py', '    def __init__(self, major, minor=0, patch=0, pre=()):', '__init__'),
            probe('semver/version.py', '    def parse(cls, text):', 'parse'),
            probe('semver/version.py', '    def _core(self):', '_core'),
            probe('semver/version.py', '    def _pre_key(self):', '_pre_key'),
            probe('semver/version.py', '    def __eq__(self, other):', '__eq__'),
            probe('semver/version.py', '    def __lt__(self, other):', '__lt__'),
            probe('semver/version.py', '    def __hash__(self):', '__hash__'),
            probe('semver/version.py', '    def bump(self, part):', 'bump'),
            probe('semver/version.py', '    def __str__(self):', '__str__'),
          ],
        },
      },
    },
  ],
};
