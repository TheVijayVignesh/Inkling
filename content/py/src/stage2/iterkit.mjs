import { drv, probe, repoFile } from '../stagelib.mjs';

const CORE = 'from iterkit.core import take, windowed';
const PIPE = 'from iterkit.pipeline import Pipeline, counter, tap';
const BUILD = 'log = []\npipe = Pipeline(range(1, 10)).pipe(tap("in", log)).pipe(lambda items: (n * n for n in items)).pipe(tap("sq", log))';
const pipeline = repoFile('py-s2-iterkit', 'iterkit/pipeline.py');
const NO_NONLOCAL = pipeline.replace('        nonlocal count\n', '');

export default {
  id: 'py-s2-iterkit',
  stage: 2,
  sizeTier: 'small',
  run: { entry: 'main.py' },
  briefing: {
    about:
      'A kit of lazy helpers. `core.py` has generators that cut an iterable into chunks and sliding windows, drop duplicates by a key, and flatten nested lists. `pipeline.py` chains generator steps, logs when each item passes through, and has a closure that counts. `main.py` prints each helper and shows when the pipeline really does its work.',
    files: [
      { path: 'main.py', role: 'Prints each helper once, then builds a three-step pipeline and shows the log before and after pulling items.' },
      { path: 'iterkit/__init__.py', role: 'Empty file that makes `iterkit` a package.' },
      { path: 'iterkit/core.py', role: 'Generator functions: take, chunked, windowed, unique and flatten.' },
      { path: 'iterkit/pipeline.py', role: 'A counter closure, a logging step factory, and a small Pipeline class that chains steps.' },
    ],
    lessons: ['py-generators', 'py-iterators', 'py-itertools-functools', 'py-comprehensions', 'py-scope-closures'],
    lookFor: [
      'For each generator function, write down when its body first runs and what the caller receives at each `yield`.',
      'Follow a single item from `range` through the pipeline in `main.py` and list which step touches it when.',
      'Find the variables that live in an enclosing function and say which inner function reads or changes them.',
      'Check each printed line against what the docstring of the helper promises.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'short_answer',
      concepts: ['py-generators', 'py-iterators', 'py-itertools-functools', 'py-scope-closures'],
      file: 'iterkit/pipeline.py',
      prompt: 'The pipeline in `main.py` is pulled with `take(pipe, 2)` and the log holds 4 entries afterwards. How many entries would it hold after `take(pipe, 3)` on a freshly built pipeline? Type the number.',
      answerKey: { accept: ['6'], match: 'number' },
      hints: ['Each pulled item passes both logging steps exactly once.'],
      difficulty: 3,
      verify: { checks: [drv(`${CORE}\n${PIPE}`, `${BUILD}\ntake(pipe, 3)\nprint(len(log))`, '6')] },
    },
    {
      key: 'q2',
      type: 'mcq',
      concepts: ['py-generators', 'py-iterators'],
      file: 'iterkit/pipeline.py',
      prompt: '`main.py` prints `before: []` right after building the pipeline from three steps. Why is the log still empty?',
      choices: [
        'The `log` list is copied when `tap` is called, so the pipeline writes to a different list.',
        'The `range` source is empty until it is converted to a list.',
        'Calling a generator function only creates a generator object; its body runs when the first item is requested.',
        'Python runs a `yield` only when the program ends, to save memory.',
      ],
      answerKey: { correct: 2 },
      hints: ['Print the log, call `next` once on the pipeline, and print it again.'],
      difficulty: 2,
      verify: {
        checks: [
          drv(PIPE, `${BUILD}\nprint(log)\nnext(iter(pipe))\nprint(log)`, "[]\n['in:1', 'sq:1']"),
          drv('', 'def gen():\n    print("body runs")\n    yield 1\n\n\ng = gen()\nprint("created")\nnext(g)', 'created\nbody runs'),
        ],
      },
    },
    {
      key: 'q3',
      type: 'multi_select',
      concepts: ['py-scope-closures', 'py-generators'],
      file: 'iterkit/pipeline.py',
      prompt: 'Which statements about the closures and steps in this package are true? Select all that apply.',
      choices: [
        'Two counters made by separate calls to `counter` each keep their own `count`.',
        'Without the `nonlocal` line, `next_value` fails on its first call because `count += 1` makes `count` a local name.',
        'Calling `tap("in", log)` returns a function, and calling that function with an iterable returns a generator.',
        'The `log` list is copied when `tap` is called, so appending inside the step leaves the caller\'s list unchanged.',
        'The lambda in `main.py` is first called when the first item is pulled, not when `pipe` is built.',
      ],
      answerKey: { correct: [0, 1, 2] },
      hints: ['Try each statement in a driver: the lambda can record when it is called.'],
      difficulty: 4,
      verify: {
        checks: [
          drv(PIPE, 'a, b = counter(), counter(100)\nprint(a(), a(), b(), a())', '1 2 101 3'),
          drv(PIPE, 'next_value = counter()\nnext_value()', undefined, { files: { 'iterkit/pipeline.py': NO_NONLOCAL }, error: 'UnboundLocalError' }),
          drv(PIPE, 'log = []\nstep = tap("t", log)\nout = step([1])\nprint(callable(step), type(out).__name__)\nlist(out)\nprint(log)', "True generator\n['t:1']"),
          drv(PIPE, 'calls = []\nPipeline([1, 2]).pipe(lambda items: calls.append("called") or items)\nprint(calls)', "['called']"),
        ],
      },
    },
    {
      key: 'q4',
      type: 'click_line',
      concepts: ['py-generators', 'py-iterators'],
      file: 'main.py',
      prompt: 'The second line printed shows three identical entries, all equal to the last window, instead of three different ones. Click the line that hands the caller the wrong object.',
      answerKey: { file: 'iterkit/core.py', range: [28, 28] },
      hints: ['The generator keeps changing one object after it has been yielded.'],
      difficulty: 3,
      verify: {
        fix: { file: 'iterkit/core.py', line: 28, text: '            yield tuple(window)' },
        check: drv(CORE, 'print(list(windowed("abcde", 3)))', "[('a', 'b', 'c'), ('b', 'c', 'd'), ('c', 'd', 'e')]"),
      },
    },
    {
      key: 'q5',
      type: 'ordered_trace',
      concepts: ['py-scope-closures', 'py-generators', 'py-iterators', 'py-arguments'],
      file: 'main.py',
      prompt: 'Start at `main.py` and list the functions defined in `iterkit/pipeline.py` that run, once each, in the order each first starts running.',
      answerKey: {
        steps: [
          { file: 'iterkit/pipeline.py', name: '__init__' },
          { file: 'iterkit/pipeline.py', name: 'tap' },
          { file: 'iterkit/pipeline.py', name: 'pipe' },
          { file: 'iterkit/pipeline.py', name: '__iter__' },
          { file: 'iterkit/pipeline.py', name: 'step' },
          { file: 'iterkit/pipeline.py', name: 'counter' },
          { file: 'iterkit/pipeline.py', name: 'next_value' },
        ],
      },
      hints: ['In a chain of calls, the arguments of each call are evaluated before that call runs.'],
      difficulty: 4,
      verify: {
        trace: {
          probes: [
            probe('iterkit/pipeline.py', 'def counter(start=0):', 'counter'),
            probe('iterkit/pipeline.py', '    def next_value():', 'next_value'),
            probe('iterkit/pipeline.py', 'def tap(label, log):', 'tap'),
            probe('iterkit/pipeline.py', '    def step(iterable):', 'step'),
            probe('iterkit/pipeline.py', '    def __init__(self, source):', '__init__'),
            probe('iterkit/pipeline.py', '    def pipe(self, step):', 'pipe'),
            probe('iterkit/pipeline.py', '    def __iter__(self):', '__iter__'),
          ],
        },
      },
    },
  ],
};
