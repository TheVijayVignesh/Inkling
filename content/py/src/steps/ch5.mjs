// Python Chapter 5 · Real programs and craft (WP-PY-456). unittest and doctest run in process on Pyodide; the report goes to stderr, so
// lessons state `stderr` substrings and the exit code (the time in "Ran 2 tests in 0.009s" varies and is never quoted). Predict-output checks
// use a runner with a quiet stream and print counts. pytest, pdb and profiling cannot run here and are docs-verified prose.
// 3.12+ idioms; version-specific features are labelled.
import { L, guess, reasoned, explain, explainErr, watch, gotcha, recap, pydoc, pep } from '../lib.mjs';

export const sources = {
  'py-testing': [
    pydoc('library/unittest.html', 'unittest: unit testing framework'),
    pydoc('library/doctest.html', 'doctest: test interactive Python examples'),
    pydoc('library/unittest.mock.html', 'unittest.mock: mock object library'),
    pydoc('library/unittest.html#unittest.TestCase.assertRaises', 'assertRaises'),
  ],
  'py-debugging': [
    pydoc('library/traceback.html', 'traceback: print or retrieve a stack traceback'),
    pydoc('library/logging.html', 'logging: logging facility for Python'),
    pydoc('howto/logging.html', 'Logging HOWTO'),
    pydoc('library/pdb.html', 'pdb: the Python debugger'),
  ],
  'py-bug-patterns': [
    pydoc('faq/programming.html', 'Programming FAQ'),
    pep(8, 'Style guide for Python code'),
    pep(20, 'The Zen of Python'),
    pydoc('library/functions.html#eval', 'eval: arbitrary code execution warning'),
  ],
  'py-parsers-cli': [
    pydoc('library/argparse.html', 'argparse: parser for command-line options'),
    pydoc('library/sys.html#sys.argv', 'sys.argv'),
    pydoc('library/re.html#writing-a-tokenizer', 're: writing a tokenizer'),
    pydoc('reference/compound_stmts.html#the-match-statement', 'Reference: the match statement'),
  ],
};


// ---------------------------------------------------------------- py-debugging
const deChain = L('def load(text):', '    try:', '        return int(text)', '    except ValueError as e:', "        raise RuntimeError('bad config') from e", '', "load('x')");
const deTb = L('import traceback', '', 'try:', '    1 / 0', 'except ZeroDivisionError:', '    text = traceback.format_exc()', '', 'lines = text.splitlines()', 'print(lines[0])', 'print(lines[-1])');
const deLog = L('import logging', '', "log = logging.getLogger('app')", "logging.basicConfig(level=logging.INFO, format='%(levelname)s:%(name)s:%(message)s')", "log.debug('hidden')", "log.info('loaded %d items', 3)", 'try:', '    1 / 0', 'except ZeroDivisionError:', "    log.exception('failed')");
const deWarn = L('import warnings', '', 'def old():', "    warnings.warn('use new()', DeprecationWarning, stacklevel=2)", '    return 1', '', "warnings.simplefilter('error')", 'try:', '    old()', 'except DeprecationWarning as w:', "    print('raised', w)");
const deRepr = L("data = ['3', ' 4', '5\\n', 'x']", 'for item in data:', '    print(repr(item))', 'n = 7', "print(f'{n=} {n * 2=}')");
const deChainGuess = L('try:', "    int('x')", 'except ValueError as e:', "    raise RuntimeError('bad config') from e");
export const deSnippet = L('import logging', 'import sys', '', "logging.basicConfig(stream=sys.stdout, format='%(levelname)s %(message)s')", 'def parse(text):', '    try:', '        return int(text)', '    except ValueError:', "        logging.warning('bad number %r', text)", '        return 0', '', "print(parse('4') + parse(' x '))");



