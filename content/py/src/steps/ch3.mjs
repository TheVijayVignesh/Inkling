// Python Chapter 3 · Iteration, errors and matching (WP-PY-23). Iterators, generators, itertools and functools, context
// managers, exceptions and their design, structural pattern matching. Every example is run by build-stage1.mjs on Pyodide
// (CPython 3.14). Facts checked against the data model (iterator protocol), the tutorial (iterators, generators, errors and
// exceptions), the reference (yield, try, with, match), itertools, functools, contextlib, PEP 479, 654, 634/636, 758 and 765.
// 3.11+/3.12+/3.14-only features (except*, add_note, batched, PEP 758/765) are labelled in the text and kept out of predict checks.
import { guess, explain, explainErr, watch, gotcha, recap, pydoc, pep } from '../lib.mjs';

// A code block written as a template literal: drops the leading newline and the trailing whitespace.
export const c = (s) => s.replace(/^\n/, '').replace(/\s+$/, '');

export const sources = {
  'py-iterators': [
    pydoc('tutorial/classes.html#iterators', 'Tutorial: iterators'),
    pydoc('library/stdtypes.html#iterator-types', 'Iterator types'),
    pydoc('library/functions.html#iter', 'Built-in iter() and next()'),
    pydoc('glossary.html#term-iterator', 'Glossary: iterator'),
  ],
  'py-generators': [
    pydoc('tutorial/classes.html#generators', 'Tutorial: generators'),
    pydoc('reference/expressions.html#yield-expressions', 'Reference: yield expressions (send, close, yield from)'),
    pep(479, 'Change StopIteration handling inside generators'),
    pydoc('library/stdtypes.html#generator.close', 'Generator close() (returns a value since 3.13)'),
  ],
  'py-itertools-functools': [
    pydoc('library/itertools.html', 'itertools'),
    pydoc('library/functools.html', 'functools'),
    pydoc('library/bisect.html', 'bisect'),
    pydoc('howto/sorting.html', 'Sorting techniques'),
  ],
  'py-context-managers': [
    pydoc('reference/compound_stmts.html#the-with-statement', 'Reference: the with statement'),
    pydoc('reference/datamodel.html#with-statement-context-managers', 'Data model: with statement context managers'),
    pydoc('library/contextlib.html', 'contextlib'),
    pydoc('library/sqlite3.html#how-to-use-the-connection-context-manager', 'sqlite3: the connection as a context manager'),
  ],
  'py-exceptions': [
    pydoc('tutorial/errors.html', 'Tutorial: errors and exceptions'),
    pydoc('reference/compound_stmts.html#the-try-statement', 'Reference: the try statement'),
    pydoc('library/exceptions.html#exception-hierarchy', 'Built-in exceptions: the hierarchy'),
    pydoc('glossary.html#term-EAFP', 'Glossary: EAFP'),
  ],
  'py-exception-design': [
    pydoc('tutorial/errors.html#exception-chaining', 'Tutorial: exception chaining'),
    pydoc('tutorial/errors.html#raising-and-handling-multiple-unrelated-exceptions', 'Tutorial: exception groups and except*'),
    pep(654, 'Exception groups and except*'),
    pep(758, 'Allow except and except* expressions without parentheses (3.14)'),
  ],
  'py-match': [
    pydoc('reference/compound_stmts.html#the-match-statement', 'Reference: the match statement'),
    pydoc('tutorial/controlflow.html#match-statements', 'Tutorial: match statements'),
    pep(634, 'Structural pattern matching: specification'),
    pep(636, 'Structural pattern matching: tutorial'),
  ],
};

// ---------------------------------------------------------------- py-iterators
const itGuess = c(`
nums = iter([10, 20])
print(next(nums), next(nums), next(nums, 'done'))
`);
const itProtocol = c(`
nums = [1, 2, 3]
it = iter(nums)
print(next(it), next(it), next(it))
print(it is iter(it), nums is iter(nums))
`);
const itClass = c(`
class Countdown:
    def __init__(self, n):
        self.n = n
    def __iter__(self):
        return self
    def __next__(self):
        if self.n <= 0:
            raise StopIteration
        self.n -= 1
        return self.n + 1

print(list(Countdown(3)), sum(Countdown(3)))
`);
const itOnce = c(`
pairs = zip('ab', [1, 2])
print(list(pairs))
print(list(pairs))
doubled = map(lambda n: n * 2, [1, 2])
print(next(doubled), list(doubled), list(doubled))
`);
const itSentinel = c(`
data = iter([3, 5, 0, 7])
print(list(iter(lambda: next(data), 0)))
print(list(data))
`);
const itGotcha = c(`
evens = filter(lambda n: n % 2 == 0, [1, 3])
print(bool(evens), list(evens))
`);
export const iterSnippet = c(`
import io

f = io.StringIO('a\\nb\\nc\\n')
print(next(f).strip())
print([line.strip() for line in f])
print(list(f))
`);

// ---------------------------------------------------------------- py-generators
const geGuess = c(`
def count_up(n):
    print('start')
    for i in range(n):
        yield i

g = count_up(2)
print('made')
print(next(g))
`);
const geYield = c(`
def squares(n):
    for i in range(n):
        yield i * i

g = squares(3)
print(next(g), next(g))
print(list(g))
`);
const geLazy = c(`
def numbers():
    for n in (1, 2, 3):
        print('make', n)
        yield n

for n in numbers():
    print('use', n)
    if n == 2:
        break
`);
const geExpr = c(`
lines = ['a 1', 'b 2', 'c 3']
nums = (int(line.split()[1]) for line in lines)
big = (n for n in nums if n > 1)
print(sum(big))
print(sum(big))
`);
const geFrom = c(`
def inner():
    yield 1
    yield 2
    return 'done'

def outer():
    result = yield from inner()
    yield result

print(list(outer()))
`);
const geSend = c(`
def acc():
    total = 0
    while True:
        x = yield total
        total += x

g = acc()
next(g)
print(g.send(5), g.send(10))
g.close()
`);
const geGotcha = c(`
def bad():
    yield 1
    raise StopIteration

print(list(bad()))
`);
export const genSnippet = c(`
def evens():
    n = 0
    while True:
        yield n
        n += 2

g = evens()
print([next(g) for _ in range(4)])
`);

