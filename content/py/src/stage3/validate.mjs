import { drv, drvAt, probe, repoFile } from '../stagelib.mjs';

const USER = 'from validate.schema import Role, User';
const STORE = 'from validate.store import UserStore';
const store = repoFile('py-s3-validate', 'validate/store.py');
const FSTRING = store.replace(
  /cursor = self\.conn\.execute\(\n\s+"INSERT INTO users \(name, email, age, active, role\) VALUES \(\?, \?, \?, \?, \?\)",\n\s+\(user\.name, user\.email, user\.age, int\(user\.active\), user\.role\.value\),\n\s+\)/,
  `cursor = self.conn.execute(
                f"INSERT INTO users (name, email, age, active, role) VALUES ('{user.name}', '{user.email}', {user.age}, {int(user.active)}, '{user.role.value}')"
            )`,
);
const LOAD = 'import contextlib\nimport io\nimport json\nfrom pathlib import Path\n\nfrom main import load_users\nfrom validate.schema import Role\nfrom validate.store import UserStore';
const LOADED = 'store = UserStore()\nwith contextlib.redirect_stdout(io.StringIO()):\n    load_users(json.loads(Path("data/users.json").read_text()), store)';
const ANSWER = "[('Grace', 45), ('Edsger', 72)]";

export default {
  id: 'py-s3-validate',
  stage: 3,
  sizeTier: 'medium',
  run: { entry: 'main.py', args: ['data/users.json', '--min-age', '30'] },
  briefing: {
    about:
      'A data validator in the style of pydantic, in miniature. A base class turns a dict into a dataclass by reading the type hints, converting each value and applying the constraints placed in `Annotated[...]`; every problem in a record is collected before anything is raised. Valid users go into an in-memory SQLite table with parameterised SQL. `main.py` is an argparse command line that reads `data/users.json`, prints one line per record and a query result; `tests/test_validate.py` has ten unittest cases.',
    files: [
      { path: 'main.py', role: 'Command line: reads the JSON file, validates and stores each record, prints a report and a query.' },
      { path: 'validate/__init__.py', role: 'Empty file that makes `validate` a package.' },
      { path: 'validate/errors.py', role: 'FieldError and the ValidationError that carries a list of them.' },
      { path: 'validate/fields.py', role: 'Constraint classes (Range, Length, Pattern) used inside Annotated.' },
      { path: 'validate/model.py', role: 'coerce, which converts a value to a hinted type, and the Model base class with from_dict.' },
      { path: 'validate/schema.py', role: 'The Role enum and the User dataclass with its constraints and defaults.' },
      { path: 'validate/store.py', role: 'UserStore: an sqlite3 table, a transactional insert and filtered queries.' },
      { path: 'tests/test_validate.py', role: 'Unit tests for coerce, the model and the store.' },
      { path: 'data/users.json', role: 'Seven sample records, some of them invalid.' },
    ],
    lessons: ['py-typing', 'py-dataclasses-enum', 'py-exception-design', 'py-context-managers', 'py-files-formats', 'py-classes'],
    lookFor: [
      'For one record, list in order which hint `coerce` receives at each level (Annotated, the base type, a constraint) and what each level returns or raises.',
      'Find every `except` clause and write which exception types it names and what happens to the others.',
      'Read `UserStore` and note where the connection is used as a context manager and what that guarantees.',
      'Compare each type hint in `schema.py` with the branch of `coerce` that handles it.',
      'Look at the output for each of the seven records and match it to the line of the file that printed it.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'ordered_trace',
      concepts: ['py-typing', 'py-modules', 'py-dataclasses-enum', 'py-files-formats'],
      file: 'data/users.json',
      prompt: 'Run the repo with its run arguments. List the functions defined in the entry script and in the model and store modules of `validate`, once each, in the order each first starts.',
      answerKey: {
        steps: [
          { file: 'main.py', name: 'main' },
          { file: 'main.py', name: 'build_parser' },
          { file: 'validate/store.py', name: '__init__' },
          { file: 'main.py', name: 'load_users' },
          { file: 'validate/model.py', name: 'from_dict' },
          { file: 'validate/model.py', name: 'coerce' },
          { file: 'validate/store.py', name: 'add' },
          { file: 'validate/store.py', name: 'count_by_role' },
          { file: 'validate/store.py', name: 'find' },
          { file: 'validate/store.py', name: 'close' },
        ],
      },
      hints: ['The store is created before the first record is read.'],
      difficulty: 4,
      verify: {
        trace: {
          probes: [
            probe('main.py', 'def main(argv=None):', 'main'),
            probe('main.py', 'def build_parser():', 'build_parser'),
            probe('main.py', 'def load_users(records, store):', 'load_users'),
            probe('validate/model.py', 'def coerce(value, hint):', 'coerce'),
            probe('validate/model.py', '    def from_dict(cls, data):', 'from_dict'),
            probe('validate/store.py', '    def __init__(self, path=":memory:"):', '__init__'),
            probe('validate/store.py', '    def add(self, user):', 'add'),
            probe('validate/store.py', '    def find(self, *, min_age=0, active_only=True, role=None):', 'find'),
            probe('validate/store.py', '    def count_by_role(self):', 'count_by_role'),
            probe('validate/store.py', '    def close(self):', 'close'),
          ],
        },
      },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['py-typing', 'py-dataclasses-enum'],
      file: 'data/users.json',
      prompt: 'The JSON file says Grace is `"active": "false"`, yet the report prints `#2 ok Grace active=True`. Click the line that turns the text of a flag into the wrong truth value.',
      answerKey: { file: 'validate/model.py', range: [42, 42] },
      hints: ['Think about which text values Python treats as false.'],
      difficulty: 4,
      verify: {
        fix: { file: 'validate/model.py', line: 42, text: '        return str(value).lower() in ("true", "1", "yes")' },
        check: drv(USER, 'base = {"name": "A", "email": "a@x.org", "age": 3}\nprint(User.from_dict({**base, "active": "false"}).active, User.from_dict({**base, "active": "true"}).active, User.from_dict({**base, "active": True}).active)', 'False True True'),
      },
    },
    {
      key: 'q3',
      type: 'mcq',
      concepts: ['py-context-managers', 'py-files-formats'],
      file: 'validate/store.py',
      prompt: 'Why does `UserStore.add` hand the values to `execute` as a separate tuple behind `?` marks, rather than building the SQL text with an f-string?',
      choices: [
        'The driver binds each value separately, so a quote inside a value (such as `Dara O\'Brien`) cannot change or break the statement.',
        'A tuple is faster than a string because `sqlite3` caches tuples.',
        'An f-string cannot hold more than four values.',
        'The `?` marks make `sqlite3` convert every value to text before it stores it.',
      ],
      answerKey: { correct: 0 },
      hints: ['Insert a user whose name has an apostrophe with each version of the method.'],
      difficulty: 3,
      verify: {
        checks: [
          drv(`${USER}\n${STORE}`, 's = UserStore()\ns.add(User.from_dict({"name": "Dara O\'Brien", "email": "d@x.org", "age": 51}))\nprint(s.find())', "[(\"Dara O'Brien\", 51)]"),
          drv(`${USER}\n${STORE}`, 's = UserStore()\ns.add(User.from_dict({"name": "Dara O\'Brien", "email": "d@x.org", "age": 51}))', undefined, { files: { 'validate/store.py': FSTRING }, error: { type: 'OperationalError', contains: 'syntax error' } }),
        ],
      },
    },
    {
      key: 'q4',
      type: 'multi_select',
      concepts: ['py-context-managers', 'py-typing', 'py-mutability', 'py-exceptions'],
      file: 'validate/schema.py',
      prompt: 'Which statements about the store and the schema are true? Select all that apply.',
      choices: [
        'After an `IntegrityError` inside `with self.conn:`, the failed insert is rolled back and the same connection can still be used.',
        'At runtime an `Annotated[int, Range(0, 150)]` hint on a plain dataclass checks nothing; the check happens only because `coerce` reads the extras.',
        '`Role("owner")` raises `ValueError`, which `from_dict` reports as an error for the `role` field.',
        '`User.from_dict({})` raises `KeyError` for the first missing field and stops there.',
        'The `tags` default is one list shared by every `User` created without tags.',
      ],
      answerKey: { correct: [0, 1, 2] },
      hints: ['A dataclass `default_factory` is called once per instance.'],
      difficulty: 4,
      verify: {
        checks: [
          drv(`${USER}\n${STORE}\nimport sqlite3`, 'u = {"name": "A", "email": "a@x.org", "age": 3}\ns = UserStore()\ns.add(User.from_dict(u))\ntry:\n    s.add(User.from_dict(u))\nexcept sqlite3.IntegrityError:\n    pass\ns.add(User.from_dict({**u, "email": "b@x.org"}))\nprint(s.count_by_role())', "{'viewer': 2}"),
          drv('from dataclasses import dataclass\nfrom typing import Annotated\n\nfrom validate.fields import Range', '@dataclass\nclass P:\n    n: Annotated[int, Range(0, 5)]\n\n\nprint(P(99).n)', '99'),
          drv(USER, 'import validate.errors as e\ntry:\n    User.from_dict({"name": "A", "email": "a@x.org", "age": 3, "role": "owner"})\nexcept e.ValidationError as err:\n    print(err.errors[0].field)\ntry:\n    User.from_dict({})\nexcept e.ValidationError as err:\n    print(len(err))\na, b = User.from_dict({"name": "A", "email": "a@x.org", "age": 3}), User.from_dict({"name": "B", "email": "b@x.org", "age": 3})\nprint(a.tags is b.tags)', 'role\n3\nFalse'),
        ],
      },
    },
    {
      key: 'q5',
      type: 'short_answer',
      concepts: ['py-files-formats', 'py-context-managers'],
      file: 'main.py',
      prompt: 'After the records in `data/users.json` are validated and stored, type exactly what `store.find(min_age=40, active_only=False)` returns.',
      answerKey: { accept: [ANSWER], match: 'exact' },
      hints: ['Only the records that passed validation and were inserted are in the table; the list is ordered by age.'],
      difficulty: 4,
      verify: { checks: [drvAt('driver.py', LOAD, `${LOADED}\nprint(store.find(min_age=40, active_only=False))`, ANSWER, { args: [] })] },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['py-typing', 'py-exception-design', 'py-dataclasses-enum'],
      file: 'validate/model.py',
      task: 'data-flow',
      prompt: 'Follow record #3 of the file, `{"name": "", "email": "nope", "age": 200}`, from `load_users` until the line `#3 invalid (3): …` is printed: how the hints are read, how each field is converted and checked, how the problems are collected and reported, and why nothing reaches the database. Then say what happens to `"active": "false"` in record #2.',
      graderContext: [
        { file: 'main.py', name: 'load_users' },
        { file: 'validate/model.py', name: 'from_dict' },
        { file: 'validate/model.py', name: 'coerce' },
        { file: 'validate/store.py', name: 'add' },
      ],
      rubric: [
        { id: 'hints', point: 'Explains from_dict reads the hints with get_type_hints (keeping the Annotated extras) and loops over the dataclass fields, calling coerce with each value and its hint.', weight: 1 },
        { id: 'annotated', point: 'Explains coerce unwraps Annotated into the base type and its extras, converts the value to the base type first, then calls each extra check, so Length, Pattern and Range raise ValueError for the empty name, the bad email and the age 200.', weight: 2 },
        { id: 'collect', point: 'Explains from_dict catches ValueError per field and appends a FieldError instead of stopping, then raises one ValidationError that carries all three, and load_users prints its count and joined message.', weight: 2 },
        { id: 'store', point: 'Explains the exception is raised from from_dict before store.add is called, because both are inside the same try, so the invalid record never reaches the database.', weight: 1 },
        { id: 'bool', point: 'Explains the string "false" is converted with bool(value), which is True for any non-empty string, so record #2 is stored with active=True (and listed as active).', weight: 3 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          hints: 'validate/model.py:62-72 (from_dict, get_type_hints include_extras, fields loop)',
          annotated: 'validate/model.py:14-20 (Annotated branch) and validate/fields.py:7-33 (check methods)',
          collect: 'validate/model.py:71-76 and validate/errors.py:15-23; main.py:28-29',
          store: 'main.py:25-28 (User.from_dict(record) before store.add(user), same try)',
          bool: 'validate/model.py:41-42 and main.py output "#2 ok Grace active=True"',
        },
      },
    },
  ],
};