// ---------------------------------------------------------------- py-bug-patterns
const bpStyle = L('items = []', 'if not items:', "    print('empty')", 'value = None', 'print(value is None)', "for i, x in enumerate(['a', 'b'], start=1):", '    print(i, x)');
const bpIter = L('nums = [1, 2, 2, 3]', 'for n in nums:', '    if n == 2:', '        nums.remove(n)', 'print(nums)', 'nums = [1, 2, 2, 3]', 'nums = [n for n in nums if n != 2]', 'print(nums)');
const bpFloat = L('import math', '', 'total = 0.1 + 0.2', 'print(total == 0.3, abs(total - 0.3) < 1e-9)', 'print(math.isclose(total, 0.3))', "words = ['a', 'b', 'c']", "print(''.join(words))");
const bpClass = L('class Cart:', '    items = []', '', 'a, b = Cart(), Cart()', "a.items.append('x')", 'print(b.items)', 'class Fixed:', '    def __init__(self):', '        self.items = []', 'c, d = Fixed(), Fixed()', "c.items.append('x')", 'print(d.items)');
const bpCopy = L('import copy', 'a = [1]', 'a.append(a)', 'b = copy.deepcopy(a)', 'print(b[0], b[1] is b, b is a)', 'rows = [[0]]', 'c = copy.copy(rows)', 'c[0].append(1)', 'print(rows)');
const bpSafe = L('import ast', 'import sqlite3', 'from string import Template', "print(ast.literal_eval('[1, 2, {\"a\": 3}]'))", 'try:', "    ast.literal_eval('__import__(\"os\")')", 'except ValueError:', "    print('refused')", "db = sqlite3.connect(':memory:')", "db.execute('create table u (name text)')", "db.execute('insert into u values (?)', (\"x'; drop table u; --\",))", "print(db.execute('select count(*) from u').fetchone()[0])", "t = Template('Hello $name')", "print(t.substitute(name='Ada'), t.safe_substitute())");
const bpGot = L('try:', "    raise ValueError('v')", 'except ValueError as err:', '    pass', "print('err' in dir())");
export const bpSnippet = L('def tag(item, bucket=None):', '    if bucket is None:', '        bucket = []', '    bucket.append(item)', '    return bucket', '', "print(tag('a'), tag('b'))", 'print(0.1 + 0.2 == 0.3, [] == [], None is None)');



// ---------------------------------------------------------------- py-parsers-cli
const pcCursor = L('def tokenize(text):', '    out, i = [], 0', '    while i < len(text):', '        j = i + 1', '        if text[i].isdigit():', '            while j < len(text) and text[j].isdigit():', '                j += 1', '            out.append(int(text[i:j]))', '        elif not text[i].isspace():', '            out.append(text[i])', '        i = j', '    return out', '', "print(tokenize('12 + 3*4'))");
const pcRegex = L('import re', '', "TOKEN = re.compile(r'\\s*(?:(\\d+)|(.))')", '', 'def tokenize(text):', '    for num, op in TOKEN.findall(text):', '        yield int(num) if num else op', '', "print(list(tokenize('12 + 3*4')))");
const pcParse = L('def parse(toks):', '    def term():', '        v = toks.pop(0)', "        while toks and toks[0] == '*':", '            toks.pop(0)', '            v *= toks.pop(0)', '        return v', '    v = term()', "    while toks and toks[0] == '+':", '        toks.pop(0)', '        v += term()', '    return v', "print(parse([2, '+', 3, '*', 4]))");
const pcAst = L('from dataclasses import dataclass', '@dataclass', 'class Num:', '    value: int', '@dataclass', 'class Add:', '    left: object', '    right: object', 'def evaluate(node):', '    match node:', '        case Num(value=v): return v', '        case Add(l, r): return evaluate(l) + evaluate(r)', 'print(evaluate(Add(Num(2), Add(Num(3), Num(4)))))');
const pcStack = L('import operator', "OPS = {'+': operator.add, '*': operator.mul}", 'def run(program):', '    stack = []', '    for item in program:', '        if item in OPS:', '            b, a = stack.pop(), stack.pop()', '            stack.append(OPS[item](a, b))', '        else:', '            stack.append(item)', '    return stack', "print(run([2, 3, 4, '*', '+']))");
const pcArgs = L('import argparse', '', "parser = argparse.ArgumentParser(prog='tally')", "parser.add_argument('names', nargs='+')", "parser.add_argument('--times', type=int, default=1)", "parser.add_argument('-v', '--verbose', action='store_true')", 'args = parser.parse_args()', 'for name in args.names:', '    print(name * args.times)', 'if args.verbose:', "    print('done')");
const pcErr = L('import argparse', '', "parser = argparse.ArgumentParser(prog='tally')", "parser.add_argument('--times', type=int)", "parser.parse_args(['--times', 'x'])");
const pcGuess = L('stack = []', "for item in [2, 3, '+']:", "    if item == '+':", '        stack.append(stack.pop() + stack.pop())', '    else:', '        stack.append(item)', 'print(stack)');
export const pcSnippet = L('def read_number(text, i):', '    j = i', '    while j < len(text) and text[j].isdigit():', '        j += 1', '    return int(text[i:j]), j', '', "print(read_number('x42+7', 1))", "print(read_number('x42+7', 4))");


