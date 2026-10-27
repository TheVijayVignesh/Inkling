// Python Chapter 5 · Real programs and craft: the checks (WP-PY-456). unittest runs in process; predict-output programs use a quiet stream.
import { L, F, po, mcq, multi, sa, fb, fix } from '../lib.mjs';
import * as S from '../steps/ch5.mjs';

const { teSnippet, deSnippet, bpSnippet, pcSnippet } = S;
const entries = [];
export default entries;

// ------------------------------------------------------------ py-testing
entries.push({
  concept: 'py-testing',
  lesson: {
    mentalModel:
      'A test calls code and compares the result with the expected answer. unittest runs the methods named test... of a TestCase class; a FAIL is a false assertion, an ERROR is a crash, and the report goes to stderr with exit code 1 on failure. assertRaises tests error paths, assertAlmostEqual floats, setUp and subTest give fresh state and repeat a test, doctest checks examples in docstrings, and mock.patch replaces a name temporarily. Keep tests deterministic and small, and shrink a bug to a minimal reproduction before fixing its cause.',
    snippet: teSnippet,
    gotcha: 'A test that depends on the clock, random numbers or file order passes some days and fails others. And fix the cause the failing test shows, never the test itself to make it pass.',
  },
  questions: [
    po('a', 1, 'This program runs two tests with a quiet report and prints counts. What does it print?', L('import io', 'import unittest', 'class T(unittest.TestCase):', '    def test_a(self):', '        self.assertEqual(1 + 1, 2)', '    def test_b(self):', '        self.assertEqual(2 * 2, 5)', 'suite = unittest.defaultTestLoader.loadTestsFromTestCase(T)', 'r = unittest.TextTestRunner(stream=io.StringIO()).run(suite)', 'print(r.testsRun, len(r.failures), r.wasSuccessful())'), ['One test fails an assertion.']),
    mcq(
      'b',
      1,
      'Which method of a TestCase does `unittest` run on its own?',
      ['check_sum', 'sum_test', 'run_sum', 'test_sum'],
      3,
      ['The loader looks at the beginning of the name.'],
      { checks: [{ code: L('import io', 'import unittest', 'class T(unittest.TestCase):', '    def check_sum(self):', '        pass', '    def test_sum(self):', '        pass', 'suite = unittest.defaultTestLoader.loadTestsFromTestCase(T)', 'print(unittest.TextTestRunner(stream=io.StringIO()).run(suite).testsRun)'), output: '1' }] },
    ),
    po('c', 2, 'The setUp method runs again before every test method. What does this program print?', L('import io', 'import unittest', 'class T(unittest.TestCase):', '    def setUp(self):', '        self.log = []', '    def test_a(self):', "        self.log.append('a')", "        self.assertEqual(self.log, ['a'])", '    def test_b(self):', "        self.log.append('b')", "        self.assertEqual(self.log, ['b'])", 'suite = unittest.defaultTestLoader.loadTestsFromTestCase(T)', 'r = unittest.TextTestRunner(stream=io.StringIO()).run(suite)', 'print(r.testsRun, r.wasSuccessful())'), ['Each test method starts with a new self.log.']),
    po('d', 2, 'Assignments in a doctest count as examples. What does this program print?', L('import doctest', 'def inc(n):', '    """', '    >>> x = inc(1)', '    >>> x', '    2', '    >>> inc(x) + 1', '    4', '    """', '    return n + 1', 'print(doctest.testmod())'), ['Count the lines that start with the prompt.']),
    mcq(
      'e',
      3,
      'Inside `with mock.patch("os.path.exists", return_value=True):` a test calls `os.path.exists("/nowhere")`. What does the call give inside the block and after it?',
      ['True inside, False after', 'False both inside and after', 'True both inside and after', 'An error inside, False after'],
      0,
      ['The patch is undone when the block ends.'],
      { checks: [{ code: L('from unittest import mock', 'import os.path', "with mock.patch('os.path.exists', return_value=True):", "    print(os.path.exists('/nowhere'))", "print(os.path.exists('/nowhere'))"), output: 'True\nFalse' }] },
    ),
    fix('f', 3, 'These checks should end by printing `ok`, but the last one crashes. Which line holds the cause?', L('def average(nums):', '    return sum(nums) / len(nums)', '', 'assert average([2, 4]) == 3', 'assert average([]) == 0', "print('ok')"), [2], { line: 2, text: '    return sum(nums) / len(nums) if nums else 0' }, 'ok', ['The crash is reported in the test line, but the cause is in the function.']),
    fb('g', 4, 'Fill in the blank so that the test passes: it checks that the block raises KeyError.', L('import io', 'import unittest', 'class T(unittest.TestCase):', '    def test_x(self):', '        with self.___(KeyError):', "            {}['a']", 'suite = unittest.defaultTestLoader.loadTestsFromTestCase(T)', 'print(unittest.TextTestRunner(stream=io.StringIO()).run(suite).wasSuccessful())'), [['assertRaises']], 'True', ['The method name starts with assert.']),
    po('h', 4, 'A failed assertEqual on text prints a diff. What does this program print?', L('import io', 'import unittest', 'class T(unittest.TestCase):', '    def test_name(self):', "        self.assertEqual('cat', 'cut')", 'suite = unittest.defaultTestLoader.loadTestsFromTestCase(T)', 'r = unittest.TextTestRunner(stream=io.StringIO()).run(suite)', 'print(r.failures[0][1].strip().splitlines()[-4:])'), ['The diff shows the expected line, then the actual line, each followed by a line of marks.']),
  ],
});