// ---------------------------------------------------------------- py-itertools-functools
const ifChain = c(`
from itertools import chain, islice, count

print(list(chain([1, 2], 'ab')))
print(list(islice(count(10, 5), 3)))
print(list(islice('abcdef', 1, 5, 2)))
`);
const ifGroup = c(`
from itertools import groupby

words = ['apple', 'avocado', 'banana', 'cherry', 'cranberry', 'apricot']
for letter, group in groupby(words, key=lambda w: w[0]):
    print(letter, list(group))
`);
const ifMore = c(`
from itertools import accumulate, product, pairwise, batched, zip_longest

print(list(accumulate([1, 2, 3, 4])))
print(list(accumulate([1, 2], initial=0)))
print(list(product('ab', [1, 2])))
print(list(pairwise([1, 4, 9])))
print(list(batched('abcde', 2)))
print(list(zip_longest('ab', [1], fillvalue='-')))
`);
const ifCache = c(`
from functools import reduce, lru_cache

print(reduce(lambda a, b: a * b, [1, 2, 3, 4]))

@lru_cache(maxsize=None)
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(30), fib.cache_info().hits)
`);
const ifProp = c(`
from functools import cached_property

class Report:
    def __init__(self, rows):
        self.rows = rows
    @cached_property
    def total(self):
        print('computing')
        return sum(self.rows)

r = Report([1, 2, 3])
print(r.total, r.total)
`);
const ifSort = c(`
from operator import itemgetter
from heapq import nsmallest
from bisect import insort

rows = [('bo', 3), ('al', 3), ('cy', 1)]
print(sorted(rows, key=lambda r: (-r[1], r[0])))
print(sorted(rows, key=itemgetter(1)))
xs = [1, 3, 5]
insort(xs, 4)
print(nsmallest(2, [5, 1, 4, 2]), xs)
`);
const ifGotcha = c(`
versions = ['1.10', '1.9', '1.2']
print(sorted(versions))
print(sorted(versions, key=lambda v: tuple(map(int, v.split('.')))))
`);
export const itoolsSnippet = c(`
from itertools import groupby

data = sorted(['bb', 'a', 'cc', 'd', 'eee'], key=len)
print({k: list(g) for k, g in groupby(data, key=len)})
`);

// ---------------------------------------------------------------- py-context-managers
const cmGuess = c(`
class Tag:
    def __enter__(self):
        print('open')
        return self
    def __exit__(self, exc_type, exc, tb):
        print('close')

with Tag():
    print('body')
`);
const cmBasic = c(`
import io

with io.StringIO() as buf:
    buf.write('hi')
    print(buf.getvalue(), buf.closed)
print(buf.closed)
`);
const cmExit = c(`
class Quiet:
    def __enter__(self):
        return self
    def __exit__(self, exc_type, exc, tb):
        print('cleanup', exc_type.__name__ if exc_type else None)
        return exc_type is ValueError

with Quiet():
    raise ValueError('x')
print('after')
with Quiet():
    print('fine')
`);
const cmDecorator = c(`
from contextlib import contextmanager

@contextmanager
def tag(name):
    print(f'<{name}>')
    try:
        yield name.upper()
    finally:
        print(f'</{name}>')

with tag('b') as t:
    print('inside', t)
`);
const cmTools = c(`
from contextlib import suppress, ExitStack

with suppress(KeyError):
    {}['x']
    print('never')
with ExitStack() as stack:
    for n in ('a', 'b'):
        stack.callback(print, 'close', n)
    print('work')
`);
const cmNested = c(`
class R:
    def __init__(self, n):
        self.n = n
    def __enter__(self):
        print('in', self.n)
        return self
    def __exit__(self, *exc):
        print('out', self.n)

with R(1), R(2):
    print('body')
`);
const cmSqlite = c(`
import sqlite3

db = sqlite3.connect(':memory:')
db.execute('create table t (n integer unique)')
with db:
    db.execute('insert into t values (?)', (1,))
try:
    with db:
        db.execute('insert into t values (?)', (2,))
        db.execute('insert into t values (?)', (1,))
except sqlite3.IntegrityError:
    print('rolled back')
print(db.execute('select n from t').fetchall())
`);
const cmGotcha = c(`
class Swallow:
    def __enter__(self):
        return self
    def __exit__(self, *exc):
        return True

with Swallow():
    1 / 0
print('still running')
`);
export const ctxSnippet = c(`
from contextlib import contextmanager

@contextmanager
def step(name):
    print('start', name)
    yield
    print('end', name)

with step('a'):
    with step('b'):
        print('work')
`);

// ---------------------------------------------------------------- py-exceptions
const exGuess = c(`
def parse(s):
    try:
        return int(s)
    except ValueError:
        return -1

print(parse('12'), parse('x'))
`);
const exOrder = c(`
def run(x):
    try:
        r = 10 / x
    except ZeroDivisionError:
        print('zero')
    else:
        print('ok', r)
    finally:
        print('done')

run(2)
run(0)
`);
const exClasses = c(`
for raw in ['5', 'x', None]:
    try:
        print(int(raw))
    except ValueError as e:
        print('bad value', type(e).__name__)
    except (TypeError, KeyError):
        print('bad type')
`);
const exRaise = c(`
def check(n):
    if n < 0:
        raise ValueError('negative')
    return n

try:
    check(-1)
except ValueError:
    print('log it')
    raise
`);
const exTrace = c(`
def avg(xs):
    return sum(xs) / len(xs)

def report(xs):
    return avg(xs)

report([])
`);
const exEafp = c(`
data = {'a': 1}
key = 'b'
if key in data:
    print(data[key])
else:
    print('missing')
try:
    print(data[key])
except KeyError:
    print('missing')
`);
const exGotcha = c(`
import sys

try:
    sys.exit(3)
except:
    print('swallowed')
print('still here')
`);
export const excSnippet = c(`
def first_int(items):
    for x in items:
        try:
            return int(x)
        except ValueError:
            continue
    return None

print(first_int(['a', '7', '9']), first_int([]))
`);