// ---------------------------------------------------------------- py-testing
const teOk = L('import unittest', '', 'def add(a, b):', '    return a + b', '', 'class AddTests(unittest.TestCase):', '    def test_ints(self):', '        self.assertEqual(add(2, 3), 5)', '    def test_text(self):', "        self.assertEqual(add('a', 'b'), 'ab')", '', 'unittest.main()');
const teFail = L('import unittest', '', 'def add(a, b):', '    return a - b', '', 'class AddTests(unittest.TestCase):', '    def test_ints(self):', '        self.assertEqual(add(2, 3), 5)', '    def test_text(self):', "        self.assertEqual(add('a', 'b'), 'ab')", '', 'unittest.main()');
const teRaises = L('import unittest', '', 'class T(unittest.TestCase):', '    def test_bad_input(self):', '        with self.assertRaises(ValueError):', "            int('x')", '    def test_float(self):', '        self.assertAlmostEqual(0.1 + 0.2, 0.3)', '', 'unittest.main()');
const teDoc = L('def double(n):', '    """Return twice n.', '', '    >>> double(4)', '    8', "    >>> double('ab')", "    'abab'", '    """', '    return n * 2', '', 'import doctest', 'print(doctest.testmod())');
const teMock = L('from unittest import mock', 'import os.path', '', "with mock.patch('os.path.exists', return_value=True):", "    print(os.path.exists('/nowhere'))", "print(os.path.exists('/nowhere'))");
const teSub = L('import io', 'import unittest', 'class T(unittest.TestCase):', '    def setUp(self):', '        self.items = []', '    def test_grows(self):', '        for n in (1, 2, 3):', '            with self.subTest(n=n):', '                self.items.append(n)', '                self.assertLess(len(self.items), 3)', 'suite = unittest.defaultTestLoader.loadTestsFromTestCase(T)', 'result = unittest.TextTestRunner(stream=io.StringIO()).run(suite)', 'print(result.testsRun, len(result.failures), result.wasSuccessful())');
const teAssert = L('def add(a, b):', '    return a + b', '', 'assert add(2, 2) == 4', "print('first ok')", "assert add(2, 2) == 5, 'math is broken'", "print('never')");
export const teSnippet = L('import io', 'import unittest', '', 'def clamp(x, low, high):', '    return max(low, min(x, high))', '', 'class ClampTests(unittest.TestCase):', '    def test_edges(self):', '        self.assertEqual(clamp(15, 0, 10), 10)', '        self.assertEqual(clamp(-5, 0, 10), 0)', '', 'suite = unittest.defaultTestLoader.loadTestsFromTestCase(ClampTests)', 'result = unittest.TextTestRunner(stream=io.StringIO()).run(suite)', 'print(result.testsRun, result.wasSuccessful())');