// ------------------------------------------------------------ py-debugging
entries.push({
  concept: 'py-debugging',
  lesson: {
    mentalModel:
      'Read a chained traceback from the last block: its final line is the exception that ended the program, and raise X from e or "During handling of the above exception" introduce the earlier ones. traceback.format_exc() keeps the text, logging has levels, lazy %s arguments and exception(), and warnings.warn reports a problem without stopping. repr and f"{x=}" reveal values, breakpoint() opens pdb, and bisecting an input finds the smallest failing case.',
    snippet: deSnippet,
    gotcha: 'A bare except or except Exception: pass throws the traceback away. Log it with log.exception or re-raise, and never debug with print(x) alone: print(repr(x)) shows spaces, newlines and types.',
  },
  questions: [
    po('a', 1, 'repr shows hidden detail and f"{x=}" labels the value. What does this program print?', L("x = 'a b'", "print(f'{x=}', repr(x), x)"), ['repr adds quotes; the = form prints the name and the repr.']),
    mcq(
      'b',
      2,
      'Inside an `except ZeroDivisionError:` block the code raises `KeyError("k")` without `from`. What line separates the two tracebacks?',
      ['The above exception was the direct cause of the following exception:', 'During handling of the above exception, another exception occurred:', 'Caused by the following exception:', 'There is no separator: only the KeyError is shown'],
      1,
      ['"Direct cause" belongs to raise ... from.'],
      { checks: [{ code: L('try:', '    1 / 0', 'except ZeroDivisionError:', "    raise KeyError('k')"), error: 'KeyError', stderr: 'During handling of the above exception, another exception occurred' }] },
    ),
    sa('c', 2, 'Which method of a logger writes a message at ERROR level and adds the current traceback? Give its name.', ['exception', 'logger.exception', 'log.exception'], 'text', ['Use it inside an except block.'], { checks: [{ code: L('import logging', 'print(logging.Logger.exception.__name__)'), output: 'exception' }] }),
    po('d', 2, 'The root logger shows WARNING and above by default. What does this program print?', L('import io', 'import logging', 'stream = io.StringIO()', "logging.basicConfig(stream=stream, level=logging.WARNING, format='%(levelname)s %(message)s')", "logging.info('hidden %s', 1)", "logging.warning('shown %s', 2)", 'print(stream.getvalue().strip())'), ['info is below the level.']),
    fix('e', 3, 'This program should print `KeyError \'a\'`, but it prints only the type. Which line is wrong?', L('try:', "    {}['a']", 'except KeyError as e:', '    print(type(e).__name__)'), [4], { line: 4, text: '    print(type(e).__name__, e)' }, "KeyError 'a'", ['The exception object holds the missing key; print it too.']),
    multi(
      'f',
      4,
      'Which statements about `breakpoint()` and the debugger `pdb` are true?',
      ['`breakpoint()` drops you into the debugger at that line by default', 'In pdb, `n` runs the current line and stops at the next line of the same function', 'In pdb, `c` quits the debugger and aborts the program', 'In pdb, `p expr` evaluates the expression and prints its value', 'pdb works in this page because the runner has a terminal'],
      [0, 1, 3],
      ['`q` is the command that aborts; `c` continues.'],
      { docs: 'https://docs.python.org/3/library/pdb.html', claim: 'Continue execution until the next line in the current function is reached or it returns.' },
    ),
    sa(
      'g',
      4,
      'Read this traceback. In which function was the root cause, the first exception, raised? Give the function name.\n```python\nTraceback (most recent call last):\n  File "main.py", line 5, in <module>\n    port(\'x\')\n    ~~~~^^^^^\n  File "main.py", line 2, in port\n    return int(t)\nValueError: invalid literal for int() with base 10: \'x\'\n\nThe above exception was the direct cause of the following exception:\n\nTraceback (most recent call last):\n  File "main.py", line 7, in <module>\n    raise RuntimeError(\'bad port\') from e\nRuntimeError: bad port\n```',
      ['port'],
      'text',
      ['The first block is the older exception; the name after "in" on its last File line is the function.'],
      { checks: [{ code: L('def port(t):', '    return int(t)', '', 'try:', "    port('x')", 'except ValueError as e:', "    raise RuntimeError('bad port') from e"), error: 'RuntimeError', stderr: 'in port' }, { code: L('import traceback', 'def port(t):', '    return int(t)', 'try:', "    port('x')", 'except ValueError as e:', '    print(traceback.extract_tb(e.__traceback__)[-1].name)'), output: 'port' }] },
    ),
    po('h', 4, 'A note is added to an exception on its way up. What does this program print?', L('import traceback', 'try:', '    try:', "        raise ValueError('bad port')", '    except ValueError as e:', "        e.add_note('in config.ini')", '        raise', 'except ValueError as e:', '    print(traceback.format_exception_only(e))'), ['format_exception_only returns the exception line and then each note, one string per line.']),
  ],
});

