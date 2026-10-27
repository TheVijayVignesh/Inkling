// Python Chapter 3 · Iteration, errors and matching: the checks (WP-PY-23). predict_output keys are filled by the build from a real
// Pyodide run (src/keys.json); mcq / multi_select / short_answer keys are tied to run programs wherever the runner can show them.
// Exceptions: a predict key is stdout only; a check about an exception asks for its type. 3.11+ features (except*) appear only
// in a reading-based check that says so.
import { po, mcq, multi, sa, fb, fix } from '../lib.mjs';
import * as S from '../steps/ch3.mjs';

const { c, iterSnippet, genSnippet, itoolsSnippet, ctxSnippet, excSnippet, designSnippet, matchSnippet } = S;
// Blank lines left out so a check prompt stays within 14 lines.
const tight = (code) => c(code).replace(/\n\n/g, '\n');

export default [
  // ------------------------------------------------------------ py-iterators
  {
    concept: 'py-iterators',
    lesson: {
      mentalModel:
        'An iterable has __iter__, which returns an iterator; an iterator has __next__, ends with StopIteration, and its __iter__ returns itself. A for loop calls iter() once and next() until StopIteration. zip, map, filter, generators and files are one-shot iterators: a second pass finds nothing, while a list gives a fresh iterator each time. next(it, default) avoids the error at the end and iter(f, stop) repeats a call until the stop value.',
      snippet: iterSnippet,
      gotcha: 'An iterator object is true by default, even when it is empty, so if it: is no test for "found something". Make a list first or use next(it, None).',
    },
    questions: [
      po('a', 1, 'An iterator remembers where it is. What does this program show?', c(`
it = iter(['x', 'y', 'z'])
print(next(it))
print(list(it))
print(list(it))
`), ['list(it) uses up whatever is left.']),
      mcq(
        'b',
        2,
        'Which of these can be looped over twice, giving all the items both times?',
        ['map(str, [1, 2])', 'A list', 'zip("ab", "cd")', 'iter([1, 2])'],
        1,
        ['Which ones are iterators, and which make a new iterator each time they are looped over?'],
        {
          checks: [
            { code: 'm = map(str, [1, 2])\nprint(len(list(m)), len(list(m)))', output: '2 0' },
            { code: 'x = [1, 2]\nprint(len(list(x)), len(list(x)))', output: '2 2' },
            { code: 'z = zip("ab", "cd")\nprint(len(list(z)), len(list(z)))', output: '2 0' },
            { code: 'i = iter([1, 2])\nprint(len(list(i)), len(list(i)))', output: '2 0' },
          ],
        },
      ),
      po('c', 2, 'A `for` loop continues from where the iterator is. What does this program show?', c(`
nums = [1, 2, 3, 4]
it = iter(nums)
next(it)
for x in it:
    print(x)
    if x == 3:
        break
print(next(it))
`), ['The loop and the later next share the one iterator.']),
      sa(
        'd',
        2,
        'What exception type does `next()` raise when an iterator has no items left and no default was given?',
        ['StopIteration'],
        'text',
        ['A for loop uses it to know when to stop.'],
        { checks: [{ code: 'it = iter([])\ntry:\n    next(it)\nexcept Exception as e:\n    print(type(e).__name__)', output: 'StopIteration' }] },
      ),
      fix(
        'e',
        3,
        'This should show `(15, 9)`, but `max` complains that it got nothing. Which line is wrong?',
        c(`
def stats(numbers):
    numbers = map(int, numbers)
    return sum(numbers), max(numbers)

print(stats(['4', '9', '2']))
`),
        [2],
        { line: 2, text: '    numbers = list(map(int, numbers))' },
        '(15, 9)',
        ['sum reads the whole map. What is left for max?'],
      ),
      po('f', 4, 'Two names read from one iterator. What does this program show?', c(`
it = iter(range(6))
pairs = list(zip(it, it))
print(pairs)
print(next(it, 'end'))
`), ['zip asks its first argument for an item, then its second, round and round.']),
      po('g', 4, 'With two arguments, `iter` calls the function again and again. What does this program show?', c(`
stack = [1, 0, 2, 3]
print(list(iter(stack.pop, 0)), stack)
`), ['Each call of stack.pop() removes the last item. The stop value is removed too, but not given out.']),
      po('h', 4, 'A container can make a fresh iterator each time; an iterator hands itself back. What does this program show?', tight(`
class Bag:
    def __init__(self, *items):
        self.items = items
    def __iter__(self):
        return iter(self.items)

class Once:
    def __init__(self, *items):
        self.it = iter(items)
    def __iter__(self):
        return self.it

a, b = Bag(1, 2), Once(1, 2)
print(list(a), list(a), list(b), list(b))
`), ['`list(x)` calls `iter(x)`. Which class returns a new iterator on each call?']),
    ],
  },
  // ------------------------------------------------------------ py-generators
  {
    concept: 'py-generators',
    lesson: {
      mentalModel:
        'A function with yield is a generator function: calling it returns a generator and runs none of the body; each next() runs to the next yield and freezes. Generators are lazy, one-shot and use constant memory; a generator expression is a comprehension in parentheses. yield from delegates to another iterable and returns its return value, send() pushes a value into a paused yield, close() stops it, and a StopIteration escaping a generator becomes RuntimeError.',
      snippet: genSnippet,
      gotcha: 'Raising StopIteration inside a generator becomes RuntimeError (PEP 479). End a generator by returning.',
    },
    questions: [
      po('a', 1, 'The body runs only when a value is requested. What does this program show?', c(`
def trio():
    print('one')
    yield 1
    print('two')
    yield 2

g = trio()
print('ready')
print(next(g))
`), ['Nothing in the body runs until the first next().']),
      mcq(
        'b',
        2,
        'What does calling a generator function, such as `g = trio()`, do?',
        ['Runs the body up to the first yield', 'Runs the whole body and stores the yielded values in a list', 'Raises an error until next() is used', 'Returns a generator object without running any of the body'],
        3,
        ['Where do the prints in the body appear if you only call the function?'],
        { checks: [{ code: 'def g():\n    print("ran")\n    yield 1\n\nx = g()\nprint(type(x).__name__)', output: 'generator' }] },
      ),
      po('c', 2, 'A generator expression is used up by its first loop. What does this program show?', c(`
evens = (n for n in range(10) if n % 2 == 0)
print(sum(evens))
print(sum(evens))
print(list(evens))
`), ['What is left in the generator after the first sum?']),
      sa(
        'd',
        2,
        'Which keyword turns an ordinary function into a generator function?',
        ['yield'],
        'text',
        ['It hands a value out and pauses the function.'],
        { checks: [{ code: 'def f():\n    yield 1\n\nprint(type(f()).__name__)', output: 'generator' }, { code: 'print("yield")', output: 'yield' }] },
      ),
      fb(
        'e',
        3,
        'Fill the blank so the generator hands out every item of every row. The program should show `[1, 2, 3]`.',
        c(`
def flatten(rows):
    for row in rows:
        ___ row

print(list(flatten([[1, 2], [3]])))
`),
        [['yield from']],
        '[1, 2, 3]',
        ['Two words: one that hands values out, one that delegates to an iterable.'],
      ),
      fix(
        'f',
        3,
        'This should show `[0, 2, 4, 6]`, but it raises an error. Which line is wrong?',
        c(`
def evens(limit):
    for n in range(limit):
        if n % 2 == 0:
            return n

print(list(evens(7)))
`),
        [4],
        { line: 4, text: '            yield n' },
        '[0, 2, 4, 6]',
        ['return ends the function at the first even number. What hands values out one by one?'],
      ),
      po('g', 4, 'A value sent in becomes the result of the paused `yield`. What does this program show?', c(`
def gen():
    print('a')
    x = yield 1
    print('got', x)
    y = yield 2
    print('got', y)

g = gen()
print(next(g))
print(g.send('p'))
`), ['send resumes the function and makes the yield expression equal to the value.']),
      mcq(
        'h',
        4,
        'What happens when this program runs?\n```python\ndef pairs(items):\n    it = iter(items)\n    while True:\n        yield next(it), next(it)\n\nprint(list(pairs([1, 2, 3, 4])))\n```',
        [
          'It shows `[(1, 2), (3, 4)]`',
          'It shows `[(1, 2), (3, 4), (None, None)]`',
          'It ends with an uncaught `StopIteration`',
          'It ends with an uncaught `RuntimeError`',
        ],
        3,
        ['After the second pair, `next(it)` runs out. What happens to a StopIteration that escapes the body of a generator?'],
        { checks: [{ code: c(`
def pairs(items):
    it = iter(items)
    while True:
        yield next(it), next(it)

print(list(pairs([1, 2, 3, 4])))
`), error: 'RuntimeError' }] },
      ),
    ],
  },
  // ------------------------------------------------------------ py-itertools-functools
  {
    concept: 'py-itertools-functools',
    lesson: {
      mentalModel:
        'itertools gives lazy building blocks: chain, islice, count, accumulate, product, pairwise and batched (3.12). groupby groups only neighbouring equal keys, so sort by the same key first. functools.reduce folds a sequence, lru_cache and cache remember the results of a pure function by its hashable arguments, cached_property computes once per object. Sort by several fields with a tuple key and compare versions as tuples of numbers, not as text.',
      snippet: itoolsSnippet,
      gotcha: 'Strings sort character by character, so "1.10" comes before "1.2". Compare versions as tuples of integers.',
    },
    questions: [
      po('a', 1, 'A lazy counter is shared by the slice and by `next`. What does this program show?', c(`
from itertools import count, islice

evens = count(0, 2)
print(list(islice(evens, 3)), next(evens))
`), ['islice takes its three items from the counter; next continues from there.']),
      mcq(
        'b',
        2,
        'What groups does `groupby(["a", "b", "a"], key=lambda s: s)` produce?',
        ['Three groups: a, b and a', 'Two groups: a with two items and b', 'One group holding all three items', 'An error, because the input is not sorted'],
        0,
        ['groupby starts a new group whenever the key changes from the one before.'],
        { checks: [{ code: 'from itertools import groupby\n\nprint([k for k, g in groupby(["a", "b", "a"], key=lambda s: s)])', output: "['a', 'b', 'a']" }] },
      ),
      po('c', 2, 'Running totals and neighbours. What does this program show?', c(`
from itertools import accumulate, pairwise

nums = [2, 5, 1]
print(list(accumulate(nums)))
print(list(pairwise(nums)))
print(list(accumulate(nums, initial=10)))
`), ['initial= puts a starting value first.']),
      fb(
        'd',
        3,
        'Fill the blanks to add up the numbers starting from 10. The program should show 16.',
        c(`
from functools import ___

print(___(lambda a, b: a + b, [1, 2, 3], 10))
`),
        [['reduce'], ['reduce']],
        '16',
        ['The function folds a sequence into one value.'],
      ),
      sa(
        'e',
        3,
        'Which `functools` decorator remembers the results of a function by its arguments? Give the name of the classic one (with a size limit by default).',
        ['lru_cache', 'functools.lru_cache', '@lru_cache', '@functools.lru_cache'],
        'text',
        ['LRU stands for least recently used.'],
        { checks: [{ code: 'from functools import lru_cache\n\n@lru_cache\ndef sq(n):\n    return n * n\n\nsq(2)\nsq(2)\nprint(sq.cache_info().hits)', output: '1' }, { code: 'print("lru_cache")', output: 'lru_cache' }] },
      ),
      fix(
        'f',
        3,
        'This should count the words per first letter, showing `f 2` and then `p 3`. It shows five lines instead. Which line is wrong?',
        c(`
from itertools import groupby

words = ['pear', 'fig', 'peach', 'fan', 'plum']
for letter, group in groupby(words, key=lambda w: w[0]):
    print(letter, len(list(group)))
`),
        [3, 4],
        { line: 4, text: 'for letter, group in groupby(sorted(words), key=lambda w: w[0]):' },
        'f 2\np 3',
        ['groupby only joins neighbours. How can you make equal first letters neighbours?'],
      ),
      po('g', 4, 'Results are remembered by argument. What does this program show?', c(`
from functools import lru_cache

calls = []

@lru_cache(maxsize=None)
def sq(n):
    calls.append(n)
    return n * n

print(sq(3), sq(3), sq(4), calls)
print(sq.cache_info().hits)
`), ['Which calls reach the function body?']),
      po('h', 4, 'Tuple keys sort by several fields, and tuples of numbers compare numerically. What does this program show?', c(`
rows = [('b', 2), ('a', 2), ('c', 10), ('d', 9)]
print(sorted(rows, key=lambda r: (-r[1], r[0])))
tags = ['v1.10', 'v1.9', 'v1.2']
print(max(tags), max(tags, key=lambda t: tuple(map(int, t[1:].split('.')))))
`), ['The minus sign puts the larger number first; ties fall back to the letter. `max` on plain text compares character by character.']),
    ],
  },
  // ------------------------------------------------------------ py-context-managers
  {
    concept: 'py-context-managers',
    lesson: {
      mentalModel:
        'with runs __enter__, your block, then __exit__, however the block ends; as receives what __enter__ returned. __exit__ gets the exception details, or three Nones, and a true return value swallows the exception. Managers exit in reverse order. @contextmanager builds one from a generator with a single yield (wrap it in try/finally); suppress, ExitStack and open() are ready made. Use with, not __del__, for cleanup.',
      snippet: ctxSnippet,
      gotcha: 'An __exit__ that returns True swallows every exception. Return a true value only for the errors you mean to handle.',
    },
    questions: [
      po('a', 1, 'Entering is in order; leaving is in reverse; `as` gets what `__enter__` returns. What does this program show?', c(`
class Lock:
    def __init__(self, name):
        self.name = name
    def __enter__(self):
        print('take', self.name)
        return self.name.upper()
    def __exit__(self, *exc):
        print('drop', self.name)

with Lock('a') as x, Lock('b') as y:
    print(x + y)
`), ['The last manager entered is the first one left. `x` and `y` hold the return values of `__enter__`.']),
      mcq(
        'b',
        2,
        'What does a true value returned by `__exit__` do when the block raised an exception?',
        ['It raises the exception a second time', 'It runs __exit__ again', 'It suppresses the exception', 'It closes the file twice'],
        2,
        ['Think of how suppress() is built.'],
        { checks: [{ code: 'class Q:\n    def __enter__(self):\n        return self\n    def __exit__(self, *exc):\n        return True\n\nwith Q():\n    1 / 0\nprint("went on")', output: 'went on' }] },
      ),
      po('c', 2, '`suppress` skips the rest of the block. What does this program show?', c(`
from contextlib import suppress

data = {'a': 1}
with suppress(KeyError):
    print(data['a'])
    print(data['b'])
    print('skipped')
print('end')
`), ['Where does the block stop?']),
      sa(
        'd',
        2,
        'Which `contextlib` helper ignores a listed exception type inside a `with` block? Give its name.',
        ['suppress', 'contextlib.suppress'],
        'text',
        ['It is used as with ___(KeyError):'],
        { checks: [{ code: 'from contextlib import suppress\n\nwith suppress(KeyError):\n    {}["x"]\nprint("suppress")', output: 'suppress' }] },
      ),
      fix(
        'e',
        3,
        'This should show `open`, `use` and `close`, but it fails at the end of the block. Which line is wrong?',
        c(`
class Conn:
    def __enter__(self):
        print('open')
        return self
    def __exit__(self):
        print('close')

with Conn():
    print('use')
`),
        [5],
        { line: 5, text: '    def __exit__(self, exc_type, exc, tb):' },
        'open\nuse\nclose',
        ['Python calls __exit__ with three extra arguments.'],
      ),
      po('f', 4, 'The inner manager swallows the error; the outer one never sees it. What does this program show?', c(`
class Log:
    def __init__(self, n, swallow=False):
        self.n, self.swallow = n, swallow
    def __enter__(self):
        print('enter', self.n)
        return self
    def __exit__(self, t, e, tb):
        print('exit', self.n, t.__name__ if t else None)
        return self.swallow

with Log('outer'):
    with Log('inner', True):
        raise KeyError('k')
    print('after inner')
`), ['What does the outer manager receive when the inner one returns True?']),
      po('g', 4, 'A generator with one `yield` becomes a manager. What does this program show?', tight(`
from contextlib import contextmanager

@contextmanager
def section(name):
    print('start', name)
    try:
        yield len(name)
    finally:
        print('end', name)

with section('ab') as n, section('xyz') as m:
    print(n + m)
`), ['The value after `yield` is what `as` receives. The code after the `try` block runs when the `with` block ends, last manager first.']),
      po('h', 5, 'A database connection is used as a manager inside a loop. What does this program show?', tight(`
import sqlite3

db = sqlite3.connect(':memory:')
db.execute('create table k (name text unique)')
for name in ['a', 'b', 'a', 'c']:
    try:
        with db:
            db.execute('insert into k values (?)', (name,))
    except sqlite3.IntegrityError:
        print('dup', name)
print(db.execute('select name from k').fetchall())
`), ['A block that raises is rolled back and the exception goes on to the `except`; the loop then carries on with the next name.']),
    ],
  },
  // ------------------------------------------------------------ py-exceptions
  {
    concept: 'py-exceptions',
    lesson: {
      mentalModel:
        'try runs the risky code; except handles a class of errors (subclasses included), else runs when nothing went wrong, and finally always runs last. Catch the narrowest class that fits, name it with as e, and use a bare raise to re-raise. A traceback is read from the bottom: the last line is Type: message. Python prefers EAFP (try, then handle failure) over LBYL (check first). A bare except: also catches SystemExit and KeyboardInterrupt.',
      snippet: excSnippet,
      gotcha: 'A bare except: swallows SystemExit and KeyboardInterrupt too. Write except Exception: at the broadest.',
    },
    questions: [
      po('a', 1, 'All four blocks of `try`. What does this program show?', c(`
try:
    print('a')
    1 / 0
    print('b')
except ZeroDivisionError:
    print('c')
else:
    print('d')
finally:
    print('e')
`), ['After the error, the rest of the try block is skipped.']),
      mcq(
        'b',
        2,
        'In a `try` statement with an `else` block, when does the `else` block run?',
        ['After the except block has run', 'Only when the try block finished without an exception', 'Always, just before finally', 'Only when there is no finally block'],
        1,
        ['else belongs to the happy path.'],
        { checks: [{ code: 'for s in ["1", "x"]:\n    try:\n        n = int(s)\n    except ValueError:\n        print("except")\n    else:\n        print("else")', output: 'else\nexcept' }] },
      ),
      sa(
        'c',
        2,
        'Which built-in exception class is the parent of both `KeyError` and `IndexError`?',
        ['LookupError'],
        'text',
        ['Both come from looking something up by key or position.'],
        { checks: [{ code: 'print(KeyError.__bases__[0].__name__, IndexError.__bases__[0].__name__)', output: 'LookupError LookupError' }] },
      ),
      fb(
        'd',
        3,
        'Fill the blanks so a bad number gives 0 instead of an error. The program should show `7 0`.',
        c(`
def to_int(s):
    ___:
        return int(s)
    ___ ValueError:
        return 0

print(to_int('7'), to_int('x'))
`),
        [['try'], ['except']],
        '7 0',
        ['One keyword wraps the risky line, the other names the error to handle.'],
      ),
      fix(
        'e',
        3,
        'This should show `41 0`, but it stops with an error instead. Which line is wrong?',
        c(`
def read_age(text):
    try:
        return int(text)
    except KeyError:
        return 0

print(read_age('41'), read_age('n/a'))
`),
        [4],
        { line: 4, text: '    except ValueError:' },
        '41 0',
        ['Which exception does int("n/a") raise?'],
      ),
      po('f', 3, 'Handlers are chosen by class, and the first match wins. What does this program show?', c(`
def get(d, k):
    try:
        return d[k]
    except KeyError:
        return 'k'
    except LookupError:
        return 'l'

print(get({}, 'x'), get([], 3), get([1], 0))
`), ['Is IndexError a KeyError? Is it a LookupError?']),
      po('g', 4, 'An error is caught twice on its way out, and `finally` runs last. What does this program show?', tight(`
def inner():
    try:
        raise KeyError('x')
    except KeyError:
        print('inner')
        raise

def outer():
    try:
        inner()
    except LookupError:
        print('outer')
    finally:
        print('finally')

outer()
`), ['A bare raise throws the same error again.']),
      mcq(
        'h',
        4,
        'What does the last line of this program do?\n```python\ne = \'old\'\ntry:\n    int(\'x\')\nexcept ValueError as e:\n    pass\nprint(e)\n```',
        [
          'It shows `old`',
          'It shows the message of the `ValueError`',
          'It raises `NameError`, because `e` was deleted when the `except` block ended',
          'It shows `None`',
        ],
        2,
        ['`as e` is cleaned up when the except block ends, even if `e` existed before.'],
        { checks: [{ code: c(`
e = 'old'
try:
    int('x')
except ValueError as e:
    pass
print(e)
`), error: 'NameError' }] },
      ),
    ],
  },
  // ------------------------------------------------------------ py-exception-design
  {
    concept: 'py-exception-design',
    lesson: {
      mentalModel:
        'Build exceptions in a hierarchy under one base class, with details as attributes. raise X from e sets __cause__; raising inside an except block records __context__; from None hides the chain. ExceptionGroup with except* (3.11) handles several unrelated errors, add_note (3.11) attaches context, a return in finally swallows errors (3.14 warns, PEP 765) and 3.14 lets except A, B: drop the parentheses (PEP 758). assert is for your own logic and disappears under -O: validate input by raising.',
      snippet: designSnippet,
      gotcha: 'Handlers are tried top to bottom: a broad class listed before a narrow one makes the narrow handler unreachable.',
    },
    questions: [
      po('a', 1, 'A small hierarchy; the more specific handler comes first. What does this program show?', tight(`
class AppError(Exception):
    pass

class DbError(AppError):
    pass

def run(kind):
    try:
        raise kind('x')
    except DbError:
        return 'db'
    except AppError:
        return 'app'

print(run(DbError), run(AppError))
`), ['An AppError is not a DbError, but a DbError is an AppError.']),
      mcq(
        'b',
        2,
        'Inside `except KeyError as e:` the code runs `raise ValueError("bad") from e`. What is the ValueError\'s `__cause__`?',
        ['e, the KeyError', 'None', 'The ValueError itself', 'The text of the traceback'],
        0,
        ['from e is how you set the cause.'],
        { checks: [{ code: 'try:\n    try:\n        {}["k"]\n    except KeyError as e:\n        raise ValueError("bad") from e\nexcept ValueError as v:\n    print(v.__cause__ is not None, type(v.__cause__).__name__)', output: 'True KeyError' }] },
      ),
      sa(
        'c',
        2,
        'Complete the statement `raise RuntimeError("failed") ___ None` with the keyword that hides the earlier exception from the traceback.',
        ['from', 'from None'],
        'text',
        ['The same keyword sets a cause when followed by an exception.'],
        { checks: [{ code: 'try:\n    try:\n        {}["k"]\n    except KeyError:\n        raise RuntimeError("failed") from None\nexcept RuntimeError as r:\n    print(r.__cause__, r.__suppress_context__)', output: 'None True' }, { code: 'print("from")', output: 'from' }] },
      ),
      fix(
        'd',
        3,
        'This should show `ValueError`: the original error is meant to be the cause of the `RuntimeError`. It shows `NoneType`. Which line is wrong?',
        c(`
def load(raw):
    try:
        return int(raw)
    except ValueError as e:
        raise RuntimeError('bad number')

try:
    load('x')
except RuntimeError as err:
    print(type(err.__cause__).__name__)
`),
        [5],
        { line: 5, text: "        raise RuntimeError('bad number') from e" },
        'ValueError',
        ['The cause is set by a keyword at the end of the raise statement.'],
      ),
      multi(
        'e',
        3,
        'Which statements about `ExceptionGroup` and `except*` (Python 3.11 or later) are true?',
        [
          'except* ValueError receives an ExceptionGroup that holds only the ValueErrors',
          'Members that no except* clause matches are raised again in a new group',
          'A plain except ValueError catches a ValueError that sits inside a group',
          'return is allowed inside an except* block',
          'The first matching except* clause stops all later except* clauses from running',
        ],
        [0, 1],
        ['A group is split by type. Try each statement on a short example.'],
        {
          checks: [
            { code: 'try:\n    raise ExceptionGroup("g", [ValueError("a"), TypeError("b")])\nexcept* ValueError as eg:\n    print(type(eg).__name__, len(eg.exceptions))\nexcept* TypeError as eg:\n    print(type(eg).__name__, len(eg.exceptions))', output: 'ExceptionGroup 1\nExceptionGroup 1' },
            { code: 'try:\n    raise ExceptionGroup("g", [ValueError("a"), KeyError("b")])\nexcept* ValueError:\n    pass', error: 'ExceptionGroup' },
            { code: 'try:\n    raise ExceptionGroup("g", [ValueError("a")])\nexcept ValueError:\n    print("plain")', error: 'ExceptionGroup' },
            { code: 'def f():\n    try:\n        raise ExceptionGroup("g", [ValueError("a")])\n    except* ValueError:\n        return 1', error: { type: 'SyntaxError', contains: 'except*' } },
          ],
        },
      ),
      po('f', 4, 'A conversion error is wrapped and `finally` runs every time. What does this program show?', c(`
def convert(v):
    try:
        return int(v)
    except ValueError as e:
        raise TypeError('wrapped') from e

for v in ['1', 'z']:
    try:
        print(convert(v))
    except TypeError as err:
        print('error', type(err.__cause__).__name__)
    finally:
        print('next')
`), ['What is the cause of the TypeError?']),
      po('g', 4, 'Raising inside an `except` block without `from`. What does this program show?', c(`
try:
    try:
        {}['k']
    except KeyError:
        raise ValueError('bad')
except ValueError as err:
    print(err.__cause__, type(err.__context__).__name__)
`), ['`from` sets `__cause__`. What does Python record on its own when an error is raised while another is being handled?']),
      mcq(
        'h',
        4,
        'What do the two calls do?\n```python\ndef read(d, k):\n    try:\n        return d[k]\n    finally:\n        return \'cleanup\'\n\nprint(read({\'a\': 1}, \'a\'), read({}, \'a\'))\n```',
        [
          'The program shows `cleanup cleanup`; the `KeyError` is lost',
          'The first call gives `1`; the second raises `KeyError`',
          'The first call gives `1`; the second gives `cleanup`',
          'Both calls give `cleanup`, and the second also raises `KeyError`',
        ],
        0,
        ['A `return` in `finally` replaces whatever was in flight: a pending return value or a pending error.'],
        { checks: [{ code: c(`
def read(d, k):
    try:
        return d[k]
    finally:
        return 'cleanup'

print(read({'a': 1}, 'a'), read({}, 'a'))
`), output: 'cleanup cleanup', stderr: 'SyntaxWarning' }] },
      ),
    ],
  },
  // ------------------------------------------------------------ py-match
  {
    concept: 'py-match',
    lesson: {
      mentalModel:
        'match tries each case in order, runs the first block that matches and then leaves the statement: no fall-through, no break. Literals match by equality, | means or, _ matches anything without binding and a guard adds an if. A bare name captures; a dotted name compares. Sequence patterns need the exact length and never match strings; mapping patterns ignore extra keys; class patterns use __match_args__ (dataclasses write it) or keywords. as binds the whole match. Needs Python 3.10 or later.',
      snippet: matchSnippet,
      gotcha: 'A bare name in a pattern captures instead of comparing, so case RED: matches anything and rebinds RED. Use a dotted name.',
    },
    questions: [
      po('a', 1, 'Cases are tried from the top and the first match wins. What does this program show?', c(`
def size(n):
    match n:
        case 0:
            return 'none'
        case 1 | 2:
            return 'few'
        case _:
            return 'many'

print(size(0), size(2), size(9))
`), ['_ matches anything that no earlier case matched.']),
      mcq(
        'b',
        2,
        'With a module constant `RED = 1`, what does `case RED:` do?',
        ['It matches only the value 1', 'It matches only when the subject is the object RED', 'It raises NameError', 'It matches any subject and binds the name RED to it'],
        3,
        ['Only dotted names are compared with the subject.'],
        { checks: [{ code: 'RED = 1\nmatch 5:\n    case RED:\n        print("matched", RED)', output: 'matched 5' }] },
      ),
      po('c', 2, 'Sequence patterns with a star. What does this program show?', c(`
def f(x):
    match x:
        case [first, *rest]:
            return (first, rest)
        case _:
            return 'no'

print(f([1, 2, 3]), f((7,)), f('abc'), f([]))
`), ['Strings never match a sequence pattern, and the pattern needs at least one item.']),
      sa(
        'd',
        2,
        'Which attribute holds the tuple of names that positional class patterns such as `Point(1, 2)` use? Give the attribute name.',
        ['__match_args__', 'match_args'],
        'text',
        ['Dataclasses generate it for you.'],
        { checks: [{ code: 'from dataclasses import dataclass\n\n@dataclass\nclass P:\n    x: int\n    y: int\n\nprint(P.__match_args__)', output: "('x', 'y')" }, { code: 'print("__match_args__")', output: '__match_args__' }] },
      ),
      fix(
        'e',
        3,
        'This should show `slow quick`, but the program fails before it runs. Which line is wrong?',
        c(`
class Mode:
    FAST = 'fast'

def speed(m):
    match m:
        case FAST:
            return 'quick'
        case _:
            return 'slow'

print(speed('x'), speed('fast'))
`),
        [6],
        { line: 6, text: '        case Mode.FAST:' },
        'slow quick',
        ['A bare name in a pattern captures. How do you write a name that compares?'],
      ),
      po('f', 3, 'A guard is tested after the pattern matches. What does this program show?', c(`
def f(n):
    match n:
        case x if x < 0:
            return 'neg'
        case 0 | 1:
            return 'small'
        case int():
            return 'int'

print(f(-5), f(1), f(7), f(2.5))
`), ['What does a function return when no case matches?']),
      po('g', 4, 'Mapping patterns ignore extra keys but need every listed one. What does this program show?', c(`
def parse(d):
    match d:
        case {'op': '+', 'args': [a, b]}:
            return a + b
        case {'op': '-', 'args': [a, b]}:
            return a - b
        case {'op': op}:
            return f'bad {op}'

print(parse({'op': '+', 'args': [1, 2]}))
print(parse({'op': '-', 'args': [5]}))
print(parse({'op': '*', 'args': [1, 2]}))
`), ['In the second call, does the list pattern [a, b] fit [5]?']),
      po('h', 4, 'Class patterns can use positional parts, OR, a guard and `as`. What does this program show?', tight(`
from dataclasses import dataclass

@dataclass
class Rect:
    w: int
    h: int

def label(s):
    match s:
        case Rect(0, _) | Rect(_, 0):
            return 'empty'
        case Rect(w, h) if w == h:
            return f'square {w}'
        case Rect() as r:
            return f'{r.w}x{r.h}'

print(label(Rect(0, 5)), label(Rect(3, 3)), label(Rect(2, 4)))
`), ['Positional parts follow the dataclass field order. The first case that fits wins.']),
    ],
  },
];