export default {
  'py-testing': [
    guess(
      'The second `assert` is false. What does this program show?',
      teAssert,
      ['first ok, then a traceback ending AssertionError: math is broken', 'first ok, then never', 'a traceback only, with nothing printed first'],
      0,
      'An `assert` that fails raises `AssertionError` with the message after the comma. Statements before it have run (so `first ok` appears) and the ones after it never do.',
      'first ok',
      { error: { type: 'AssertionError', contains: 'math is broken' } },
    ),
    explain(
      'A test is code that checks code',
      'A test calls your function and compares the result with the answer you expect. With `unittest`, put the tests in a class that inherits `unittest.TestCase`; every method whose name starts with `test` is run, and `self.assertEqual(actual, expected)` fails the test if they differ. `unittest.main()` runs them and writes a report to the error stream: one `.` per passing test, a line `Ran 2 tests`, and `OK`. The exit code is 0 when everything passes.',
      teOk,
      { exit: 0, stderr: 'OK' },
    ),
    explain(
      'Reading a failure: FAIL, ERROR and the line you want',
      'Here `add` subtracts. Tests run in name order. `test_ints` gets `-1` but expected `5`: a `FAIL` (an assertion was false), shown by the letter `F`, and the last line of its block, `AssertionError: -1 != 5`, puts the actual value first. `test_text` crashes inside `add` with a `TypeError`: an `ERROR` (`E`), not a failed check. The summary line says `FAILED (failures=1, errors=1)` and the exit code is 1. Read the block from the bottom: the message, then the line in your test, then the line in the code under test. For lists and text, `assertEqual` also prints a diff: `-` and `+` lines, with a `?` line marking where they differ.',
      teFail,
      { exit: 1, stderr: 'FAILED (failures=1, errors=1)' },
    ),
    explain(
      'Testing exceptions, and floats',
      '`with self.assertRaises(ValueError):` passes when the block raises that exception and fails when it does not, which is how you test the error path. Never compare floats with `assertEqual`: `0.1 + 0.2` is not exactly `0.3`. `assertAlmostEqual` accepts a tiny difference. A good test gives the same answer every run: no clock, no random numbers, no order of a set of strings. Pass such inputs in, as the dates lesson did. This program reports `OK`.',
      teRaises,
      { exit: 0, stderr: 'OK' },
    ),
    explain(
      'setUp, subTest and running tests from code',
      '`setUp` runs before every test method, so each test starts from fresh state. `with self.subTest(n=n):` inside a loop runs one body per value and reports each failure separately, a plain way to repeat a test over many inputs. To run tests from code, build a suite with `unittest.defaultTestLoader.loadTestsFromTestCase(T)` and give it to `unittest.TextTestRunner`; `stream=io.StringIO()` keeps the report quiet, and the result has `testsRun`, `failures` and `wasSuccessful()`. Here `n=3` fails, so the program shows `1 1 False`.',
      teSub,
      '1 1 False',
    ),
    explain(
      'doctest: examples that are also tests',
      'A docstring can hold lines that start with `>>> ` followed by the expected result on the next line. `doctest.testmod()` runs them and compares the printed form. When all pass it is silent and returns a result: `failed` examples and `attempted` ones. A failing example prints what was expected and what was received. Doctests keep documentation honest, but a full test class is better for edge cases. The program shows `TestResults(failed=0, attempted=2)`.',
      teDoc,
      'TestResults(failed=0, attempted=2)',
    ),
    explain(
      'mock.patch: replace a name for a while',
      'Some code is hard to test because it touches the outside world: the file system, the clock, the network. `unittest.mock.patch("os.path.exists", return_value=True)` swaps the named function for a stand-in inside the `with` block and puts the original back afterwards. Patch the name where the code under test looks it up. The program shows `True` and then `False`. `unittest` follows JUnit\'s design; `pytest` (plain `assert`, fixtures, parametrize) feels closer to Jest, but it is not installed in this runner, so only its documentation describes it here.',
      teMock,
      'True\nFalse',
    ),
    watch('Run it, then edit the `return_value` to `False` and the path to a file you know exists in your own environment. The patch decides the answer, not the file system: that is both the power and the danger of mocks.'),
    gotcha(
      'A failing test should be small. When a bug appears in a long run, shrink it: delete inputs and steps until the smallest case still fails. That minimal reproduction becomes a regression test, and fixing it means changing the cause, not the test. A test that depends on the time of day, random numbers or the order of files passes some days and fails others; fix the test\'s inputs first.',
    ),
    recap(
      '`unittest.TestCase` methods named `test...` are run by `unittest.main()`; FAIL is a false assertion, ERROR is a crash; the report goes to stderr and the exit code is 1 on failure.',
      '`assertRaises` tests errors, `assertAlmostEqual` floats, `setUp` gives fresh state and `subTest` repeats a test; `doctest` checks examples in docstrings, `mock.patch` replaces a name temporarily.',
      'Keep tests deterministic and small, and reduce a bug to a minimal reproduction before fixing the cause.',
    ),
  ],
  'py-debugging': [
    guess(
      'A function catches a `ValueError` and raises a `RuntimeError` from it. Which exception is named on the LAST line of the traceback?',
      deChainGuess,
      ['RuntimeError', 'ValueError', 'Both, on one line'],
      0,
      'Python prints the older exception first and the newer one last. The last line is always the exception that ended the program: here `RuntimeError`. The `ValueError` above it is its cause.',
      undefined,
      { error: 'RuntimeError', stderr: 'direct cause' },
    ),
    explainErr(
      'Chained tracebacks: read the last block first',
      'When one exception is raised while another is being handled, Python prints both. `raise X from e` joins them with the line `The above exception was the direct cause of the following exception:`; a plain `raise` inside an `except` block uses `During handling of the above exception, another exception occurred:` instead. The last block is the exception that ended the program. Read its last line first, then follow the blocks upward to the first, which is usually the root cause. `from None` hides the earlier block.',
      deChain,
      'RuntimeError',
      undefined,
      undefined,
      { stderr: 'direct cause' },
    ),
    explain(
      'The traceback module',
      'To keep or show a traceback yourself, use `traceback.format_exc()` inside an `except` block: it returns the text that Python would have printed, as a string, and `traceback.print_exc()` writes it to the error stream. That is useful for logs and for programs that must not stop; `traceback.format_exception_only(e)` gives just the last lines, including any `add_note` notes. The text starts with `Traceback (most recent call last):` and ends with the exception line. The program shows those two lines, `Traceback (most recent call last):` and `ZeroDivisionError: division by zero`.',
      deTb,
      'Traceback (most recent call last):\nZeroDivisionError: division by zero',
    ),
    explain(
      'logging: levels, lazy arguments, exception()',
      'Prefer `logging` to bare print calls for anything you keep: it has levels (`DEBUG`, `INFO`, `WARNING`, `ERROR`, `CRITICAL`) and by default writes to the error stream. A logger shows messages at or above its level; the default is `WARNING`, so `info` stays hidden until `basicConfig(level=...)`, which also sets one handler (where messages go) and a format. Pass values as arguments (`"loaded %d items", 3`): the string is built only if the message is shown. `log.exception(...)` in an `except` block logs at `ERROR` with the traceback. `getLogger(__name__)` gives each module its own logger; libraries never call `basicConfig`, the application does.',
      deLog,
      { stderr: 'INFO:app:loaded 3 items' },
    ),
    explain(
      'warnings: a message that is not an error',
      '`warnings.warn(message, category, stacklevel=2)` tells the caller about a problem such as a deprecated function without stopping the program; `stacklevel=2` points at the caller\'s line instead of the function\'s. By default it prints once per location to the error stream. `warnings.simplefilter("error")` turns every warning into an exception, which is how tests find them. Python itself uses this for `DeprecationWarning`. The program shows `raised use new()`.',
      deWarn,
      'raised use new()',
    ),
    explain(
      'Print debugging with repr and f"{x=}"',
      '`print(x)` hides what you most need to see: a trailing newline, a leading space, whether it is text or a number. `print(repr(x))` shows the value as Python would write it. An f-string with `=` prints the expression and its value: `f"{n=}"` gives `n=7`. The program shows `\'3\'`, `\' 4\'`, `\'5\\n\'` and `\'x\'`, each on its line, then `n=7 n * 2=14`.',
      deRepr,
      "'3'\n' 4'\n'5\\n'\n'x'\nn=7 n * 2=14",
    ),
    explain(
      'pdb, breakpoint() and bisecting a bug',
      '`breakpoint()` stops the program and opens the debugger `pdb` at that line. Its main commands: `n` runs the current line and stops at the next one in this function, `s` steps into a call, `c` continues until the next breakpoint, `p expr` prints a value, `q` quits and aborts the program. An interactive prompt cannot run in this page, so read the transcripts in the Python documentation. `python -X dev` switches on extra run-time checks and warnings, and `faulthandler` prints a traceback when the program crashes hard. Bisecting: halve the input (or the changes) and see which half still fails; repeat until the smallest case remains.',
    ),
    watch('Run the logging example and change `level=logging.INFO` to `logging.DEBUG`: the hidden line appears. Then move the `log.exception` call out of the `except` block and see what the traceback part becomes: without an active exception it has nothing to print.'),
    gotcha(
      'A bare `except:` or `except Exception: pass` hides the traceback you need. If you must catch an error, log it with `log.exception(...)` or re-raise it, so the message and the line survive. The program logs the bad text with `%r`, which keeps its spaces, to the standard output here so you can see it: a `WARNING` line, then `4`.',
      deSnippet,
      "WARNING bad number ' x '\n4",
    ),
    recap(
      'Read a chained traceback from the last block: the final line is the exception that ended the program; `from e` and "During handling" show the earlier ones.',
      '`traceback.format_exc()` keeps the text; `logging` has levels, lazy `%s` arguments and `exception()`; `warnings.warn` reports without stopping.',
      '`repr` and `f"{x=}"` reveal values; `breakpoint()` opens pdb (`n`, `s`, `c`, `p`, `q`); bisect an input to the smallest failing case.',
    ),
  ],
  'py-bug-patterns': [
    guess(
      'The loop removes the 2s from the list while it walks it. What does this program show?',
      L('nums = [1, 2, 2, 3]', 'for n in nums:', '    if n == 2:', '        nums.remove(n)', 'print(nums)'),
      ['[1, 3]', '[1, 2, 3]', 'An error'],
      1,
      'The loop walks by position. After the first 2 is removed, the second 2 moves into the position the loop has just left, and the loop skips it. Never change a list while looping over it.',
      '[1, 2, 3]',
    ),
    explain(
      'Style: PEP 8 and the Zen',
      'PEP 8 is the community style guide: `snake_case` for functions and variables, `CapWords` for classes, imports at the top, lines of at most 79 characters (teams often agree on 99). Beyond layout, it asks for idioms: test emptiness with `if not items:`, not `len(items) == 0`; compare with `None` using `is`; loop with `enumerate` rather than an index; never use a bare `except:`. The Zen of Python (PEP 20) says "Readability counts" and "Errors should never pass silently". The program shows `empty`, `True`, then `1 a` and `2 b`.',
      bpStyle,
      'empty\nTrue\n1 a\n2 b',
    ),
    explain(
      'Do not change a list while looping over it',
      'A `for` loop over a list keeps a position, and `remove` shifts the items behind it, so the loop skips an item. Build a new list with a comprehension, or loop over a copy (`for n in nums[:]`). The first print shows `[1, 2, 3]`, one 2 left behind; the second shows `[1, 3]`.',
      bpIter,
      '[1, 2, 3]\n[1, 3]',
    ),
    explain(
      'Floats, joins and is',
      '`0.1 + 0.2` is `0.30000000000000004`, so `==` between floats is a trap: compare with a small tolerance (`abs(a - b) < 1e-9`) or `math.isclose`. Building a string with `s += part` in a loop can copy the text each time; CPython sometimes hides the cost, but PEP 8 says not to rely on that, so collect the parts in a list and `"".join(parts)` once. Never use `is` on numbers or text: it asks about identity, and equal values may or may not share one object, so `x is "ok"` is wrong and Python warns about it. Write `==`. The program shows `False True`, then `True`, then `abc`.',
      bpFloat,
      'False True\nTrue\nabc',
    ),
    explain(
      'Class attributes are shared',
      'A name assigned in the class body belongs to the class, so every instance reaches the same object. `items = []` in `Cart` makes one list, and `a.items.append("x")` changes it for `b` too. Create per-instance state in `__init__` with `self.items = []`. The program shows `[\'x\']` for the first class and `[]` for the fixed one.',
      bpClass,
      "['x']\n[]",
    ),
    explain(
      'Copies that share, and structures that contain themselves',
      '`copy.copy` copies only the outer container, so the inner lists are still shared and a change through the copy shows in the original. `copy.deepcopy` copies everything below as well. A list that contains itself would send a naive recursive copy round forever, but `deepcopy` keeps a memo of the objects it has already copied, so the copy points at itself and not at the original. The program shows `1 True False`, then `[[0, 1]]`.',
      bpCopy,
      '1 True False\n[[0, 1]]',
    ),
    explain(
      'Unsafe input: eval, SQL strings, pickle',
      '`eval` and `exec` run any code in the text, and `pickle.loads` can too: never give them data you did not write. `ast.literal_eval` reads only Python literals (a huge, deeply nested input can still crash the interpreter). Build SQL with placeholders (`?`), never by pasting text into the query. Do not hand text to a shell (`subprocess` with `shell=True`), check that a path built from user text stays inside its folder, and use `secrets`, not `random`, for tokens. To fill a template from user text use `string.Template`: `substitute` raises `KeyError` for a missing name, `safe_substitute` leaves it. The program shows the parsed list, `refused`, `1`, then `Hello Ada Hello $name`.',
      bpSafe,
      "[1, 2, {'a': 3}]\nrefused\n1\nHello Ada Hello $name",
    ),
    watch('Run it and change the pasted SQL string to a normal name such as `"Bo"`. The count stays 1 either way: the placeholder inserts whatever you give as one value, so the clever text never becomes SQL.'),
    gotcha(
      'The name after `as` in `except ... as err` is deleted when the block ends, so `err` is gone afterwards (the program shows `False`). A `return` inside `finally` replaces the real result and swallows exceptions; Python 3.14 (PEP 765) now warns about `return`, `break` or `continue` that leave a `finally` block. Keep `finally` for clean-up only.',
      bpGot,
      'False',
    ),
    recap(
      'Write PEP 8 style: `is None`, `if not items`, `enumerate`, no bare `except`. Do not change a list while looping over it; compare floats with a tolerance; join strings once.',
      'Class attributes are shared by all instances; make per-instance state in `__init__`. Never use `is` on numbers or text.',
      'Never `eval`, `pickle.loads`, a shell or pasted SQL with untrusted data; use `literal_eval`, placeholders, `secrets` and `Template` (Python 3.14 t-strings hand the pieces to a function that can escape them).',
    ),
  ],
  'py-parsers-cli': [
    guess(
      'A tiny calculator keeps numbers on a stack and adds the top two when it sees `+`. What does this program show?',
      pcGuess,
      ['[5]', "[2, 3, '+']", '[2, 5]'],
      0,
      'The numbers 2 and 3 are pushed. `+` pops both, adds them and pushes 5. The stack ends as `[5]`.',
      '[5]',
    ),
    explain(
      'A tokenizer with a cursor',
      'A parser starts by cutting text into tokens: numbers, operators, names. A cursor tokenizer keeps an index `i` into the text. At each step it looks at `text[i]`: a digit starts a number, so a second index `j` runs to the end of the digits; a space is skipped; anything else is a one-character operator. Then `i` jumps to `j`. The check `j < len(text)` comes first so the loop stops at the end of the text instead of reading past it. The program shows `[12, \'+\', 3, \'*\', 4]`.',
      pcCursor,
      "[12, '+', 3, '*', 4]",
    ),
    explain(
      'A tokenizer with a regular expression',
      'The same job in a few lines: the pattern `\\s*(?:(\\d+)|(.))` skips white space, then matches either a run of digits (group 1) or any one character (group 2). `findall` with two groups returns pairs; exactly one of the two is non-empty, so `int(num) if num else op` picks the token. This version is shorter and harder to get off by one, but you must order the alternatives carefully (longest first). The program shows the same list as before.',
      pcRegex,
      "[12, '+', 3, '*', 4]",
    ),
    explain(
      'Recursive descent: one function per precedence level',
      'A parser turns tokens into a result by following the grammar. In recursive descent, each level of precedence is a function that calls the next tighter level. `term` handles `*` and calls nothing tighter; the outer code handles `+` and calls `term` for each operand. Because `*` is handled deeper, it binds tighter: `2 + 3 * 4` becomes `2 + (3 * 4)`. Each function consumes tokens with `pop(0)`; a loop reads the next token only if one is left. The program shows `14`.',
      pcParse,
      '14',
    ),
    explain(
      'An AST of dataclasses, walked with match',
      'Instead of computing while parsing, build a tree (an AST, abstract syntax tree) of small classes: `Num(2)` and `Add(left, right)`. A function that walks the tree is simple with `match`: `case Num(value=v)` recognises a number, `case Add(l, r)` recognises an addition, whose parts are bound by position (a `@dataclass` supplies the order). The function calls itself on each side. The tree here is `2 + (3 + 4)`. The program shows `9`.',
      pcAst,
      '9',
    ),
    explain(
      'A stack machine and a dispatch table',
      'A stack machine runs a flat program: a number is pushed; an operator pops its operands, computes and pushes the result. Note the pop order: the second operand is popped first (`b`), then the first (`a`). A dispatch table, here the dictionary `OPS`, maps each operator to a function so the loop needs no chain of `if` tests; adding an operator means adding one entry. The program is `2 3 4 * +` and shows `[14]`.',
      pcStack,
      '[14]',
    ),
    explain(
      'Command-line programs with argparse',
      'The words after the program name arrive in `sys.argv`. `argparse` turns them into named values: `add_argument("names", nargs="+")` takes one or more positional words; `--times` with `type=int` converts the text to a number; `action="store_true"` makes `-v` a flag that is `True` when given. `parse_args()` reads `sys.argv`; `parse_args(list)` takes a list, which suits tests. `add_subparsers()` builds commands like `git commit`, and a mutually exclusive group allows only one of several options. Here the arguments are `ab c --times 2 -v`: the program shows `abab`, `cc` and `done`. A real script ends with `if __name__ == "__main__": sys.exit(main())`, so the return value becomes the exit code.',
      pcArgs,
      { args: ['ab', 'c', '--times', '2', '-v'], output: 'abab\ncc\ndone' },
    ),
    watch('Run the arguments example with `--times 3` and no `-v`. The flag is `False` when it is absent, so the last line is not printed; the repeats triple. Parse errors never reach your code.'),
    gotcha(
      'When the command line is wrong, argparse prints a usage message and an error to the error stream and exits with code 2, without running the rest of your program. Here `--times x` fails the `type=int` conversion: the message ends `invalid int value: \'x\'`. `--help` also prints and exits (with code 0). Inside a test, catch `SystemExit` to see the code. Coming from Node: `sys.argv[0]` is the script, where `process.argv[1]` is.',
      pcErr,
      { exit: 2, stderr: "invalid int value: 'x'" },
    ),
    recap(
      'A tokenizer cuts text into tokens with a cursor or a regex; check the end of input before you read a character.',
      'Recursive descent has one function per precedence level, the tighter one called deeper. An AST of dataclasses is walked with `match`; a stack machine pops operands in reverse order; a dispatch table replaces an `if` chain.',
      '`argparse` builds options from `sys.argv`, converts with `type=`, and exits with code 2 on a usage error.',
    ),
  ],
};