// ------------------------------------------------------------ py-bug-patterns
entries.push({
  concept: 'py-bug-patterns',
  lesson: {
    mentalModel:
      'Write in PEP 8 style: is None, if not items, enumerate, no bare except. The classic traps: changing a list while looping over it, comparing floats with ==, building a string with += in a loop (join instead), using is on numbers or text, a class attribute that every instance shares, and a structure that contains itself (deepcopy keeps a memo). Never give eval, pickle.loads or pasted SQL untrusted data; use ast.literal_eval, query placeholders and string.Template. Keep finally for clean-up.',
    snippet: bpSnippet,
    gotcha: 'Float == fails (0.1 + 0.2 != 0.3), and is on numbers or text asks about identity, not value. Compare floats with a tolerance and values with ==.',
  },
  questions: [
    fix('a', 1, 'This program should print `[3, 5]` but prints `[3, 0, 5]`: it changes the list while looping over it. Which line is wrong?', L('scores = [3, 0, 0, 5]', 'for s in scores:', '    if s == 0:', '        scores.remove(s)', 'print(scores)'), [2], { line: 2, text: 'for s in scores[:]:' }, '[3, 5]', ['Loop over a copy of the list.']),
    mcq(
      'b',
      1,
      'Which condition follows PEP 8 for testing whether `x` holds `None`?',
      ['x == None', 'x is None', 'x === None', 'not x'],
      1,
      ['None is a single object.'],
      { checks: [{ code: L('x = None', 'print(x is None)', 'y = 0', 'print(not y, y is None)'), output: 'True\nTrue False' }] },
    ),
    fix('c', 2, 'This program should print `equal`, but `0.1 * 3` is not exactly `0.3`. Which line is wrong?', L('total = 0.1 * 3', 'if total == 0.3:', "    print('equal')", 'else:', "    print('different')"), [2], { line: 2, text: 'if abs(total - 0.3) < 1e-9:' }, 'equal', ['Compare floats with a tolerance.']),
    mcq(
      'd',
      2,
      'A program joins 100,000 small pieces of text into one long string. Which approach does PEP 8 recommend?',
      ['text += piece inside a loop', 'text = text + piece inside a loop', 'Collect the pieces in a list, then call "".join on it', 'Call str on the list of pieces'],
      2,
      ['PEP 8 says not to rely on a CPython optimisation for repeated concatenation.'],
      { checks: [{ code: L("parts = ['a', 'b']", "print(''.join(parts), str(parts))"), output: "ab ['a', 'b']" }] },
    ),
    fix('e', 3, 'Each team should have its own member list, so this should print `[]`. It prints `[\'Ann\']`. Which line is wrong?', L('class Team:', '    members = []', '    def __init__(self):', '        self.members = Team.members', '    def add(self, who):', '        self.members.append(who)', 'a, b = Team(), Team()', "a.add('Ann')", 'print(b.members)'), [4], { line: 4, text: '        self.members = []' }, '[]', ['Each instance needs a new list.']),
    po('f', 3, 'A list is made to contain itself, then copied two ways. What does this program print?', L('import copy', 'a = [1]', 'a.append(a)', 'b = copy.deepcopy(a)', 'rows = [[0], [0]]', 'c = copy.copy(rows)', 'c[0].append(5)', 'print(len(b), b[1] is b, rows)'), ['deepcopy remembers what it has copied; copy copies only the outer list.']),
    multi(
      'g',
      4,
      'Which of these are safe ways to handle text that comes from a user?',
      ['Pass it to sqlite3 as a `?` placeholder value', 'Paste it into an SQL string with an f-string', 'Read a literal from it with `ast.literal_eval`', 'Call `pickle.loads` on bytes a stranger sent', 'Call `eval` on it', 'Open a file whose path is built from the text, without checking where it points'],
      [0, 2],
      ['Which of these treat the input as data, and which run it?'],
      { checks: [{ code: L('import sqlite3', "db = sqlite3.connect(':memory:')", "db.execute('create table u (name text)')", "db.execute('insert into u values (?)', (\"x'; drop table u; --\",))", "print(db.execute('select count(*) from u').fetchone()[0])"), output: '1' }] },
    ),
    fix('h', 4, 'This program should print `ready`. It prints `waiting`, because the text is built at run time. Which line is wrong?', L("status = ''.join(['o', 'k'])", "if status is 'ok':", "    print('ready')", 'else:', "    print('waiting')"), [2], { line: 2, text: "if status == 'ok':" }, 'ready', ['is asks for the same object; == asks for the same value.'], { allowWarnings: true }),
  ],
});

