import { drv, probe, repoFile } from '../stagelib.mjs';

const RUN = `from lispy.builtins import standard_env
from lispy.evaluator import evaluate
from lispy.reader import read_all


def run(source):
    env = standard_env()
    result = None
    for form in read_all(source):
        result = evaluate(form, env)
    return result`;
const evaluator = repoFile('py-s3-lispy', 'lispy/evaluator.py');
const GENERAL_FIRST = evaluator.replace(
  '    match x:\n',
  '    match x:\n        case [function, *arguments]:\n            return evaluate(function, env)(*[evaluate(arg, env) for arg in arguments])\n',
);
const OUT = '((1 z) (2 z))';

export default {
  id: 'py-s3-lispy',
  stage: 3,
  sizeTier: 'medium',
  run: { entry: 'main.py', args: ['examples/demo.lisp'] },
  briefing: {
    about:
      'A tiny Lisp interpreter. A tokenizer and a recursive reader turn text into Python lists and Symbol objects; `evaluate` uses a match statement to run special forms (quote, if, define, set!, lambda, begin) and procedure calls; environments are chained dicts; `lambda` makes closures. `main.py` is an argparse command line that runs `examples/demo.lisp` form by form and prints an error line for a form that fails; `tests/test_lispy.py` has thirteen unittest cases.',
    files: [
      { path: 'main.py', role: 'Command line: reads a file, an -e expression or standard input and runs each top-level form.' },
      { path: 'lispy/__init__.py', role: 'Empty file that makes `lispy` a package.' },
      { path: 'lispy/errors.py', role: 'LispError and its three subclasses: syntax, name and type errors.' },
      { path: 'lispy/reader.py', role: 'The token regex, the Symbol dataclass, tokenize, atom, the recursive Reader and read_all.' },
      { path: 'lispy/env.py', role: 'Env: a dict of names with a link to the enclosing environment.' },
      { path: 'lispy/evaluator.py', role: 'The Lambda closure class and the match-based evaluate function.' },
      { path: 'lispy/builtins.py', role: 'Printing of values and the global environment with arithmetic, lists and display.' },
      { path: 'tests/test_lispy.py', role: 'Unit tests for the reader, evaluation and errors.' },
      { path: 'examples/demo.lisp', role: 'The demo program: closures, recursion, map, quote and a division by zero.' },
    ],
    lessons: ['py-scope-closures', 'py-match', 'py-exceptions', 'py-exception-design', 'py-dunder', 'py-input', 'py-parsers-cli', 'py-dataclasses-enum'],
    lookFor: [
      'Draw the chain of environments that exist while `(add5 1)` is being evaluated, with the names each one holds.',
      'List the order of the `case` lines in `evaluate` and say, for `(if a b c)` and `(f a b)`, which line is the first that matches.',
      'Find which exceptions each function can raise, which ones `run` catches, and which can still end the program.',
      'Compare each expected value in the demo with what the program prints, and note where they differ.',
      'Check which parts of the reader work on the whole text and which on one token at a time.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'ordered_trace',
      concepts: ['py-scope-closures', 'py-match', 'py-modules', 'py-regex'],
      file: 'main.py',
      prompt: 'Run the repo with its run arguments. List the functions defined in `lispy/reader.py`, `lispy/env.py` and `lispy/evaluator.py` (leave out every `__init__`), once each, in the order each first starts.',
      answerKey: {
        steps: [
          { file: 'lispy/reader.py', name: 'read_all' },
          { file: 'lispy/reader.py', name: 'tokenize' },
          { file: 'lispy/reader.py', name: 'at_end' },
          { file: 'lispy/reader.py', name: 'read' },
          { file: 'lispy/reader.py', name: 'peek' },
          { file: 'lispy/reader.py', name: 'atom' },
          { file: 'lispy/evaluator.py', name: 'evaluate' },
          { file: 'lispy/env.py', name: 'define' },
          { file: 'lispy/env.py', name: 'root' },
          { file: 'lispy/env.py', name: 'lookup' },
          { file: 'lispy/env.py', name: 'find' },
          { file: 'lispy/evaluator.py', name: '__call__' },
          { file: 'lispy/evaluator.py', name: 'truthy' },
        ],
      },
      hints: ['The whole program text is read before the first form is evaluated.'],
      difficulty: 5,
      verify: {
        trace: {
          probes: [
            probe('lispy/reader.py', 'def tokenize(source):', 'tokenize'),
            probe('lispy/reader.py', 'def atom(token):', 'atom'),
            probe('lispy/reader.py', '    def peek(self):', 'peek'),
            probe('lispy/reader.py', '    def read(self):', 'read'),
            probe('lispy/reader.py', '    def at_end(self):', 'at_end'),
            probe('lispy/reader.py', 'def read_all(source):', 'read_all'),
            probe('lispy/env.py', '    def find(self, name):', 'find'),
            probe('lispy/env.py', '    def lookup(self, name):', 'lookup'),
            probe('lispy/env.py', '    def define(self, name, value):', 'define'),
            probe('lispy/env.py', '    def root(self):', 'root'),
            probe('lispy/evaluator.py', '    def __call__(self, *args):', '__call__'),
            probe('lispy/evaluator.py', 'def truthy(value):', 'truthy'),
            probe('lispy/evaluator.py', 'def evaluate(x, env):', 'evaluate'),
          ],
        },
      },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['py-scope-closures', 'py-names-objects'],
      file: 'examples/demo.lisp',
      prompt: 'The demo prints `101` for `(add5 1)` although `make-adder` was given 5, and `compose` fails with `unbound symbol: f`. Click the line in the interpreter that decides which environment a new procedure will remember.',
      answerKey: { file: 'lispy/evaluator.py', range: [44, 44] },
      hints: ['A closure must see the names of the place where it was created, not only the top level.'],
      difficulty: 4,
      verify: {
        fix: { file: 'lispy/evaluator.py', line: 44, text: '            return Lambda(names, body, env)' },
        check: drv(RUN, 'print(run("(define n 100) (define make-adder (lambda (n) (lambda (x) (+ x n)))) ((make-adder 5) 1)"))\nprint(run("(define compose (lambda (f g) (lambda (x) (f (g x))))) ((compose (lambda (a) (* a 2)) (lambda (b) (+ b 1))) 4)"))', '6\n10'),
      },
    },
    {
      key: 'q3',
      type: 'mcq',
      concepts: ['py-match'],
      file: 'lispy/evaluator.py',
      prompt: 'In `evaluate`, the case for `(if test then else)` stands above the general case `[function, *arguments]`. Why does the order matter?',
      choices: [
        'Python runs every matching case and keeps the last result, so the later case would overwrite the earlier one.',
        'Cases are tried from the top and the first match wins; a list starting with `if` would also fit the general call pattern, which would look `if` up as a variable.',
        'A `match` statement sorts its cases by how many names they bind.',
        'The general case cannot match a list whose first item is a Symbol, so the order only affects speed.',
      ],
      answerKey: { correct: 1 },
      hints: ['Put the general case first in a copy of the file and evaluate `(if #t 1 2)`.'],
      difficulty: 4,
      verify: {
        checks: [
          drv(RUN, 'print(run("(if #t 1 2)"))', '1'),
          drv(RUN, 'run("(if #t 1 2)")', undefined, { files: { 'lispy/evaluator.py': GENERAL_FIRST }, error: { type: 'LispNameError', contains: 'unbound symbol: if' } }),
        ],
      },
    },
    {
      key: 'q4',
      type: 'multi_select',
      concepts: ['py-dunder', 'py-exception-design', 'py-exceptions'],
      file: 'lispy/evaluator.py',
      prompt: 'Which statements about the interpreter are true? Select all that apply.',
      choices: [
        'A `Lambda` can be passed to the `map` builtin because the class defines `__call__`, which makes its instances callable.',
        'The expression `"x" in env` is true when `x` is defined in `env` or in any enclosing environment.',
        'A program with an unclosed parenthesis in its last line prints nothing at all, because `read_all` reads the whole text before the first form runs.',
        '`(display (define x 1))` prints `1`, because `define` returns the value it stored.',
        '`(if 0 1 2)` evaluates to 2, because zero counts as false.',
      ],
      answerKey: { correct: [0, 1, 2] },
      hints: ['Run each situation with `-e` and read the output, the error text and the exit code.'],
      difficulty: 4,
      verify: {
        checks: [
          drv(RUN, 'print(run("(map (lambda (x) (+ x 1)) (list 1 2))"))', '[2, 3]'),
          drv('from lispy.env import Env', 'outer = Env(["a"], [1])\ninner = Env(["b"], [2], outer)\nprint("a" in inner, "b" in outer, "c" in inner)', 'True False False'),
          { args: ['-e', '(display 1) (display'], exit: 1, output: '', stderr: 'syntax error: unexpected end of input' },
          { args: ['-e', '(display (define x 1)) (display (if 0 1 2))'], output: 'None\n1' },
        ],
      },
    },
    {
      key: 'q5',
      type: 'short_answer',
      concepts: ['py-parsers-cli', 'py-match'],
      file: 'main.py',
      prompt: 'Type exactly what the program writes to standard output for the command `python main.py -e "(display (map (lambda (x) (cons x (quote (z)))) (list 1 2)))"`.',
      answerKey: { accept: [OUT], match: 'exact' },
      hints: ['`cons` puts one item in front of a list; `display` prints lists in parentheses with spaces between the items.'],
      difficulty: 3,
      verify: { checks: [{ args: ['-e', '(display (map (lambda (x) (cons x (quote (z)))) (list 1 2)))'], output: OUT }] },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['py-scope-closures', 'py-match', 'py-parsers-cli'],
      file: 'lispy/evaluator.py',
      task: 'data-flow',
      prompt: 'Follow the two demo lines `(define add5 (make-adder 5))` and `(display (add5 1))` from the text of the file until `101` is printed: how the text becomes data, which case of `evaluate` handles each part, which environments exist and what each holds while `(add5 1)` runs, and why the result is not 6.',
      graderContext: [
        { file: 'lispy/reader.py', name: 'read_all' },
        { file: 'lispy/reader.py', name: 'read' },
        { file: 'lispy/evaluator.py', name: 'evaluate' },
        { file: 'lispy/evaluator.py', name: '__call__' },
        { file: 'lispy/env.py', name: 'find' },
        { file: 'main.py', name: 'run' },
      ],
      rubric: [
        { id: 'read', point: 'Explains tokenize splits the whole text into tokens and Reader.read builds nested Python lists of Symbols and numbers, so each line becomes a list such as [define, add5, [make-adder, 5]].', weight: 1 },
        { id: 'dispatch', point: 'Explains evaluate matches each list against its cases from the top: define binds a name in the current environment after evaluating the expression, and a call evaluates the function and arguments and calls the procedure with the values.', weight: 2 },
        { id: 'closure', point: 'Explains calling make-adder creates a Lambda for (lambda (x) (+ x n)) while the call environment holds n=5, but the lambda case passes env.root() as the closure environment, which is the global environment.', weight: 3 },
        { id: 'call', point: 'Explains calling add5 makes Env(params, args, self.env), whose parent is the global environment, so lookup of n skips the make-adder call environment and finds the global n = 100.', weight: 2 },
        { id: 'result', point: 'Explains the result is x + n = 1 + 100 = 101, and that with the right environment (the one where the lambda was created) the lookup of n would find 5 and print 6.', weight: 1 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          read: 'lispy/reader.py:16-29 (tokenize), 56-74 (Reader.read), 80-86 (read_all)',
          dispatch: 'lispy/evaluator.py:28-56 (evaluate: define case line 36, call case line 50)',
          closure: 'lispy/evaluator.py:42-44 (lambda case, env.root()) and lispy/env.py:29-33 (root)',
          call: 'lispy/evaluator.py:14-17 (__call__ creates Env with self.env) and lispy/env.py:11-18 (find walks parents)',
          result: 'examples/demo.lisp lines 2-5 and the program output "101"',
        },
      },
    },
  ],
};