// ---------------------------------------------------------------- py-exception-design
const edGuess = c(`
class AppError(Exception):
    pass

class NotFound(AppError):
    pass

try:
    raise NotFound('x')
except AppError as e:
    print(type(e).__name__)
`);
const edHier = c(`
class StoreError(Exception):
    pass

class OutOfStock(StoreError):
    def __init__(self, item):
        super().__init__(f'{item} is out of stock')
        self.item = item

try:
    raise OutOfStock('tea')
except StoreError as e:
    print(e, e.item, isinstance(e, Exception))
`);
const edChain = c(`
def load():
    try:
        return {}['k']
    except KeyError as e:
        raise ValueError('bad config') from e

try:
    load()
except ValueError as err:
    print(type(err.__cause__).__name__, type(err.__context__).__name__)
`);
const edGroup = c(`
try:
    raise ExceptionGroup('batch', [ValueError('a'), TypeError('b'), ValueError('c')])
except* ValueError as eg:
    print(len(eg.exceptions), [str(e) for e in eg.exceptions])
except* TypeError as eg:
    print('type', eg.exceptions[0])
`);
const edNote = c(`
e = ValueError('bad')
e.add_note('while loading x')
print(e.__notes__)
try:
    assert 1 > 2, 'math broke'
except AssertionError as err:
    print(err)
`);
const edFinally = c(`
def f():
    try:
        return 'try'
    finally:
        print('cleanup')

def g():
    try:
        1 / 0
    finally:
        return 'finally'

print(f(), g())
`);
const ed758 = c(`
try:
    int('x')
except ValueError, TypeError:
    print('caught')
`);
const edGotcha = c(`
try:
    raise KeyError('k')
except LookupError:
    print('lookup')
except KeyError:
    print('key')
`);
export const designSnippet = c(`
class ConfigError(Exception):
    pass

def read(cfg, key):
    try:
        return cfg[key]
    except KeyError as e:
        raise ConfigError(f'missing {key}') from e

try:
    read({}, 'port')
except ConfigError as err:
    print(err, '<-', repr(err.__cause__))
`);

// ---------------------------------------------------------------- py-match
const mtGuess = c(`
def kind(x):
    match x:
        case 0:
            return 'zero'
        case [a, b]:
            return f'pair {a},{b}'
        case _:
            return 'other'

print(kind(0), kind([1, 2]), kind('hi'))
`);
const mtLiteral = c(`
def grade(n):
    match n:
        case 0 | 1:
            return 'low'
        case x if x > 100:
            return 'huge'
        case int():
            return 'int'
        case _:
            return 'other'

print(grade(1), grade(500), grade(7), grade(7.5))
`);
const mtValue = c(`
class Color:
    RED = 1
    BLUE = 2

def name(c):
    match c:
        case Color.RED:
            return 'red'
        case Color.BLUE:
            return 'blue'
        case other:
            return f'unknown {other}'

print(name(1), name(2), name(9))
`);
const mtSeq = c(`
def show(x):
    match x:
        case []:
            return 'empty'
        case [a]:
            return f'one {a}'
        case [first, *rest]:
            return f'{first} then {len(rest)}'
        case _:
            return 'no'

print(show([]), show([5]), show((1, 2, 3)), show('ab'))
`);
const mtMap = c(`
def route(msg):
    match msg:
        case {'type': 'ping'}:
            return 'pong'
        case {'type': 'msg', 'body': str(b), **meta}:
            return f'{b} {meta}'
        case _:
            return 'ignored'

print(route({'type': 'ping', 'x': 1}))
print(route({'type': 'msg', 'body': 'hi', 'to': 'bo'}))
print(route({'type': 'msg'}))
`);
const mtClass = c(`
from dataclasses import dataclass
@dataclass
class Point:
    x: int
    y: int
def where(p):
    match p:
        case Point(0, 0):
            return 'origin'
        case Point(x=0, y=y):
            return f'y axis at {y}'
        case _:
            return 'elsewhere'
print(where(Point(0, 0)), where(Point(0, 5)), where(Point(1, 2)))
`);
const mtAs = c(`
def f(x):
    match x:
        case int() | float() as num if num > 0:
            return f'positive {num}'
        case int() | float():
            return 'non-positive number'
        case str() as s:
            return f'text {s}'

print(f(3), f(-1.5), f('a'), f(None))
`);
const mtGotcha = c(`
RED = 1
color = 2
match color:
    case RED:
        print('red')
print(RED)
`);
export const matchSnippet = c(`
def describe(cmd):
    match cmd.split():
        case ['go', direction]:
            return 'moving ' + direction
        case ['pick', 'up', *items]:
            return 'taking ' + ', '.join(items)
        case [verb, *_]:
            return 'unknown ' + verb
        case []:
            return 'nothing'

print(describe('go north'), describe('pick up a b'), describe('dance'), describe(''))
`);