// ------------------------------------------------------------ py-parsers-cli
entries.push({
  concept: 'py-parsers-cli',
  lesson: {
    mentalModel:
      'A tokenizer cuts text into tokens with a cursor or a regex, and checks the end of the input before it reads a character. Recursive descent has one function per precedence level, the tighter level called deeper, so * binds tighter than +. An AST of dataclasses is walked with match, a stack machine pops its operands in reverse order, and a dispatch table replaces a chain of if tests. argparse turns sys.argv into values, converts with type=, and exits with code 2 on a usage error.',
    snippet: pcSnippet,
    gotcha: 'Off-by-one errors live at the end of the input: test j < len(text) before text[j], and remember that a slice stops before its end index. And an argparse option without type=int gives text, not a number.',
  },
  questions: [
    po('a', 1, 'A cursor walks letters. What does this program print?', L("text = 'ab12'", 'i = 0', 'while i < len(text) and text[i].isalpha():', '    i += 1', 'print(i, text[:i], text[i:])'), ['The cursor stops at the first character that is not a letter.']),
    mcq(
      'b',
      1,
      'A tokenizer loop is written `while j < len(text) and text[j].isdigit():`. Why is the length tested first?',
      ['So that text[j] is never read past the end, which would raise IndexError', 'Because and always evaluates its right side first', 'To make the loop run faster on short text', 'Because isdigit needs an integer'],
      0,
      ['and stops as soon as the left side is false.'],
      { checks: [{ code: L("text = '12'", 'j = 2', 'try:', '    text[j].isdigit() and j < len(text)', 'except IndexError:', "    print('IndexError')"), output: 'IndexError' }] },
    ),
    po('c', 2, 'One regex tokenizes names, numbers and single symbols. What does this program print?', L('import re', "print(re.findall(r'[A-Za-z_]\\w*|\\d+|\\S', 'x1 = 42+y'))"), ['The alternatives are tried in order at each position.']),
    sa('d', 2, 'What exit code does argparse use when the command line is wrong? Give the number.', ['2'], 'number', ['The usage error is raised as SystemExit.'], { checks: [{ code: L('import argparse', 'p = argparse.ArgumentParser()', 'try:', "    p.parse_args(['--x'])", 'except SystemExit as e:', '    print(e.code)'), output: '2', stderr: 'unrecognized arguments' }] }),
    po('e', 3, 'A stack machine for subtraction. What does this program print?', L('def rpn(tokens):', '    st = []', '    for t in tokens:', "        if t == '-':", '            b, a = st.pop(), st.pop()', '            st.append(a - b)', '        else:', '            st.append(int(t))', '    return st[-1]', '', "print(rpn('9 4 -'.split()), rpn('1 2 3 - -'.split()))"), ['The operand popped first is the right-hand one.']),
    fix('f', 3, 'This should print `42`, but it fails at the end of the text. Which line is wrong?', L('def read_number(text, i):', '    j = i', '    while j <= len(text) and text[j].isdigit():', '        j += 1', '    return int(text[i:j])', '', "print(read_number('x42', 1))"), [3], { line: 3, text: '    while j < len(text) and text[j].isdigit():' }, '42', ['The last valid index is one less than the length.']),
    fix('g', 4, 'This should print `4`, but the option arrives as text. Which line is wrong?', L('import argparse', 'p = argparse.ArgumentParser()', "p.add_argument('--n', default=1)", "args = p.parse_args(['--n', '3'])", 'print(args.n + 1)'), [3, 5], { line: 3, text: "p.add_argument('--n', type=int, default=1)" }, '4', ['Which argument converts the text?']),
    fb('h', 4, 'Fill in the blank so that `-v` is a flag that is `True` when given.', L('import argparse', 'p = argparse.ArgumentParser()', "p.add_argument('-v', ___='store_true')", "print(p.parse_args(['-v']).v)"), [['action']], 'True', ['One argument says what to do with the option.']),
  ],
});
