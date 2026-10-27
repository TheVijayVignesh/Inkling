// Python Chapter 2 · Functions and classes: the checks (WP-PY-23). predict_output keys are filled by the build from a real Pyodide
// run (src/keys.json); mcq / multi_select / short_answer keys are tied to run programs wherever the runner can show them.
import { po, mcq, multi, sa, fb, fix } from '../lib.mjs';
import * as S from '../steps/ch2.mjs';

const { c, argSnippet, scopeSnippet, decSnippet, classSnippet, dunderSnippet, inheritSnippet, dataSnippet } = S;
// Blank lines left out so a check prompt stays within 14 lines.
const tight = (code) => c(code).replace(/\n\n/g, '\n');

export default [
  // ------------------------------------------------------------ py-arguments
  {
    concept: 'py-arguments',
    lesson: {
      mentalModel:
        'A call passes arguments by position or by name. Extra positional arguments are gathered by *args into a tuple and extra keyword ones by **kwargs into a dict; the same stars in a call spread a sequence or a dict. A bare / ends the positional-only parameters and a bare * starts the keyword-only ones. Functions are objects: store them in dicts, pass them to key=, wrap them in lambda. A default is evaluated once, when def runs.',
      snippet: argSnippet,
      gotcha: 'A default value is evaluated once, when def runs, so a list or dict default is shared by every call. Use None as the default and build the object inside the function.',
    },
    questions: [
      po('a', 1, 'Defaults fill the gaps and names can be given in any order. What does this program show?', c(`
def scale(value, factor=2):
    return value * factor

print(scale(3), scale(3, 5), scale(factor=10, value=1))
`), ['Which calls give factor, and which leave it at 2?']),
      mcq(
        'b',
        1,
        'Given `def f(a, /, b, *, c): ...`, which call is valid?',
        ['f(a=1, b=2, c=3)', 'f(1, 2, 3)', 'f(1, 2, c=3)', 'f(1, 2, c=3, a=4)'],
        2,
        ['Before the / only position works; after the * only a name works.'],
        {
          checks: [
            { code: c(`
def f(a, /, b, *, c):
    return a, b, c

print(f(1, 2, c=3))
`), output: '(1, 2, 3)' },
            { code: 'def f(a, /, b, *, c):\n    return a, b, c\n\nf(a=1, b=2, c=3)', error: 'TypeError' },
            { code: 'def f(a, /, b, *, c):\n    return a, b, c\n\nf(1, 2, 3)', error: 'TypeError' },
            { code: 'def f(a, /, b, *, c):\n    return a, b, c\n\nf(1, 2, c=3, a=4)', error: 'TypeError' },
          ],
        },
      ),
      po('c', 2, 'Extra arguments are gathered into a tuple and a dict. What does this program show?', c(`
def tally(first, *rest, **opts):
    return first, rest, opts

print(tally(1))
print(tally(1, 2, 3, mode='x'))
`), ['What are rest and opts when nothing extra is passed?']),
      fb(
        'd',
        2,
        'A dict of functions replaces an if/elif chain. Fill the blanks so the program shows 27.',
        c(`
def square(n):
    return n * n

def cube(n):
    return n * n * n

table = {'sq': square, 'cu': ___}
pick = 'cu'
print(table[pick](___))
`),
        [['cube'], ['3']],
        '27',
        ['The dict stores the function itself, not a call of it.'],
      ),
      sa(
        'e',
        2,
        'Inside `def f(*args)`, what type is `args`? Answer with the type name.',
        ['tuple'],
        'text',
        ['Print type(args).__name__ in a call with two arguments.'],
        { checks: [{ code: 'def f(*args):\n    print(type(args).__name__)\n\nf(1, 2)', output: 'tuple' }] },
      ),
      fix(
        'f',
        3,
        'This wrapper should pass its arguments on to `func`, so the program should show 12. It raises an error instead. Which line is wrong?',
        c(`
def apply(func, *args, **kwargs):
    return func(args, kwargs)

def area(w, h=1):
    return w * h

print(apply(area, 3, h=4))
`),
        [2],
        { line: 2, text: '    return func(*args, **kwargs)' },
        '12',
        ['args is a tuple and kwargs is a dict. How do you spread them into a call?'],
      ),
      po('g', 4, 'Defaults are fixed at definition time, and a lambda can be the key. What does this program show?', c(`
base = 10

def add(x, y=base):
    return x + y

base = 20
print(add(1), add(1, 2))
nums = [3, 1, 2]
print(sorted(nums, key=lambda n: -n), nums)
`), ['When is y=base worked out?']),
      mcq(
        'h',
        4,
        'The function `pop` must return the caller\'s default when the key is missing, whatever that default is (`None`, `0`, `[]`), and raise `KeyError` only when the caller gave no default at all. Which pair of lines makes that work?',
        [
          '`default=None`, tested with `if default is None:`',
          '`MISSING = object()`, `default=MISSING`, tested with `if default is MISSING:`',
          '`default=0`, tested with `if default == 0:`',
          '`default=[]`, tested with `if default == []:`',
        ],
        1,
        ['The marker must be something no caller can pass by accident, and `is` tells objects apart.'],
        {
          checks: [
            { code: c(`
def pop(table, key, default=None):
    if key in table:
        return table.pop(key)
    if default is None:
        raise KeyError(key)
    return default

print(pop({}, 'k', None))
`), error: 'KeyError' },
            { code: c(`
MISSING = object()

def pop(table, key, default=MISSING):
    if key in table:
        return table.pop(key)
    if default is MISSING:
        raise KeyError(key)
    return default

print(pop({}, 'k', None), pop({}, 'k', 0), pop({}, 'k', []))
`), output: 'None 0 []' },
            { code: c(`
MISSING = object()

def pop(table, key, default=MISSING):
    if key in table:
        return table.pop(key)
    if default is MISSING:
        raise KeyError(key)
    return default

pop({}, 'k')
`), error: 'KeyError' },
            { code: c(`
def pop(table, key, default=0):
    if key in table:
        return table.pop(key)
    if default == 0:
        raise KeyError(key)
    return default

print(pop({}, 'k', 0))
`), error: 'KeyError' },
            { code: c(`
def pop(table, key, default=[]):
    if key in table:
        return table.pop(key)
    if default == []:
        raise KeyError(key)
    return default

print(pop({}, 'k', []))
`), error: 'KeyError' },
          ],
        },
      ),
    ],
  },
  // ------------------------------------------------------------ py-scope-closures
  {
    concept: 'py-scope-closures',
    lesson: {
      mentalModel:
        'Python looks a name up in four places: Local, Enclosing function, Global (module), Built-in. Assigning a name anywhere in a function makes it local to the whole function, which is why reading it first raises UnboundLocalError. global and nonlocal let a function rebind an outer name. A closure remembers the variables around it and reads them when it is called, so lambdas made in a loop share one variable unless it is passed as a default.',
      snippet: scopeSnippet,
      gotcha: 'The class body is not a scope that methods can see: use self.size or Box.size, not a bare size.',
    },
    questions: [
      po('a', 1, 'Which name does each function see? What does this program show?', c(`
level = 1

def show():
    level = 2
    return level

def read():
    return level

print(show(), read(), level)
`), ['Assigning inside show makes a new local name; read has none.']),
      mcq(
        'b',
        2,
        'What happens when this program runs `f()`?\n```python\nn = 5\n\ndef f():\n    print(n)\n    n = 6\n\nf()\n```',
        ['UnboundLocalError', 'It shows 5, then changes n', 'It shows 6', 'SyntaxError'],
        0,
        ['Because f assigns n, n is local to the whole body of f.'],
        { checks: [{ code: 'n = 5\n\ndef f():\n    print(n)\n    n = 6\n\nf()', error: 'UnboundLocalError' }] },
      ),
      sa(
        'c',
        2,
        'Which keyword lets an inner function rebind a variable that belongs to the function around it?',
        ['nonlocal'],
        'text',
        ['It is not global: that one is for the module.'],
        { checks: [{ code: 'def outer():\n    n = 1\n    def inner():\n        nonlocal n\n        n = 2\n    inner()\n    return n\n\nprint(outer())', output: '2' }, { code: 'print("nonlocal")', output: 'nonlocal' }] },
      ),
      fix(
        'd',
        3,
        'The three functions should return 0, 1 and 2, but the program shows `[2, 2, 2]`. Which line is wrong?',
        c(`
funcs = []
for i in range(3):
    funcs.append(lambda: i)

print([f() for f in funcs])
`),
        [3],
        { line: 3, text: '    funcs.append(lambda i=i: i)' },
        '[0, 1, 2]',
        ['All three lambdas read the same variable i when they are called. A default is worked out at definition.'],
      ),
      po('e', 3, 'Each call of `make` builds its own list. What does this program show?', c(`
def make():
    items = []
    def add(x):
        items.append(x)
        return len(items)
    return add

a, b = make(), make()
print(a('p'), a('q'), b('r'))
`), ['Is `items` rebound anywhere, or only changed in place?']),
      po('f', 4, 'Three scopes, one `global` declaration. What does this program show?', c(`
x = 'g'

def outer():
    x = 'o'
    def mid():
        global x
        x = 'changed'
        return x
    return mid(), x

print(outer(), x)
`), ['global x inside mid points at the module-level x, not at the x of outer.']),
      fix(
        'g',
        4,
        'This should show `[2, 3]`, but building the class raises `NameError`. Which line is wrong?',
        c(`
class Menu:
    prices = {'tea': 2, 'jam': 3}
    names = ['tea', 'jam']
    costs = [prices[n] for n in names]

print(Menu.costs)
`),
        [4],
        { line: 4, text: '    costs = list(map(prices.get, names))' },
        '[2, 3]',
        ['Only the first `for` iterable of a comprehension is looked up in the class; the rest of it is not.'],
      ),
    ],
  },
  // ------------------------------------------------------------ py-decorators
  {
    concept: 'py-decorators',
    lesson: {
      mentalModel:
        'A decorator is a function that takes a function and returns the function that replaces it. @d above def f means f = d(f), done once when the def runs. Write wrappers as (*args, **kwargs), return the original result and add @functools.wraps(f) to keep the name and docstring. A decorator with settings has an extra layer: @d(3) means d(3)(f). Stacked decorators apply from the bottom up.',
      snippet: decSnippet,
      gotcha: 'The decorator runs once, when the def statement runs, not on each call. Forgetting to return the wrapper, or its result, turns the function into None.',
    },
    questions: [
      po('a', 1, 'The decorator replaces `double` with a wrapper. What does this program show?', c(`
def plus_one(f):
    def wrapper(x):
        return f(x) + 1
    return wrapper

@plus_one
def double(x):
    return x * 2

print(double(5), double(0))
`), ['double now means wrapper.']),
      mcq(
        'b',
        2,
        'What does a line `@decorate` above `def f():` do?',
        ['It calls f once, right away', 'It rebinds the name f to decorate(f)', 'It runs decorate again on every call of f', 'It keeps both the old f and the new one'],
        1,
        ['It is shorthand for an assignment after the def.'],
        {
          checks: [
            { code: c(`
def decorate(f):
    print('decorate ran')
    return lambda: 'new'

@decorate
def f():
    return 'old'

print(f(), f())
`), output: 'decorate ran\nnew new' },
          ],
        },
      ),
      fb(
        'c',
        2,
        'Fill the blanks so the decorator with a setting repeats the text three times and the program shows `ababab`.',
        c(`
def times(n):
    def deco(f):
        def wrapper(*a):
            return ___(*a) * n
        return wrapper
    return deco

@___(3)
def name():
    return 'ab'

print(name())
`),
        [['f'], ['times']],
        'ababab',
        ['The inner function calls the original, which is called f. The decorator line calls the outermost function.'],
      ),
      sa(
        'd',
        3,
        'Which decorator from `functools` copies the name and docstring of the original onto a wrapper? Give its name.',
        ['wraps', 'functools.wraps', '@wraps', '@functools.wraps'],
        'text',
        ['You put it above the inner function, as @___(f).'],
        { checks: [{ code: 'from functools import wraps\n\ndef d(f):\n    @wraps(f)\n    def wrapper():\n        return f()\n    return wrapper\n\n@d\ndef greet():\n    """Say hi."""\n    return "hi"\n\nprint(greet.__name__)', output: 'greet' }, { code: 'print("wraps")', output: 'wraps' }] },
      ),
      fix(
        'e',
        3,
        'The decorator should print `calling` and still give the result, so the program should show `calling` and then `5`. It shows `None` instead of 5. Which line is wrong?',
        c(`
def noisy(f):
    def wrapper(*args):
        print('calling')
        f(*args)
    return wrapper

@noisy
def add(a, b):
    return a + b

print(add(2, 3))
`),
        [4],
        { line: 4, text: '        return f(*args)' },
        'calling\n5',
        ['The wrapper replaces add. What does the wrapper return?'],
      ),
      po('f', 4, 'Two decorators and a call. What does this program show?', c(`
def show(label):
    def deco(f):
        print('wrap', label)
        return f
    return deco

@show('a')
@show('b')
def go():
    print('go')

go()
`), ['Which decorator is applied first, and does the print run at decoration or at call time?']),
      po('g', 4, 'A decorator keeps a count in a closure, and `partial` calls the decorated function. What does this program show?', tight(`
from functools import partial, wraps

def counted(f):
    n = 0
    @wraps(f)
    def wrapper(*a, **k):
        nonlocal n
        n += 1
        return f(*a, **k), n
    return wrapper

@counted
def add(a, b):
    return a + b

inc = partial(add, 1)
print(inc(5), inc(6), add.__name__)
`), ['`partial(add, 1)` calls `add` (the wrapper) with 1 first. How many times has the wrapper run at each print?']),
      po('h', 5, 'A function copies the attributes of another with `update_wrapper`. What does this program show?', tight(`
from functools import update_wrapper

def base():
    return 'b'

def layer():
    return 'l'

base.note = 'base'
layer.note = 'layer'
layer.extra = 1
update_wrapper(layer, base)
layer.extra = 2
print(layer.note, layer.extra, layer(), layer.__name__)
`), ['`update_wrapper` copies at the moment it is called. Which attributes does it replace, which one is set after it, and whose code does `layer()` run?']),
    ],
  },
  // ------------------------------------------------------------ py-classes
  {
    concept: 'py-classes',
    lesson: {
      mentalModel:
        'A class makes objects; __init__ sets a new object up and self is that object, written out in every method. obj.m() means Class.m(obj), and obj.m without parentheses is a bound method that carries obj. Names set in the class body are shared; names set on self belong to one object, and assigning through an object makes its own attribute. property, classmethod and staticmethod change how a method is called. Give a class a __repr__ and prefer has-a to is-a.',
      snippet: classSnippet,
      gotcha: 'Python has no access modifiers: _name is a convention, and __name is renamed to _Class__name, not hidden.',
    },
    questions: [
      po('a', 1, 'Two names for one object. What does this program show?', c(`
class Pet:
    def __init__(self, name):
        self.name = name

    def rename(self, new):
        self.name = new
        return self

p = Pet('a')
q = p
q.rename('b')
print(p.name, q is p)
`), ['q = p adds a second name for the same object.']),
      mcq(
        'b',
        1,
        'In `def speak(self, text):` inside a class, what is `self`?',
        ['The class itself', 'A copy of the object', 'A keyword that Python adds on its own', 'The object the method was called on'],
        3,
        ['obj.speak("hi") is the same as Class.speak(obj, "hi").'],
        { checks: [{ code: 'class A:\n    def me(self):\n        return self\n\na = A()\nprint(a.me() is a)', output: 'True' }] },
      ),
      po('c', 2, 'The list lives in the class body. What does this program show?', c(`
class Team:
    members = []

    def add(self, name):
        self.members.append(name)

a, b = Team(), Team()
a.add('x')
b.add('y')
print(len(a.members), len(b.members))
`), ['How many lists exist?']),
      po('d', 3, 'A property setter runs on every assignment. What does this program show?', tight(`
class Dial:
    def __init__(self):
        self._level = 0

    @property
    def level(self):
        return self._level

    @level.setter
    def level(self, value):
        self._level = max(0, min(value, 10))

d = Dial()
d.level = 15
print(d.level)
d.level -= 20
print(d.level)
`), ['`d.level -= 20` reads the property, subtracts, and assigns the result back through the setter.']),
      fb(
        'e',
        3,
        'Fill the blanks to make a second constructor. The program should show `[\'tomato\', \'mozzarella\']`.',
        c(`
class Pizza:
    def __init__(self, toppings):
        self.toppings = toppings

    @___
    def margherita(___):
        return ___(['tomato', 'mozzarella'])

print(Pizza.margherita().toppings)
`),
        [['classmethod'], ['cls'], ['cls']],
        "['tomato', 'mozzarella']",
        ['The method receives the class, not an object. By convention it is called cls.'],
      ),
      fix(
        'f',
        3,
        'This should show `5`, but `add` raises an error. Which line is wrong?',
        c(`
class Tally:
    def __init__(self):
        self.count = 0

    def add(self, n):
        count += n

t = Tally()
t.add(2)
t.add(3)
print(t.count)
`),
        [6],
        { line: 6, text: '        self.count += n' },
        '5',
        ['Which name does the method assign, and where does the number live?'],
      ),
      mcq(
        'g',
        3,
        'After this program runs, what are `b.x` and `C.x`?\n```python\nclass C:\n    x = 1\n\na = C()\na.x = 2\nb = C()\n```',
        ['2 and 2', '1 and 1', '1 and 2', 'An error'],
        1,
        ['Assigning through a creates an attribute on a only.'],
        { checks: [{ code: 'class C:\n    x = 1\n\na = C()\na.x = 2\nb = C()\nprint(b.x, C.x)', output: '1 1' }] },
      ),
      po('h', 4, 'An instance attribute hides a class attribute until it is deleted. What does this program show?', c(`
class K:
    n = 1

k = K()
k.n += 1
print(k.n, K.n)
del k.n
print(k.n)
`), ['k.n += 1 reads the class value and stores the result on k.']),
    ],
  },
  // ------------------------------------------------------------ py-dunder
  {
    concept: 'py-dunder',
    lesson: {
      mentalModel:
        'Special (dunder) methods are how syntax reaches your class: len(x) calls __len__, x[i] __getitem__, y in x __contains__, bool(x) __bool__ (then __len__), x(...) __call__, == __eq__, < __lt__, + __add__. Write __repr__ first, __str__ only when the display text differs. A class with __eq__ and no __hash__ is unhashable. Return NotImplemented for operand types you do not handle; __radd__ handles other + self and __iadd__ mutates and returns self.',
      snippet: dunderSnippet,
      gotcha: 'Defining __eq__ without __hash__ sets __hash__ to None, so the instances cannot go in a set or be dict keys.',
    },
    questions: [
      po('a', 1, '`bool` and `len` follow the special methods. What does this program show?', c(`
class Bag:
    def __init__(self, items):
        self.items = items

    def __len__(self):
        return len(self.items)

print(bool(Bag([])), bool(Bag([0])), len(Bag([4, 5])))
`), ['With no __bool__, Python uses __len__.']),
      mcq(
        'b',
        2,
        'The class below returns `NotImplemented` for other types. What does `Meters(1) < 5` do?\n```python\nclass Meters:\n    def __init__(self, v):\n        self.v = v\n\n    def __lt__(self, other):\n        if not isinstance(other, Meters):\n            return NotImplemented\n        return self.v < other.v\n```',
        ['It gives False', 'It gives NotImplemented', 'It gives True', 'It raises TypeError'],
        3,
        ['int cannot compare itself with Meters either. What does Python do when both sides decline?'],
        { checks: [{ code: 'class Meters:\n    def __init__(self, v):\n        self.v = v\n\n    def __lt__(self, other):\n        if not isinstance(other, Meters):\n            return NotImplemented\n        return self.v < other.v\n\nMeters(1) < 5', error: 'TypeError' }] },
      ),
      po('c', 2, 'Only `__repr__` is defined. What does this program show?', c(`
class Tag:
    def __init__(self, name):
        self.name = name

    def __repr__(self):
        return f'Tag({self.name})'

t = Tag('a')
print(t, [t], f'{t}', str(t))
`), ['If there is no __str__, str() falls back to __repr__.']),
      fb(
        'd',
        3,
        'Fill the blanks so `sorted` can order the cards. The program should show 1.',
        c(`
class Card:
    def __init__(self, rank):
        self.rank = rank

    def ___(self, other):
        return self.rank ___ other.rank

print(sorted([Card(3), Card(1)])[0].rank)
`),
        [['__lt__'], ['<']],
        '1',
        ['sorted compares items with the < operator.'],
      ),
      sa(
        'e',
        3,
        'The built-in `sum` starts from the number 0. Which special method must a class define so that `sum([a, b])` works when `a + b` works? Give the method name.',
        ['__radd__', 'radd'],
        'text',
        ['0 + a asks int first; int declines. Then Python tries the right-hand operand.'],
        { checks: [{ code: 'class V:\n    def __init__(self, n):\n        self.n = n\n    def __add__(self, o):\n        return V(self.n + o.n)\n    def __radd__(self, o):\n        return self if o == 0 else NotImplemented\n\nprint(sum([V(1), V(2)]).n)', output: '3' }, { code: 'print("__radd__")', output: '__radd__' }] },
      ),
      po('f', 3, 'There is `__add__` but no `__iadd__`. What does this program show?', tight(`
class Total:
    def __init__(self, n):
        self.n = n

    def __add__(self, other):
        return Total(self.n + other)

    def __repr__(self):
        return f'Total({self.n})'

a = Total(1)
b = a
a += 5
print(a, b, a is b)
`), ['Without `__iadd__`, `a += 5` means `a = a + 5`: which name moves?']),
      po('g', 4, 'Python tries the right operand when the left one declines. What does this program show?', tight(`
class Num:
    def __init__(self, v):
        self.v = v

    def __add__(self, other):
        print('add')
        return Num(self.v + (other.v if isinstance(other, Num) else other))

    def __radd__(self, other):
        print('radd')
        return Num(other + self.v)

x = Num(1)
y = 2 + x
z = x + 2
print(y.v, z.v)
`), ['int.__add__(2, x) declines because x is not a number.']),
      mcq(
        'h',
        4,
        'This class defines `__eq__` and nothing about hashing. Which addition makes `len({Tag(\'a\'), Tag(\'a\')})` equal 1?\n```python\nclass Tag:\n    def __init__(self, name):\n        self.name = name\n    def __eq__(self, other):\n        return self.name == other.name\n```',
        [
          'Nothing: equal objects are hashed alike automatically',
          '`def __hash__(self): return id(self)`',
          '`__hash__ = None`',
          '`def __hash__(self): return hash(self.name)`',
        ],
        3,
        ['Equal objects must have equal hashes, and the hash should come from the fields `__eq__` compares.'],
        {
          checks: [
            { code: c(`
class Tag:
    def __init__(self, name):
        self.name = name
    def __eq__(self, other):
        return self.name == other.name

print(len({Tag('a'), Tag('a')}))
`), error: 'TypeError' },
            { code: c(`
class Tag:
    def __init__(self, name):
        self.name = name
    def __eq__(self, other):
        return self.name == other.name
    def __hash__(self):
        return id(self)

print(len({Tag('a'), Tag('a')}))
`), output: '2' },
            { code: c(`
class Tag:
    def __init__(self, name):
        self.name = name
    def __eq__(self, other):
        return self.name == other.name
    __hash__ = None

print(len({Tag('a'), Tag('a')}))
`), error: 'TypeError' },
            { code: c(`
class Tag:
    def __init__(self, name):
        self.name = name
    def __eq__(self, other):
        return self.name == other.name
    def __hash__(self):
        return hash(self.name)

print(len({Tag('a'), Tag('a')}))
`), output: '1' },
          ],
        },
      ),
    ],
  },
  // ------------------------------------------------------------ py-inheritance
  {
    concept: 'py-inheritance',
    lesson: {
      mentalModel:
        'class Child(Base) inherits and overrides; when you override __init__, call super().__init__(...) or the base setup never runs. With several bases Python lists the classes once, in the method resolution order (__mro__), and super() means the next class in that order for the object, not necessarily the parent. abc.ABC with @abstractmethod forces subclasses to supply methods. Duck typing and collections.abc check what an object can do, and typing.Protocol describes that shape for a type checker.',
      snippet: inheritSnippet,
      gotcha: 'An overriding __init__ replaces the base one; without super().__init__() the base attributes are never set.',
    },
    questions: [
      po('a', 1, 'The subclass extends the base method with `super()`. What does this program show?', c(`
class Base:
    def greet(self):
        return 'hi'

class Kid(Base):
    def greet(self):
        return super().greet() + '!'

print(Kid().greet(), Base().greet())
`), ['super() reaches the Base version.']),
      mcq(
        'b',
        2,
        'Both `X` and `Y` inherit from `Base`, and `class Q(X, Y)` is defined. What is `Q.__mro__`, using class names?',
        ['Q, X, Y, Base, object', 'Q, X, Base, Y, object', 'Q, Base, X, Y, object', 'Q, Y, X, Base, object'],
        0,
        ['Each class comes before its bases, and the bases keep the order you wrote them.'],
        { checks: [{ code: 'class Base: pass\nclass X(Base): pass\nclass Y(Base): pass\nclass Q(X, Y): pass\n\nprint([k.__name__ for k in Q.__mro__])', output: "['Q', 'X', 'Y', 'Base', 'object']" }] },
      ),
      po('c', 2, 'A chain of overrides, each calling `super()` at a different point. What does this program show?', tight(`
class A:
    def hi(self):
        print('A')

class B(A):
    def hi(self):
        super().hi()
        print('B')

class C(B):
    def hi(self):
        print('C')
        super().hi()

C().hi()
`), ['Follow the calls: which print comes before and which after the super() call?']),
      sa(
        'd',
        2,
        'A class has an abstract method that a subclass never implements. What exception type does creating an instance raise?',
        ['TypeError'],
        'text',
        ['Answer with the name of the exception.'],
        { checks: [{ code: 'from abc import ABC, abstractmethod\n\nclass S(ABC):\n    @abstractmethod\n    def f(self): ...\n\ntry:\n    S()\nexcept TypeError as e:\n    print(type(e).__name__)', output: 'TypeError' }] },
      ),
      fix(
        'e',
        3,
        'This should show `9`, but creating a `Square` raises an error. Which line is wrong?',
        c(`
from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self): ...

class Square(Shape):
    def __init__(self, s):
        self.s = s
    def aera(self):
        return self.s ** 2

print(Square(3).area())
`),
        [10],
        { line: 10, text: '    def area(self):' },
        '9',
        ['Compare the method names in Shape and Square letter by letter.'],
      ),
      multi(
        'f',
        3,
        'Which statements about `typing.Protocol` are true?',
        [
          'A class can satisfy a protocol without inheriting from it',
          'Python raises TypeError at call time when an argument does not match a protocol annotation',
          'isinstance with a protocol needs the protocol to be marked @runtime_checkable',
          'A runtime-checkable isinstance only checks that the method names exist',
          'A protocol class can be instantiated directly like any other class',
        ],
        [0, 2, 3],
        ['Python ignores annotations when it runs. Try each statement on a short example.'],
        {
          checks: [
            { code: 'from typing import Protocol\n\nclass P(Protocol):\n    def close(self) -> None: ...\n\nclass D:\n    def close(self) -> None: ...\n\nisinstance(D(), P)', error: 'TypeError' },
            { code: 'from typing import Protocol, runtime_checkable\n\n@runtime_checkable\nclass P(Protocol):\n    def close(self) -> None: ...\n\nclass D:\n    def close(self, extra, more): ...\n\nprint(isinstance(D(), P))', output: 'True' },
            { code: 'from typing import Protocol\n\nclass P(Protocol):\n    def close(self) -> None: ...\n\ndef use(x: P):\n    return 1\n\nprint(use(5))', output: '1' },
            { code: 'from typing import Protocol\n\nclass P(Protocol):\n    def close(self) -> None: ...\n\nP()', error: 'TypeError' },
          ],
        },
      ),
      po('g', 4, 'Two paths lead to `f`. What does this program show?', tight(`
class X:
    def f(self):
        return 'X'

class Y(X):
    pass

class Z(X):
    def f(self):
        return 'Z'

class W(Y, Z):
    pass

print(W().f())
`), ['Write out the MRO of W first: each class comes before its bases.']),
    ],
  },
  // ------------------------------------------------------------ py-dataclasses-enum
  {
    concept: 'py-dataclasses-enum',
    lesson: {
      mentalModel:
        '@dataclass writes __init__, __repr__ and __eq__ from the annotated fields, in order. Mutable defaults need field(default_factory=list); __post_init__ validates. frozen=True makes instances immutable and hashable, order=True adds comparisons, slots and kw_only are options. A field without a default cannot follow one with a default, also across inheritance. NamedTuple is an immutable tuple record. Enum names fixed constants compared by identity; IntEnum and StrEnum also act as int and str.',
      snippet: dataSnippet,
      gotcha: 'With the default eq=True a dataclass is unhashable; use frozen=True when it must be a dict key or set member.',
    },
    questions: [
      po('a', 1, 'The generated `__repr__` and `__eq__` use the fields. What does this program show?', c(`
from dataclasses import dataclass

@dataclass
class V:
    x: int
    y: int = 5

a, b, c = V(1), V(1, 5), V(1, 6)
print(a, a == b, a == c)
`), ['Equality compares every field.']),
      mcq(
        'b',
        2,
        'Which is the best fit for a small immutable record that you also want to unpack like a tuple (`x, y = p`)?',
        ['A dataclass with eq=True', 'A dict', 'NamedTuple', 'An Enum'],
        2,
        ['Try unpacking a plain dataclass instance.'],
        { checks: [{ code: 'from typing import NamedTuple\n\nclass P(NamedTuple):\n    x: int\n    y: int\n\nx, y = P(1, 2)\nprint(x, y)', output: '1 2' }, { code: 'from dataclasses import dataclass\n\n@dataclass\nclass P:\n    x: int\n    y: int\n\nx, y = P(1, 2)', error: 'TypeError' }] },
      ),
      po('c', 2, 'Each instance gets its own list from the factory. What does this program show?', c(`
from dataclasses import dataclass, field

@dataclass
class Bag:
    items: list = field(default_factory=list)
    n: int = 0

a, b = Bag(), Bag()
a.items.append(1)
a.n += 1
print(a, b)
`), ['Is the list shared between a and b?']),
      sa(
        'd',
        2,
        'Which keyword argument of `@dataclass` makes instances immutable? Give its name.',
        ['frozen', 'frozen=True'],
        'text',
        ['Assigning to a field afterwards raises FrozenInstanceError.'],
        { checks: [{ code: 'from dataclasses import dataclass, FrozenInstanceError\n\n@dataclass(frozen=True)\nclass P:\n    x: int\n\np = P(1)\ntry:\n    p.x = 2\nexcept FrozenInstanceError:\n    print("frozen")', output: 'frozen' }] },
      ),
      fb(
        'e',
        3,
        'Fill the blanks: make the jobs sortable and give each one its own list of tags. The program should show `1 []`.',
        c(`
from dataclasses import dataclass, field

@dataclass(___=True)
class Job:
    level: int
    tags: list = field(___=list)

jobs = [Job(3), Job(1)]
print(sorted(jobs)[0].level, jobs[0].tags)
`),
        [['order'], ['default_factory']],
        '1 []',
        ['One option adds < and friends; the other names a function that builds the default.'],
      ),
      fix(
        'f',
        3,
        'This should show `[\'x\']`, but creating the class raises an error. Which line is wrong?',
        c(`
from dataclasses import dataclass, field

@dataclass
class Post:
    title: str
    tags: list[str] = []

p = Post('a')
p.tags.append('x')
print(p.tags)
`),
        [6],
        { line: 6, text: '    tags: list[str] = field(default_factory=list)' },
        "['x']",
        ['A list default would be one object shared by every Post.'],
      ),
      po('g', 4, 'Members, aliases and an integer enum. What does this program show?', c(`
from enum import Enum, IntEnum

class Size(IntEnum):
    S = 1
    M = 2
    L = 3

class Mood(Enum):
    HAPPY = 1
    GLAD = 1
    SAD = 2

print(Size.M < Size.L, Size.L + 1, list(Mood), Mood.GLAD is Mood.HAPPY)
`), ['A second name for the same value is an alias for the first member.']),
      po('h', 4, 'A frozen dataclass cannot change, so `replace` makes a changed copy. What does this program show?', c(`
from dataclasses import dataclass, replace

@dataclass(frozen=True)
class Cfg:
    host: str
    port: int = 80

a = Cfg('x')
b = replace(a, port=8080)
print(a.port, b.port, a == b, a == replace(b, port=80))
`), ['`replace(obj, field=value)` copies every field except the ones you name.']),
    ],
  },
];