export default {
  'py-iterators': [
    guess('`next` takes the next item from an iterator, with an optional default. What does this program show?', itGuess, ['10 20 done', '10 20, then a StopIteration error', '10 20 None'], 0, 'The first two calls give 10 and 20. The list is then used up, and `next(nums, \'done\')` returns the default instead of raising `StopIteration`.', '10 20 done'),
    explain(
      'Iterables and iterators',
      'An iterable is anything you can loop over: a list, a string, a dict. It has `__iter__`, which returns an iterator. An iterator has `__next__`, which gives the next item and raises `StopIteration` when there are none left, and its own `__iter__` returns itself. A `for` loop calls `iter()` once and `next()` until `StopIteration`. A list is iterable but not an iterator, so each `iter(nums)` is a fresh iterator. The program shows `1 2 3` and then `True False`.',
      itProtocol,
      '1 2 3\nTrue False',
    ),
    explain(
      'Writing an iterator class',
      'To make your own iterator, give a class `__next__` that returns the next value and signals the end with `raise StopIteration` (`raise` stops the method with an error; the next lessons cover errors), and `__iter__` that returns `self`. Anything built this way works with `for`, `list`, `sum` and unpacking. The state lives on the object, so counting down changes `self.n`. The program shows `[3, 2, 1] 6`. Generators, in the next lesson, write the same thing in a few lines.',
      itClass,
      '[3, 2, 1] 6',
    ),
    explain(
      'One-shot iterators',
      'An iterator that has been used up stays empty: it does not rewind. `zip`, `map`, `filter`, generators and open files are all iterators, so a second `list(...)` of the same one gives `[]`. A list is different: it is an iterable that makes a new iterator each time, so you can loop over it again. When you need the values twice, store them with `list(...)` first. The program shows `[(\'a\', 1), (\'b\', 2)]`, then `[]`, then `2 [4] []`.',
      itOnce,
      "[('a', 1), ('b', 2)]\n[]\n2 [4] []",
    ),
    explain(
      'iter(function, sentinel)',
      '`iter(f, stop)` with two arguments builds an iterator that calls `f()` again and again until it returns `stop`, and then ends without giving `stop`. It turns a "call until it says done" loop into a `for`. Here the function takes from another iterator, so the iterator `data` is shared: after the loop it has already given out the 0, and what remains is `[7]`. The program shows `[3, 5]` and then `[7]`.',
      itSentinel,
      '[3, 5]\n[7]',
    ),
    watch('Run it. A file-like object is an iterator over lines: `next(f)` takes the first, the comprehension continues from the second, and a third loop finds nothing left. Add `f.seek(0)` before the last line and predict the result. In JavaScript an iterator ends with `done: true`; in Python it raises `StopIteration`, and in Java you ask `hasNext()` first.'),
    gotcha(
      'An iterator object is true by default, even when it is empty, so `if evens:` is no test for "found anything". The program shows `True []`: `bool(evens)` is `True` and the list is empty. Turn it into a list first, or ask `next(it, None)` for the first item.',
      itGotcha,
      'True []',
    ),
    recap(
      'An iterable has `__iter__`; an iterator also has `__next__` and ends with `StopIteration`. `for` calls `iter()` then `next()`.',
      '`zip`, `map`, `filter`, generators and files are one-shot iterators: a second pass finds nothing. A list gives a fresh iterator each time.',
      '`next(it, default)` avoids the error at the end; `iter(f, stop)` repeats a call until the stop value.',
    ),
  ],
  'py-generators': [
    guess('A function with `yield` is called but not advanced. What does this program show?', geGuess, ['start, made, 0', 'made, start, 0', 'made, 0'], 1, 'Calling `count_up(2)` runs no code: it returns a generator. `made` is shown first, and the body only starts, showing `start`, when `next(g)` asks for a value.', 'made\nstart\n0'),
    explain(
      'yield makes a function a generator',
      'A function that contains `yield` is a generator function. Calling it does not run the body; it returns a generator, an iterator. Each `next` runs the body up to the next `yield`, hands that value out, and freezes the function with all its local variables until the next request. When the body ends, the generator raises `StopIteration`. JavaScript\'s `function*` works the same way; the difference is that a Python generator is a plain iterator, so `for`, `list` and `sum` consume it directly. The program shows `0 1` and then `[4]`, because the third value is all that is left.',
      geYield,
      '0 1\n[4]',
    ),
    explain(
      'Laziness: values on demand',
      'A generator computes a value only when the consumer asks, so its side effects interleave with the consumer\'s. Here `make 1` is followed by `use 1` before `make 2` even starts, and `break` leaves `3` never made. That is why generators handle big or endless sequences in constant memory: only one value exists at a time. The program shows `make 1`, `use 1`, `make 2`, `use 2` on four lines.',
      geLazy,
      'make 1\nuse 1\nmake 2\nuse 2',
    ),
    explain(
      'Generator expressions and pipelines',
      'A generator expression is a comprehension in parentheses: `(n for n in nums if n > 1)`. It builds a generator, not a list. Chained, each stage pulls from the one before, so the data flows through one item at a time. Generators are one-shot: `big` is used up by the first `sum`, so the second `sum` finds nothing and gives 0. The program shows `5` and then `0`.',
      geExpr,
      '5\n0',
    ),
    explain(
      'yield from and the return value',
      '`yield from inner()` hands out everything `inner` yields, then continues. A `return value` inside a generator ends it and carries the value in the `StopIteration`; `yield from` hands that value back as its result, so `result` is `\'done\'` here. A plain `for` loop never sees the returned value. The program shows `[1, 2, \'done\']`. `yield from` also flattens nested loops: `for x in sub: yield x` becomes `yield from sub`.',
      geFrom,
      "[1, 2, 'done']",
    ),
    explain(
      'send and close',
      '`yield` is also an expression: `g.send(5)` resumes the generator and makes the `yield` evaluate to 5. The first call must be `next(g)` (or `g.send(None)`), which runs the body to the first `yield`; only then can it receive a value. `g.close()` raises `GeneratorExit` at the paused `yield` so the generator can clean up. (3.13 and later: if the generator catches `GeneratorExit` and returns a value, `close()` hands it back.) The program shows `5 15`. Coroutines are built on this.',
      geSend,
      '5 15',
    ),
    watch('Run it. The `while True` loop never ends on its own, yet the program does: only four values are ever asked for, so only four are made. Change `range(4)` to `range(6)` and predict the list.'),
    gotcha(
      'Since Python 3.7 (PEP 479), a `StopIteration` that escapes the body of a generator is turned into `RuntimeError`, so a stray error cannot silently end a loop early. To end a generator, let the body finish or use `return`. The program raises `RuntimeError: generator raised StopIteration`.',
      geGotcha,
      { error: 'RuntimeError' },
    ),
    recap(
      '`yield` makes a function a generator: calling it returns an iterator, and the body runs only as values are requested, freezing between them.',
      'Generators are lazy, one-shot and use constant memory. A generator expression is a comprehension in parentheses.',
      '`yield from` delegates and returns the inner `return` value; `send` pushes a value in, `close` stops it. `StopIteration` escaping a generator becomes `RuntimeError`.',
    ),
  ],
  'py-itertools-functools': [
    guess('Two sequences are joined and sliced lazily. What does this program show?', c(`
from itertools import chain, islice

print(list(islice(chain('ab', 'cd'), 1, 3)))
`), ["['a', 'b']", "['b', 'c']", "['b', 'c', 'd']"], 1, '`chain` joins the items as `a b c d`; `islice(..., 1, 3)` keeps positions 1 and 2, the way a slice would, but works on any iterable without making a list.', "['b', 'c']"),
    explain(
      'chain, islice and count',
      '`itertools` holds building blocks for iterators. `chain(a, b)` goes through `a` then `b`. `islice(it, stop)` or `islice(it, start, stop, step)` is slicing for any iterator, with no negative values. `count(10, 5)` counts forever, so something must stop it, here `islice`. Each is lazy: nothing is computed until you ask. The program shows `[1, 2, \'a\', \'b\']`, then `[10, 15, 20]`, then `[\'b\', \'d\']`.',
      ifChain,
      "[1, 2, 'a', 'b']\n[10, 15, 20]\n['b', 'd']",
    ),
    explain(
      'groupby groups neighbours only',
      '`groupby(items, key=f)` gives `(key, group)` pairs, starting a new group whenever the key changes, like the Unix `uniq`. It does not gather equal keys that are apart, so sort first by the same key when you want one group per key. Each group is a view on the source and is gone once `groupby` moves on, so use it (or `list` it) at once. The program shows four lines; `a` appears twice because `apricot` is separated from the first two.',
      ifGroup,
      "a ['apple', 'avocado']\nb ['banana']\nc ['cherry', 'cranberry']\na ['apricot']",
    ),
    explain(
      'accumulate, product, pairwise, batched',
      '`accumulate` gives the running totals (`initial=0` puts a start value first); `product` all combinations from several iterables, like nested loops; `pairwise` (3.10) the overlapping neighbours; `batched(it, n)` (3.12) chunks of `n`, the last one shorter (3.13: `strict=True` raises `ValueError` instead); `zip_longest` pairs up to the longest input, filling gaps with `fillvalue`. Each returns an iterator, so wrap in `list` to see it. The program shows `[1, 3, 6, 10]`, `[0, 1, 3]`, four pairs from `product`, `[(1, 4), (4, 9)]`, `[(\'a\', \'b\'), (\'c\', \'d\'), (\'e\',)]` and `[(\'a\', 1), (\'b\', \'-\')]`.',
      ifMore,
      "[1, 3, 6, 10]\n[0, 1, 3]\n[('a', 1), ('a', 2), ('b', 1), ('b', 2)]\n[(1, 4), (4, 9)]\n[('a', 'b'), ('c', 'd'), ('e',)]\n[('a', 1), ('b', '-')]",
    ),
    explain(
      'reduce and lru_cache',
      '`reduce(f, items)` folds a sequence into one value by applying `f` to the running result and the next item; `reduce(f, items, start)` begins from `start`, which is also the answer for an empty sequence. `lru_cache` remembers a function\'s results by its arguments, which must be hashable, so a repeated call is a lookup. `maxsize=None` never evicts, so it can grow without limit; `functools.cache` is the same. The program shows `24` and then `832040 28`: 28 of the calls were answered from the cache.',
      ifCache,
      '24\n832040 28',
    ),
    explain(
      'cached_property',
      '`@cached_property` computes a method once per object and stores the answer as an ordinary attribute, so later reads are plain lookups; it needs the object to have a `__dict__`, and a later change to `rows` does not update the stored answer. The program shows `computing` once and then `6 6`.',
      ifProp,
      'computing\n6 6',
    ),
    explain(
      'Sorting tools',
      '`key=` may return a tuple to sort by several fields, with a minus sign to reverse a number; `itemgetter(1)` is a ready-made key that picks item 1; `heapq.nsmallest(n, items)` takes the few smallest without sorting everything; `bisect.insort(xs, x)` inserts into a list that is already sorted. `functools.cmp_to_key` adapts an old two-argument comparison, and `total_ordering` fills in the other comparisons from `==` and one ordering method. Sorting is stable. The program shows `[(\'al\', 3), (\'bo\', 3), (\'cy\', 1)]`, then `[(\'cy\', 1), (\'bo\', 3), (\'al\', 3)]`, then `[1, 2] [1, 3, 4, 5]`.',
      ifSort,
      "[('al', 3), ('bo', 3), ('cy', 1)]\n[('cy', 1), ('bo', 3), ('al', 3)]\n[1, 2] [1, 3, 4, 5]",
    ),
    watch('Run it. `sorted(..., key=len)` puts equal lengths together, so `groupby(data, key=len)` sees one run per length. Remove the `sorted` call (use the list as written) and predict how many groups you get.'),
    gotcha(
      'Version strings sort as text, character by character, so `\'1.10\'` comes before `\'1.2\'`. The program shows `[\'1.10\', \'1.2\', \'1.9\']` and then the correct order. Turn each version into a tuple of numbers: tuples compare item by item, so `(1, 10)` is greater than `(1, 9)`. The same trick works for any multi-part key.',
      ifGotcha,
      "['1.10', '1.2', '1.9']\n['1.2', '1.9', '1.10']",
    ),
    recap(
      '`chain`, `islice`, `count`, `accumulate`, `product`, `pairwise` and `batched` (3.12) are lazy building blocks. `groupby` groups only neighbours, so sort first.',
      '`reduce` folds, `lru_cache` and `cache` remember results of pure functions with hashable arguments, `cached_property` computes once per object.',
      'Sort with a tuple key for several fields; compare versions as tuples of numbers, not text. `itemgetter`, `nsmallest` and `insort` cover common cases.',
    ),
  ],
  'py-context-managers': [
    guess('A class with `__enter__` and `__exit__` is used in a `with` statement. What does this program show?', cmGuess, ['open, body, close', 'body, open, close', 'open, close, body'], 0, '`with` calls `__enter__` first, runs the indented block, and calls `__exit__` on the way out, so the order is open, body, close.', 'open\nbody\nclose'),
    explain(
      'with guarantees cleanup',
      'A `with` statement runs setup, then your block, then cleanup, and the cleanup runs however the block ends, even when it fails. `with open(path) as f:` closes the file for you. The name after `as` receives what `__enter__` returned. Here the buffer is closed after the block but its name still exists. This replaces `try`/`finally` in Python, `defer` in Go, RAII in C++ and try-with-resources in Java. The program shows `hi False` and then `True`.',
      cmBasic,
      'hi False\nTrue',
    ),
    explain(
      '__exit__ and exceptions',
      '`__exit__(self, exc_type, exc, tb)` receives the exception that ended the block, or `None` three times when the block finished normally. If it returns a true value, the exception is swallowed and the program continues after the `with`; otherwise the exception goes on. (`raise` signals an error; the next lessons cover exceptions in full.) Here only `ValueError` is swallowed. The program shows `cleanup ValueError`, `after`, `fine` and `cleanup None`.',
      cmExit,
      'cleanup ValueError\nafter\nfine\ncleanup None',
    ),
    explain(
      '@contextmanager',
      'Writing a class for every manager is long. `@contextmanager` turns a generator with one `yield` into one: the code before `yield` is the setup, the yielded value is what `as` receives, and the code after is the cleanup. Wrap the `yield` in `try`/`finally`: `try` opens a guarded block, and `finally` runs its lines on the way out however the guarded block ended, even by an error (the next lesson covers `try` in full). That way cleanup also happens when the block raises. The program shows `<b>`, `inside B`, `</b>`.',
      cmDecorator,
      '<b>\ninside B\n</b>',
    ),
    explain(
      'suppress and ExitStack',
      '`contextlib` has ready-made managers. `suppress(KeyError)` ignores that error and carries on after the block; the rest of the block is skipped. `ExitStack` collects any number of cleanups and runs them in reverse order when it closes, which suits a variable number of resources; `callback(f, args)` registers a plain function. Also useful: `nullcontext()` (does nothing), `closing()` and `redirect_stdout()`. The program shows `work`, then `close b`, then `close a`.',
      cmTools,
      'work\nclose b\nclose a',
    ),
    explain(
      'Several managers, reverse cleanup',
      '`with R(1), R(2):` enters the managers left to right and exits them right to left, like nested `with` statements: the last thing set up is the first torn down. Because cleanup is tied to the block, not to when an object is garbage collected, use `with` rather than `__del__` for anything that matters: when `__del__` runs is not guaranteed. The program shows `in 1`, `in 2`, `body`, `out 2`, `out 1`.',
      cmNested,
      'in 1\nin 2\nbody\nout 2\nout 1',
    ),
    explain(
      'A connection as a manager: sqlite3',
      'Some managers do not close what they manage. A `sqlite3` connection used in `with` is a transaction: the changes of the block are committed when it ends normally and rolled back when it raises, and the connection stays open. `execute` runs one line of SQL, and each `?` in it is a placeholder filled from the tuple that follows, never pasted into the text. The first block stores 1. In the second, 2 is stored and then a second 1 breaks the `unique` rule, so `IntegrityError` is raised, the 2 is undone, and the table still holds only `[(1,)]`: `fetchall()` returns the rows as a list of tuples. The program shows `rolled back` and then that list.',
      cmSqlite,
      'rolled back\n[(1,)]',
    ),
    watch('Run it. Each `step` prints its start, yields while the block runs and prints its end; the inner one finishes first. This version has no `try`/`finally`, so if the block raised, the `end` line would never show. Add them and predict what changes.'),
    gotcha(
      'An `__exit__` that returns `True` swallows every exception, including real bugs, and the program goes on as if nothing happened. The division by zero here vanishes: the output is only `still running`. Return a true value only for exceptions you mean to handle, and let `None` through for the rest. An `__exit__` that ends without a `return` returns `None`, which is safe.',
      cmGotcha,
      'still running',
    ),
    recap(
      '`with` runs `__enter__`, your block, then `__exit__`, however the block ends. `as` gets what `__enter__` returned.',
      'A true value from `__exit__` suppresses the exception; `None` lets it through. `@contextmanager` builds a manager from a generator with one `yield`; wrap it in `try`/`finally`.',
      'Managers exit in reverse order. Use `suppress`, `ExitStack` and `with open(...)` instead of `__del__` for cleanup.',
      'A `sqlite3` connection in `with` commits on success and rolls back on an exception; it does not close the connection.',
    ),
  ],
  'py-exceptions': [
    guess('A function catches one kind of error. What does this program show?', exGuess, ['12 -1', '12, then a ValueError', '12 x'], 0, '`int(\'12\')` works. `int(\'x\')` raises `ValueError`, the `except ValueError` clause catches it, and the function returns -1.', '12 -1'),
    explain(
      'try, except, else, finally',
      'The `try` block runs first. If it raises an error, Python looks for a matching `except` clause and runs it. The `else` block runs only when `try` finished with no error, and `finally` runs always, last, whether or not there was an error. Put only the risky line in `try` and the follow-up in `else`, so a bug there is not caught by accident. The program shows `ok 5.0` and `done` for the first call, then `zero` and `done` for the second.',
      exOrder,
      'ok 5.0\ndone\nzero\ndone',
    ),
    explain(
      'Catching the right class',
      'Exceptions are classes in a hierarchy. `except ValueError` catches `ValueError` and its subclasses, a tuple catches several, and `as e` names the object, but only inside that `except` block: Python deletes `e` when the block ends, even if the name existed before. Clauses are tried in order, and the first match wins. Catch the narrowest class that fits: `KeyError` and `IndexError` share the parent `LookupError`, and nearly all errors you would handle derive from `Exception`. The program shows `5`, `bad value ValueError`, then `bad type`: `int(None)` raises `TypeError`.',
      exClasses,
      '5\nbad value ValueError\nbad type',
    ),
    explainErr(
      'raise and re-raise',
      '`raise ValueError(\'negative\')` creates and throws an exception. A bare `raise` inside an `except` block throws the same exception again, after you have logged or cleaned up, with its traceback intact. Raising and catching are ordinary control flow in Python, not a last resort. The program shows `log it` and then ends with the uncaught `ValueError`.',
      exRaise,
      'ValueError',
      'negative',
      'log it',
    ),
    explainErr(
      'Reading a traceback',
      'An uncaught exception stops the program and prints a traceback. Read it from the bottom: the last line is `Type: message`, here `ZeroDivisionError: division by zero`. Above it, each frame shows the file, the line and the code, with the most recent call last. The frames here run from the call `report([])` through `avg(xs)` to `sum(xs) / len(xs)`, which divided by zero. The last frame is where it broke; the earlier ones show how the program got there.',
      exTrace,
      'ZeroDivisionError',
      'division by zero',
    ),
    explain(
      'EAFP and LBYL',
      '"Look before you leap" (LBYL) tests first: `if key in data`. "Easier to ask forgiveness than permission" (EAFP) tries and handles the failure. Python prefers EAFP: it does one lookup instead of two, and no other code can change things between the check and the use. Exceptions are cheap enough to be normal flow; `for` loops end on `StopIteration`. Java has checked exceptions the compiler enforces; Python and JavaScript do not. The program shows `missing` twice.',
      exEafp,
      'missing\nmissing',
    ),
    watch('Run it. For `\'a\'` the `int` call raises, `continue` moves on to the next item; for `\'7\'` it returns at once. An empty list reaches the last line. Change `ValueError` to `KeyError` and predict what happens.'),
    gotcha(
      'A bare `except:` catches everything, including `SystemExit` (raised by `sys.exit`) and `KeyboardInterrupt` (Ctrl-C), so the program refuses to stop: the output is `swallowed` then `still here`, and the exit code is 0, not 3. Write `except Exception:` at the broadest, which leaves those two alone, and name the class you expect whenever you can.',
      exGotcha,
      'swallowed\nstill here',
    ),
    recap(
      '`try` runs the risky code; `except` handles a class of errors, `else` runs when nothing went wrong, `finally` always runs last. Catch the narrowest class that fits.',
      'A bare `raise` in `except` re-raises with the traceback. Read a traceback from the bottom: the last line is `Type: message`.',
      'Python prefers EAFP: try, then handle the failure. Never use a bare `except:`; at most `except Exception:`.',
    ),
  ],
  'py-exception-design': [
    guess('A program defines its own exception classes. What does this program show?', edGuess, ['AppError', 'NotFound', 'Exception'], 1, '`except AppError` catches `NotFound` because it is a subclass, but `type(e)` is the real class of the object, `NotFound`.', 'NotFound'),
    explain(
      'One base class per library',
      'Give a library or program its own base exception, such as `StoreError(Exception)`, and derive the specific errors from it. Callers can then catch one class for "anything from this library" or a subclass for one case. Put details on the object as attributes (`e.item`) and build the message in `__init__` with `super().__init__(message)`. Name them after what went wrong and end in `Error`. The program shows `tea is out of stock tea True`.',
      edHier,
      'tea is out of stock tea True',
    ),
    explain(
      'raise ... from: cause and context',
      'When one error causes another, chain them: `raise ValueError(...) from e` sets `__cause__` to `e` and the traceback says "the direct cause". Raising inside an `except` block without `from` still records the first error in `__context__`, and the traceback says "during handling of the above exception, another exception occurred". `raise ... from None` hides the first one from the traceback when it is only noise. The program shows `KeyError KeyError`: both attributes hold the original.',
      edChain,
      'KeyError KeyError',
    ),
    explain(
      'ExceptionGroup and except* (3.11)',
      'An `ExceptionGroup` bundles several unrelated errors, for example from tasks that failed together. `except* ValueError` handles the `ValueError` members and receives a group holding only those; later `except*` clauses handle the others, and anything unmatched is raised again in a new group. A plain `except ValueError` does not match a group. `break`, `continue` and `return` are not allowed inside an `except*` block. The program shows `2 [\'a\', \'c\']` and then `type b`.',
      edGroup,
      "2 ['a', 'c']\ntype b",
    ),
    explain(
      'add_note, and assert is not validation',
      '`e.add_note(text)` (3.11) attaches extra context; the notes show under the message in the traceback and sit in `e.__notes__`. `assert condition, message` raises `AssertionError` when the condition is false, but Python removes every `assert` when it runs with the `-O` flag, so use it for checks of your own logic and never to validate input: raise `ValueError` instead. The program shows `[\'while loading x\']` and then `math broke`.',
      edNote,
      "['while loading x']\nmath broke",
    ),
    explain(
      'return in finally (3.14 warns)',
      'A `return` inside `finally` replaces whatever was in flight, a pending return or an exception, so `g()` returns `\'finally\'` and the division error disappears. That hides bugs, so 3.14 (PEP 765) makes the compiler print a `SyntaxWarning` for `return`, `break` or `continue` that leaves a `finally` block. The program still runs, shows `cleanup` and then `try finally`, and the warning goes to stderr. Keep `finally` for cleanup only.',
      edFinally,
      { output: 'cleanup\ntry finally', stderr: 'SyntaxWarning' },
    ),
    explain(
      'except without parentheses (3.14)',
      'Before 3.14 a clause catching several classes needed a tuple: `except (ValueError, TypeError):`. In 3.14 (PEP 758) the parentheses may be dropped when there is no `as` name, so `except ValueError, TypeError:` catches either. Older versions report a `SyntaxError` for this form, so libraries that support them keep the tuple. Python 2 once used the comma for `as`; that is gone. The program shows `caught`.',
      ed758,
      'caught',
    ),
    watch('Run it. The `ConfigError` is built from the failing `KeyError`: `from e` stores it as `__cause__`, so the program can show both what you tell the user and what really failed. Replace `from e` with `from None` and predict what the last line shows.'),
    gotcha(
      'Handlers are tried top to bottom and the first match wins. `KeyError` is a subclass of `LookupError`, so the broader clause placed first catches it and the `KeyError` clause can never run: the output is `lookup`. Put the narrow classes first and the broad ones last.',
      edGotcha,
      'lookup',
    ),
    recap(
      'Build exceptions in a hierarchy under one base class, with details as attributes. `raise X from e` sets `__cause__`; `from None` hides the chain.',
      '3.11 added `ExceptionGroup` with `except*` and `add_note`. A `return` in `finally` swallows errors, and 3.14 warns about it. 3.14 also allows `except A, B:` without parentheses.',
      '`assert` is for your own logic and disappears under `-O`; validate input by raising an exception.',
    ),
  ],
  'py-match': [
    guess('A `match` statement tries patterns from the top. What does this program show?', mtGuess, ['zero pair 1,2 other', 'zero other other', 'other pair 1,2 other'], 0, '`0` matches the literal pattern. `[1, 2]` matches the two-item sequence pattern and binds `a` and `b`. A string is never matched by a sequence pattern, so `\'hi\'` reaches `_`.', 'zero pair 1,2 other'),
    explain(
      'case, literals, OR and guards',
      '`match subject:` compares the subject with each `case` pattern in order, runs the first block that matches, and then leaves the statement: there is no fall-through and no `break`. A literal matches by equality; `0 | 1` matches either; a bare name such as `x` matches anything and binds it; `_` matches anything without binding; `int()` matches any `int`. A guard, `if x > 100`, adds a test after the pattern. This is not C\'s `switch`. The program shows `low huge int other`.',
      mtLiteral,
      'low huge int other',
    ),
    explain(
      'Names capture, dotted names compare',
      'In a pattern, a plain name is a capture: it matches anything and binds the name. To compare with a constant, write it with a dot, such as `Color.RED`, which matches when the subject equals it. So constants for `case` live in a class or an enum, never as bare module names. A bare name pattern also matches everything, so any case after it can never run, and `case other:` is the usual last case that keeps the value. The program shows `red blue unknown 9`.',
      mtValue,
      'red blue unknown 9',
    ),
    explain(
      'Sequence patterns',
      'A square-bracket pattern matches a list or tuple (or any sequence except `str`, `bytes` and `bytearray`) of exactly that length, and binds each part. `*rest` collects the remaining items into a list and may appear once. Patterns nest, so `[0, [a, b]]` is valid. The tests happen in order, and the first that fits wins, so put the most specific patterns first. The program shows `empty one 5 1 then 2 no`: the tuple matches `[first, *rest]`, and the string `\'ab\'` reaches `_`.',
      mtSeq,
      'empty one 5 1 then 2 no',
    ),
    explain(
      'Mapping patterns',
      'A curly-brace pattern matches a dict, or any mapping, that has the listed keys with matching values. Extra keys are ignored, unlike with sequences, and `**rest` collects them. A value may be a pattern: `str(b)` requires text and binds it. This suits parsed JSON. The program shows `pong` (the extra key `x` is ignored), then `hi {\'to\': \'bo\'}`, then `ignored`: the third message has no `body`, so no case before `_` fits.',
      mtMap,
      "pong\nhi {'to': 'bo'}\nignored",
    ),
    explain(
      'Class patterns',
      '`Point(0, 0)` matches an object that is an instance of `Point` and whose attributes equal those values. Positional sub-patterns follow the class\'s `__match_args__`, a tuple of attribute names, which `@dataclass` writes for you; with plain classes define it yourself or use keywords, as in `Point(x=0, y=y)`. Keyword patterns read the attribute by name and can bind it. The program shows `origin y axis at 5 elsewhere`.',
      mtClass,
      'origin y axis at 5 elsewhere',
    ),
    explain(
      'as, nesting and no match',
      '`pattern as name` matches the pattern and also binds the whole value. An OR pattern with `as` and a guard can say "any positive number". If no case matches and there is no `_`, the `match` does nothing, so a function falls off its end and returns `None`. A type checker can verify that all cases are covered with `typing.assert_never` in the last case. Matching needs 3.10 or later. The program shows `positive 3 non-positive number text a None`.',
      mtAs,
      'positive 3 non-positive number text a None',
    ),
    watch('Run it. `split()` turns the text into a list of words, and the patterns look at its shape. The `_` inside `[verb, *_]` ignores the rest. `describe(\'\')` gives an empty list, which only the last case matches. Move `case []` above `case [verb, *_]` and predict whether anything changes.'),
    gotcha(
      'A bare name in a pattern is a capture, not a comparison, so `case RED:` matches anything and overwrites `RED` with the subject. The program shows `red` and then `2`: the constant `RED` was 1 and is now 2. When a later case would be unreachable, Python reports a `SyntaxError`; otherwise the bug is silent. Write `Color.RED` with a dot.',
      mtGotcha,
      'red\n2',
    ),
    recap(
      '`match` tries each `case` in order, runs the first that matches and stops; there is no fall-through. `_` matches anything without binding, a guard adds an `if`.',
      'A bare name captures; a dotted name compares. Sequence patterns need the exact length (and never match strings); mapping patterns ignore extra keys; class patterns use `__match_args__` or keywords.',
      '`as` binds the whole match. No match and no `_` means nothing happens. Needs Python 3.10 or later.',
    ),
  ],
};
