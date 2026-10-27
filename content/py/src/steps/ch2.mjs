// Python Chapter 2 · Functions and classes (WP-PY-23). Arguments, scope and closures, decorators, classes, special methods,
// inheritance and protocols, dataclasses and enums. Every example is run by build-stage1.mjs on Pyodide (CPython 3.14).
// Facts checked against the tutorial (defining functions, classes), the data model (special method names), the functools,
// dataclasses, enum, abc and typing pages, and PEP 557. 3.12 / 3.14-only features are labelled in the text and kept out of the checks.
import { guess, explain, explainErr, watch, gotcha, recap, pydoc, pep } from '../lib.mjs';

// A code block written as a template literal: drops the leading newline and the trailing whitespace.
export const c = (s) => s.replace(/^\n/, '').replace(/\s+$/, '');

export const sources = {
  'py-arguments': [
    pydoc('tutorial/controlflow.html#defining-functions', 'Tutorial: defining functions'),
    pydoc('tutorial/controlflow.html#more-on-defining-functions', 'Tutorial: more on defining functions (default values, keyword arguments, special parameters)'),
    pydoc('reference/compound_stmts.html#function-definitions', 'Reference: function definitions'),
    pep(570, 'Python positional-only parameters'),
  ],
  'py-scope-closures': [
    pydoc('tutorial/classes.html#python-scopes-and-namespaces', 'Tutorial: Python scopes and namespaces'),
    pydoc('reference/executionmodel.html#resolution-of-names', 'Reference: resolution of names'),
    pydoc('faq/programming.html#why-do-lambdas-defined-in-a-loop-with-different-values-all-return-the-same-result', 'Programming FAQ: lambdas defined in a loop'),
    pydoc('faq/programming.html#why-am-i-getting-an-unboundlocalerror-when-the-variable-has-a-value', 'Programming FAQ: UnboundLocalError'),
  ],
  'py-decorators': [
    pydoc('reference/compound_stmts.html#function-definitions', 'Reference: function definitions (decorators)'),
    pydoc('library/functools.html#functools.wraps', 'functools.wraps'),
    pydoc('library/functools.html#functools.partial', 'functools.partial'),
    pep(318, 'Decorators for functions and methods'),
  ],
  'py-classes': [
    pydoc('tutorial/classes.html#a-first-look-at-classes', 'Tutorial: a first look at classes'),
    pydoc('tutorial/classes.html#class-and-instance-variables', 'Tutorial: class and instance variables'),
    pydoc('library/functions.html#property', 'Built-in property, classmethod and staticmethod'),
    pydoc('reference/datamodel.html#object.__repr__', 'Data model: object.__repr__'),
  ],
  'py-dunder': [
    pydoc('reference/datamodel.html#special-method-names', 'Data model: special method names'),
    pydoc('reference/datamodel.html#object.__eq__', 'Data model: rich comparison and __hash__'),
    pydoc('reference/datamodel.html#emulating-numeric-types', 'Data model: emulating numeric types (__add__, __radd__, __iadd__)'),
    pydoc('library/constants.html#NotImplemented', 'NotImplemented'),
  ],
  'py-inheritance': [
    pydoc('tutorial/classes.html#inheritance', 'Tutorial: inheritance'),
    pydoc('library/functions.html#super', 'Built-in super()'),
    pydoc('library/abc.html', 'abc: abstract base classes'),
    pydoc('library/typing.html#typing.Protocol', 'typing.Protocol'),
  ],
  'py-dataclasses-enum': [
    pydoc('library/dataclasses.html', 'dataclasses: data classes'),
    pydoc('library/enum.html', 'enum: support for enumerations'),
    pydoc('library/typing.html#typing.NamedTuple', 'typing.NamedTuple'),
    pep(557, 'Data classes'),
  ],
};

// ---------------------------------------------------------------- py-arguments
const arGuess = c(`
def total(*nums):
    return sum(nums)

print(total(1, 2, 3), total())
`);
const arGreet = c(`
def greet(name, greeting='Hello'):
    return f'{greeting}, {name}!'

print(greet('Ann'))
print(greet('Bo', greeting='Hi'))
print(greet(greeting='Yo', name='Cy'))

def tag(label):
    print('run', label)
    return label

print(greet(tag('Ann'), tag('Hi')))
`);
const arStars = c(`
def show(*args, **options):
    print(args, options)

def join(a, b, sep=','):
    return f'{a}{sep}{b}'

show(1, 2, sep='-')
pair, settings = (3, 4), {'sep': '-'}
print(join(*pair, **settings))
`);
const arSlash = c(`
def pack(a, /, b, *, c):
    return a, b, c

print(*pack(1, 2, c=3))
print(*pack(1, b=2, c=3))
`);
const arValues = c(`
words = ['pear', 'fig', 'apple']
print(sorted(words, key=lambda w: len(w)))
ops = {'double': lambda n: n * 2, 'neg': lambda n: -n}
name = 'double'
print(ops[name](6))
`);
const arMap = c(`
nums = [1, 2, 3]
print(list(map(str, nums)))
print(list(filter(lambda n: n % 2 == 0, nums)))
print([n * n for n in nums if n > 1])
`);
const arAnnot = c(`
def area(w: float, h: float = 1.0) -> float:
    return w * h

print(area(2, 3), 'return' in area.__annotations__)
`);
const arDefault = c(`
n = 1

def show(x=n):
    print(x)

n = 2
show()
`);
export const argSnippet = c(`
def describe(name, *tags, upper=False, **extra):
    label = name.upper() if upper else name
    return label, tags, extra

print(describe('ann', 'x', 'y', upper=True, age=30))
`);

// ---------------------------------------------------------------- py-scope-closures
const scGuess = c(`
def make_counter():
    count = 0
    def step():
        nonlocal count
        count += 1
        return count
    return step

c = make_counter()
print(c(), c(), make_counter()())
`);
const scLegb = c(`
x = 'global'

def outer():
    x = 'enclosing'
    def inner():
        return x
    return inner()

print(outer(), x, len(x))
`);
const scUnbound = c(`
total = 0

def add(n):
    total += n
    return total

add(5)
`);
const scGlobal = c(`
hits = 0

def record():
    global hits
    hits += 1

record()
record()
print(hits)
`);
const scClosure = c(`
def make_multiplier(n):
    def times(x):
        return x * n
    return times

double, triple = make_multiplier(2), make_multiplier(3)
print(double(10), triple(10))
n = 100
print(double(10))
`);
const scLate = c(`
funcs = [lambda: i for i in range(3)]
print([f() for f in funcs])
fixed = [lambda i=i: i for i in range(3)]
print([f() for f in fixed])
`);
const scClass = c(`
class Box:
    size = 3

    def grow(self):
        return size

Box().grow()
`);
export const scopeSnippet = c(`
def outer():
    msg = 'outer'
    def inner():
        nonlocal msg
        msg = 'changed'
    inner()
    return msg

print(outer())
msg = 'module'
print(msg)
`);


// ---------------------------------------------------------------- py-decorators
const dcGuess = c(`
def shout(f):
    def wrapper():
        return f().upper() + '!'
    return wrapper

@shout
def hello():
    return 'hi'

print(hello())
`);
const dcManual = c(`
def twice(f):
    def wrapper(x):
        return f(f(x))
    return wrapper

def inc(x):
    return x + 1

inc = twice(inc)
print(inc(5))
`);
const dcWraps = c(`
from functools import wraps

def logged(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        print('call', f.__name__, args)
        return f(*args, **kwargs)
    return wrapper

@logged
def add(a, b):
    return a + b

print(add(2, 3), add.__name__)
`);
const dcUpdate = c(`
from functools import update_wrapper

def inner():
    return 1

def outer():
    return 2

inner.tag = 'inner'
outer.tag = 'outer'
update_wrapper(outer, inner)
print(outer.tag, outer.__wrapped__ is inner, outer())
`);
const dcArgs = c(`
def repeat(times):
    def decorate(f):
        def wrapper(*args):
            for _ in range(times):
                f(*args)
        return wrapper
    return decorate

@repeat(2)
def say(word):
    print(word)

say('hey')
`);
const dcStack = c(`
def tag(name):
    def decorate(f):
        return lambda: f'<{name}>' + f() + f'</{name}>'
    return decorate

@tag('b')
@tag('i')
def word():
    return 'hi'

print(word())
`);
const dcPartial = c(`
from functools import partial

def power(base, exp):
    return base ** exp

square = partial(power, exp=2)
cube = partial(power, exp=3)
print(square(5), cube(2))
print(square.func.__name__, square.keywords)
`);
const dcRegister = c(`
def register(f):
    print('registering', f.__name__)
    return f

@register
def alpha():
    return 1

print('defined')
`);
export const decSnippet = c(`
def shout(f):
    def wrapper(name):
        return f(name).upper() + '!'
    return wrapper

@shout
def hello(name):
    return 'hello ' + name

print(hello('ann'), hello.__name__)
`);

// ---------------------------------------------------------------- py-classes
const clGuess = c(`
class Dog:
    def __init__(self, name):
        self.name = name

    def bark(self):
        return self.name + ' says woof'

d = Dog('Rex')
print(d.bark(), Dog.bark(d))
`);
const clAccount = c(`
class Account:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def deposit(self, amount):
        self.balance += amount
        return self.balance

acct = Account('Ann')
print(acct.deposit(50), acct.deposit(25), acct.owner)
`);
const clBound = c(`
class Light:
    def __init__(self):
        self.on = False

    def flip(self):
        self.on = not self.on
        return self.on

lamp = Light()
flip = lamp.flip
print(flip(), flip(), Light.flip(lamp))
`);
const clAttrs = c(`
class Cart:
    items = []
    tax = 0.2

    def __init__(self, owner):
        self.owner = owner

a, b = Cart('x'), Cart('y')
a.items.append('tea')
a.tax = 0.5
print(b.items, b.tax, Cart.tax, a.tax)
setattr(b, 'tax', 0.3)
print(getattr(b, 'tax'), hasattr(b, 'zip'), vars(b))
`);
const clProp = c(`
class Circle:
    def __init__(self, r):
        self._r = r
    @property
    def r(self):
        return self._r
    @r.setter
    def r(self, value):
        if value < 0:
            raise ValueError('negative')
        self._r = value
c = Circle(2)
c.r = 5
print(c.r)
`);
const clKinds = c(`
class Temp:
    def __init__(self, c):
        self.c = c
    @classmethod
    def from_f(cls, f):
        return cls((f - 32) * 5 / 9)
    @staticmethod
    def is_valid(c):
        return c >= -273.15

print(Temp.from_f(212).c, Temp.is_valid(-300))
`);
const clRepr = c(`
class Engine:
    def __init__(self, hp):
        self.hp = hp

    def __repr__(self):
        return f'Engine({self.hp})'

class Car:
    def __init__(self, hp):
        self.engine = Engine(hp)

car = Car(90)
print(car.engine, [car.engine], car.engine.hp)
`);
const clMangle = c(`
class Vault:
    def __init__(self):
        self.__secret = 42

v = Vault()
print(hasattr(v, '__secret'), v._Vault__secret)
`);
export const classSnippet = c(`
class Counter:
    count = 0

    def __init__(self):
        Counter.count += 1
        self.id = Counter.count

a, b = Counter(), Counter()
print(a.id, b.id, Counter.count)
`);

// ---------------------------------------------------------------- py-dunder
const duGuess = c(`
class Money:
    def __init__(self, cents):
        self.cents = cents
    def __add__(self, other):
        return Money(self.cents + other.cents)
    def __repr__(self):
        return f'Money({self.cents})'

print(Money(5) + Money(7))
`);
const duBasket = c(`
class Basket:
    def __init__(self, *items):
        self.items = list(items)
    def __len__(self):
        return len(self.items)
    def __getitem__(self, i):
        return self.items[i]
    def __contains__(self, x):
        return x in self.items

b = Basket('tea', 'jam')
print(len(b), b[0], 'jam' in b, bool(Basket()))
`);
const duRepr = c(`
class Version:
    def __init__(self, text):
        self.text = text
    def __repr__(self):
        return f'Version({self.text!r})'
    def __str__(self):
        return 'v' + self.text

v = Version('1.2')
print(v, [v], f'{v!r}', str(v))
`);
const duEq = c(`
class Pt:
    def __init__(self, x, y):
        self.x, self.y = x, y
    def __eq__(self, other):
        return (self.x, self.y) == (other.x, other.y)
    def __hash__(self):
        return hash((self.x, self.y))

print(Pt(1, 2) == Pt(1, 2), len({Pt(1, 2), Pt(1, 2)}), Pt(1, 2) != Pt(2, 1))
`);
const duNotImpl = c(`
class Money:
    def __init__(self, cents):
        self.cents = cents
    def __eq__(self, other):
        if not isinstance(other, Money):
            return NotImplemented
        return self.cents == other.cents
    def __lt__(self, other):
        if not isinstance(other, Money):
            return NotImplemented
        return self.cents < other.cents

print(Money(1) == Money(1), Money(1) == 1, sorted([Money(3), Money(1)])[0].cents)
`);
const duRadd = c(`
class Vec:
    def __init__(self, *xs):
        self.xs = list(xs)
    def __add__(self, other):
        return Vec(*[a + b for a, b in zip(self.xs, other.xs)])
    def __radd__(self, other):
        return self if other == 0 else NotImplemented

a, b = Vec(1, 2), Vec(10, 20)
print((a + b).xs, sum([a, b]).xs)
`);
const duIadd = c(`
class Stack:
    def __init__(self):
        self.items = []
    def __iadd__(self, x):
        self.items.append(x)
        return self

s = Stack()
t = s
s += 1
s += 2
print(t.items, s is t)
`);
const duHash = c(`
class P:
    def __eq__(self, other):
        return True

print({P(): 1})
`);
export const dunderSnippet = c(`
class Temp:
    def __init__(self, deg):
        self.deg = deg
    def __repr__(self):
        return f'Temp({self.deg})'
    def __lt__(self, other):
        return self.deg < other.deg

temps = [Temp(30), Temp(10), Temp(20)]
print(min(temps), sorted(temps))
`);

// ---------------------------------------------------------------- py-inheritance
const inGuess = c(`
class Animal:
    def sound(self):
        return '...'
    def speak(self):
        return f'{self.sound()}!'

class Dog(Animal):
    def sound(self):
        return 'Woof'

print(Dog().speak(), Animal().speak())
`);
const inSuper = c(`
class Base:
    def __init__(self, name):
        self.name = name

class Child(Base):
    def __init__(self, name, age):
        super().__init__(name)
        self.age = age

c = Child('Ann', 9)
print(c.name, c.age, isinstance(c, Base), issubclass(Child, Base))
`);
const inMro = c(`
class A:
    def who(self):
        return 'A'
class B(A):
    def who(self):
        return 'B' + super().who()
class C(A):
    def who(self):
        return 'C' + super().who()
class D(B, C):
    pass

print(D().who(), [k.__name__ for k in D.__mro__])
`);
const inAbc = c(`
from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self): ...

class Sq(Shape):
    def __init__(self, s):
        self.s = s
    def area(self):
        return self.s ** 2

print(Sq(3).area(), isinstance(Sq(1), Shape))
`);
const inDuck = c(`
from collections.abc import Iterable, Sized

class Row:
    def __iter__(self):
        return iter([1, 2])
    def __len__(self):
        return 2

print(isinstance(Row(), Iterable), isinstance(Row(), Sized))
print(isinstance(5, Iterable), isinstance([], Sized))
`);
const inProto = c(`
from typing import Protocol, runtime_checkable

@runtime_checkable
class Closeable(Protocol):
    def close(self) -> None: ...

class Door:
    def close(self) -> None:
        print('closed')

d = Door()
print(isinstance(d, Closeable))
d.close()
`);
const inGotcha = c(`
class Base:
    def __init__(self):
        self.ready = True

class Child(Base):
    def __init__(self):
        self.extra = 1

print(Child().ready)
`);
export const inheritSnippet = c(`
class Logged:
    def save(self):
        return 'log+' + super().save()

class Store:
    def save(self):
        return 'saved'

class Db(Logged, Store):
    pass

print(Db().save(), [k.__name__ for k in Db.__mro__])
`);

// ---------------------------------------------------------------- py-dataclasses-enum
const deGuess = c(`
from dataclasses import dataclass

@dataclass
class P:
    x: int
    y: int = 0

print(P(1), P(1) == P(1, 0))
`);
const deBasic = c(`
from dataclasses import dataclass, asdict

@dataclass
class Item:
    name: str
    price: float
    qty: int = 1

i = Item('tea', 2.5)
print(i, i == Item('tea', 2.5, 1), i.price * i.qty)
print(asdict(i))
`);
const deFactory = c(`
from dataclasses import MISSING, dataclass, field, fields

@dataclass
class Cart:
    owner: str
    items: list[str] = field(default_factory=list)

a, b = Cart('x'), Cart('y')
a.items.append('tea')
print(a, b)
print([(f.name, f.default_factory is MISSING) for f in fields(Cart)])
`);
const deOptions = c(`
from dataclasses import dataclass

@dataclass(frozen=True, order=True)
class Ver:
    major: int
    minor: int = 0
    def __post_init__(self):
        if self.major < 0:
            raise ValueError('negative')

print(Ver(1, 2) < Ver(1, 10))
print(sorted([Ver(2), Ver(1, 5)]))
`);
const deOrderErr = c(`
from dataclasses import dataclass

@dataclass
class Base:
    tag: str = 'x'

@dataclass
class Child(Base):
    size: int
`);
const deNamedTuple = c(`
from typing import NamedTuple

class Pt(NamedTuple):
    x: int
    y: int

p = Pt(1, 2)
x, y = p
print(p, p[0], x + y, p._replace(x=9))
`);
const deEnum = c(`
from enum import Enum, IntEnum, auto

class Color(Enum):
    RED = auto()
    GREEN = auto()
    CRIMSON = 1

class Level(IntEnum):
    LOW = 1
    HIGH = 3

print(Color.RED, Color.RED.name, Color.RED.value, Color(2), Color['RED'])
print(list(Color), Level.HIGH > 2, Color.RED is Color(1), Color.CRIMSON)
`);
const deGotcha = c(`
from dataclasses import dataclass

@dataclass
class P:
    x: int

print({P(1): 'a'})
`);
export const dataSnippet = c(`
from dataclasses import dataclass, field

@dataclass(order=True)
class Task:
    priority: int
    name: str = field(compare=False)

tasks = [Task(3, 'c'), Task(1, 'a'), Task(2, 'b')]
print(sorted(tasks)[0].name, max(tasks).name)
`);

export default {
  'py-arguments': [
    guess('A function gathers any number of arguments with `*nums`. What does this program show?', arGuess, ['6 0', '6, then an error on the empty call', '[1, 2, 3] []'], 0, '`*nums` gathers every extra positional argument into a tuple. With no arguments the tuple is empty, and `sum` of an empty tuple is 0.', '6 0'),
    explain(
      'Positional, keyword and default arguments',
      'A call can pass arguments by position or by name. `greet(\'Ann\')` fills `name` by position and leaves `greeting` at its default. `greet(\'Bo\', greeting=\'Hi\')` names the second one, and keyword arguments may come in any order. They must follow the positional ones, or the call is a `SyntaxError` and nothing runs. A parameter can be filled only once: `greet(\'Ann\', name=\'Bo\')` raises `TypeError`. The program shows `Hello, Ann!`, then `Hi, Bo!`, then `Yo, Cy!`. Arguments are worked out from left to right before the call itself runs, and a call inside the brackets finishes first: in the last line `tag(\'Ann\')` runs, then `tag(\'Hi\')`, and only then `greet`.',
      arGreet,
      'Hello, Ann!\nHi, Bo!\nYo, Cy!\nrun Ann\nrun Hi\nHi, Ann!',
    ),
    explain(
      '*args and **kwargs',
      'A parameter written `*args` collects the extra positional arguments into a tuple; `**options` collects the extra keyword arguments into a dict, in the order they were passed. The same stars work in a call the other way round: `f(*pair)` spreads a sequence into positional arguments and `f(**settings)` spreads a dict into keyword arguments. A wrapper that hands everything on is written `f(*args, **kwargs)`. The program shows `(1, 2) {\'sep\': \'-\'}` and then `3-4`.',
      arStars,
      "(1, 2) {'sep': '-'}\n3-4",
    ),
    explain(
      'Positional-only and keyword-only',
      'In a parameter list, a bare `/` closes the positional-only parameters and a bare `*` (or `*args`) opens the keyword-only ones. Before the `/` an argument must be passed by position; after the `*` it must be passed by name. The built-in `sorted(items, key=len)` works but `sorted(items, len)` raises `TypeError`, because `key` is keyword-only. Libraries use this to keep names out of their promise or to force readable calls. The program shows `1 2 3` twice.',
      arSlash,
      '1 2 3\n1 2 3',
    ),
    explain(
      'Functions are values',
      'A function is an object like any other: a name can point at it, it can sit in a dict, and it can be passed to another function. The bare name `len` is the function; `len(x)` is a call. `lambda w: len(w)` makes a small unnamed function from one expression. The `key=` argument of `sorted`, `min` and `max` takes such a function, and a dict of functions replaces a long `if/elif` chain. The program shows `[\'fig\', \'pear\', \'apple\']` and then `12`.',
      arValues,
      "['fig', 'pear', 'apple']\n12",
    ),
    explain(
      'map, filter and comprehensions',
      '`map(f, items)` calls `f` on each item and `filter(f, items)` keeps the items for which `f` is true. Each returns a lazy object, one that works out values only when asked, so `list(...)` asks for all of them. A comprehension says the same thing and most Python code prefers it; `map` is handy when you already have a named function such as `str`. The program shows `[\'1\', \'2\', \'3\']`, then `[2]`, then `[4, 9]`.',
      arMap,
      "['1', '2', '3']\n[2]\n[4, 9]",
    ),
    explain(
      'Annotations',
      'Parameters and results can carry annotations: `w: float` after the name, `-> float` before the colon. They are labels for readers, editors and type checkers; Python stores them in `__annotations__` and never checks them, so `area(2, 3)` with ints still works. A default goes after the annotation. Chapter 4 returns to type hints. The program shows `6 True`.',
      arAnnot,
      '6 True',
    ),
    watch('Run it. `name` takes `\'ann\'` by position, `tags` collects `\'x\'` and `\'y\'` into a tuple, `upper` can only be named because it comes after `*tags`, and `extra` collects `age=30`. The result is `(\'ANN\', (\'x\', \'y\'), {\'age\': 30})`. Remove `upper=True` and predict the first item.'),
    gotcha(
      'A default is worked out once, when `def` runs, not at every call. Here `x` was fixed at 1, so the later `n = 2` changes nothing. With a list or dict as default, that single object is shared by every call, as Chapter 1 showed. JavaScript evaluates defaults at each call, so the habit does not carry over. The Python idiom is `None` as the default and a fresh object built inside the body. When `None` is itself a value callers may pass, make a private marker, `MISSING = object()`, use it as the default and test `default is MISSING`: no caller passes that object by accident.',
      arDefault,
      '1',
    ),
    recap(
      'Arguments go by position or by name; `*args` gathers extra positional ones into a tuple and `**kwargs` extra keyword ones into a dict. In a call, the same stars spread a sequence or dict.',
      '`/` marks positional-only and `*` marks keyword-only parameters; breaking either gives `TypeError`.',
      'Functions are values: pass them, store them, use them as `key=`. Defaults are evaluated once, at `def` time.',
    ),
  ],
  'py-scope-closures': [
    guess('Each call to `make_counter` builds a function that remembers a count. What does this program show?', scGuess, ['1 1 1', '1 2 1', '1 2 3'], 1, '`step` keeps its own `count` alive between calls, so the first counter gives 1 then 2. `make_counter()` builds a new `count` and a new function, so its first call gives 1 again.', '1 2 1'),
    explain(
      'Where Python looks for a name',
      'When a function uses a name, Python searches four places in order: the function itself (Local), any functions around it (Enclosing), the module (Global), then the built-ins (Built-in). The first match wins. Functions, classes, modules and comprehensions make a new scope: an `if` or `for` block does not, so a name assigned inside a loop is still there afterwards. `inner` finds `x` in `outer`, not the module. The program shows `enclosing global 6`.',
      scLegb,
      'enclosing global 6',
    ),
    explainErr(
      'Assigning makes a name local',
      'Python decides a name is local to a function if the function assigns it anywhere, `+=` included. The decision covers the whole body, so `total += n` first tries to read a local `total` that has no value yet, and raises `UnboundLocalError`, a kind of `NameError`. Merely reading a module name inside a function is fine; only assigning makes it local. The fix is to pass the value in and return the result, or to declare the name.',
      scUnbound,
      'UnboundLocalError',
    ),
    explain(
      'global and nonlocal',
      'To rebind a module-level name from inside a function, declare it with `global name` first; to rebind a variable of an enclosing function, use `nonlocal name`. Without the declaration, assignment creates a local. Reading never needs a declaration, and changing an object in place (`items.append(x)`) is not rebinding, so it needs none either. Prefer returning values to `global`: shared state is hard to test. The program shows `2`.',
      scGlobal,
      '2',
    ),
    explain(
      'Closures keep their variables',
      'A closure is a function that remembers variables from the function that made it, even after that function has returned. `times` uses `n` from `make_multiplier`; each call of `make_multiplier` creates a fresh `n`, so `double` and `triple` do not disturb each other. Setting a module-level `n = 100` afterwards changes nothing, because `times` uses its own enclosing `n`. The program shows `20 30` and then `20`. A closure is a light alternative to a class holding one value.',
      scClosure,
      '20 30\n20',
    ),
    explain(
      'Late binding in loops',
      'A closure looks the variable up when it is called, not when it was defined. All three lambdas share the one `i` of the comprehension, and by the time they are called it holds 2. A default value is worked out at definition time, so `lambda i=i: i` stores the current value in each function. The program shows `[2, 2, 2]` and then `[0, 1, 2]`. In JavaScript, `let` in a `for` gives each pass its own variable; Python has no such rule.',
      scLate,
      '[2, 2, 2]\n[0, 1, 2]',
    ),
    watch('Run it. `nonlocal msg` lets `inner` rebind the `msg` of `outer`, so `outer()` returns `changed`. The module-level `msg` is a different variable and stays `module`. Delete the `nonlocal` line and predict what `outer()` returns.'),
    gotcha(
      'The body of a class is not a scope that methods can see. `size` is a name in the class body, but `grow` searches its own locals, the module and the built-ins, and skips the class, so the call raises `NameError`. Reach a class attribute as `self.size` or `Box.size`. A comprehension in a class body has the same limit: only its first `for` iterable is looked up in the class, so `[n * size for n in range(3)]` in `Box` raises `NameError` for `size`. Python has no `this` that finds names for you: `self` is an ordinary parameter, written out.',
      scClass,
      { error: 'NameError' },
    ),
    recap(
      'Names are looked up Local, Enclosing, Global, Built-in. Assigning anywhere in a function makes the name local to all of it, which is why reading it first raises `UnboundLocalError`.',
      '`global` and `nonlocal` let a function rebind an outer name. Changing an object in place needs neither.',
      'A closure remembers its enclosing variables and reads them when called, so loop-made lambdas share one variable unless you pass it as a default.',
    ),
  ],
  'py-decorators': [
    guess('A decorator sits above a function. What does this program show?', dcGuess, ['hi', 'HI!', 'A function object'], 1, 'The `@shout` line means `hello = shout(hello)`. The name `hello` now points at `wrapper`, which calls the old function, upper-cases the result and adds `!`.', 'HI!'),
    explain(
      'A decorator replaces a function',
      'A decorator is a function that takes a function and returns a function. Writing `@twice` on the line above `def inc` means exactly `inc = twice(inc)` once the `def` has run: the name `inc` is rebound to whatever `twice` returned, here `wrapper`. The wrapper calls the original `f` twice, because `f` is remembered by the closure. The program writes the assignment by hand and shows `7`; with the `@` form it would be the same.',
      dcManual,
      '7',
    ),
    explain(
      'Wrapping any function, and functools.wraps',
      'A general wrapper takes `*args, **kwargs` and passes them on, so it fits any function, and on a method `self` arrives as the first item of `args`. It should return the original\'s result. (`from functools import wraps` brings one name out of a module.) A bare wrapper hides the original\'s `__name__` and docstring; `@wraps(f)` from `functools` copies them across and stores the original as `__wrapped__`. The program shows `call add (2, 3)` and then `5 add`; without `wraps` the second line would end in `wrapper`.',
      dcWraps,
      'call add (2, 3)\n5 add',
    ),
    explain(
      'Attributes on functions, and update_wrapper',
      'A function is an object, so it can carry attributes: `inner.tag = \'inner\'` stores a value on it. Decorators use this to hang extras on a wrapper, such as a `cache_clear` function. `wraps(f)` is `update_wrapper(wrapper, f)` in decorator form. It copies `__name__` and the docstring, sets `__wrapped__`, and also merges the attributes of `f` (its `__dict__`) into the wrapper, replacing wrapper attributes of the same name. So an attribute the wrapper set before the call is lost when `f` has one of that name; one set after the call stays. The program shows `inner True 2`: the call still runs the wrapper\'s own code.',
      dcUpdate,
      'inner True 2',
    ),
    explain(
      'Decorators that take arguments',
      '`@repeat(2)` first calls `repeat(2)`, and the result, a function waiting for the function to wrap, is then applied as the decorator. That makes three layers: the outer takes the settings, the middle takes the function, the inner is the wrapper that runs on each call. Forgetting a layer is the usual mistake: `@repeat` without parentheses would pass `say` in as `times`. The program shows `hey` twice.',
      dcArgs,
      'hey\nhey',
    ),
    explain(
      'Stacked decorators',
      'With two decorators, the one nearest the `def` is applied first and the one above wraps the result: `@tag(\'b\')` over `@tag(\'i\')` means `word = tag(\'b\')(tag(\'i\')(word))`. Read the stack from the bottom up when you build it, and from the top down when it runs. The program shows `<b><i>hi</i></b>`: the italic tag was added first, so it sits inside.',
      dcStack,
      '<b><i>hi</i></b>',
    ),
    explain(
      'functools.partial: fixing some arguments',
      '`partial(power, exp=2)` builds a new callable that calls `power` with `exp=2` already filled in. It is not a decorator, but it is the same idea of building a function from a function, and it saves writing a one-line wrapper. The new object keeps what it was built from in `.func` and `.keywords`. The program shows `25 8` and then `power {\'exp\': 2}`.',
      dcPartial,
      "25 8\npower {'exp': 2}",
    ),
    watch('Run it. `hello` is now `wrapper`, so `hello(\'ann\')` shows `HELLO ANN!` and `hello.__name__` is `wrapper`. Add `from functools import wraps` and `@wraps(f)` above `def wrapper` and predict how the second item changes.'),
    gotcha(
      'A decorator runs once, when the `def` statement runs, not at each call. The program shows `registering alpha` before `defined`, although `alpha` is never called. Frameworks use this to build registries, such as web routes. Two typical slips: forgetting `return wrapper` (the name becomes `None`) and forgetting to return the result inside the wrapper (every call gives `None`).',
      dcRegister,
      'registering alpha\ndefined',
    ),
    recap(
      '`@d` above `def f` means `f = d(f)`, run once when the `def` is executed. The decorator returns the function that replaces `f`.',
      'Write wrappers as `(*args, **kwargs)`, return the original\'s result and use `@wraps(f)`. A decorator with settings has an extra outer layer: `@d(3)` is `d(3)(f)`.',
      'Stacked decorators apply from the bottom up. `partial(f, x=1)` builds a callable with some arguments fixed.',
      '`wraps(f)` is `update_wrapper(wrapper, f)`: it copies the name and docstring and merges `f`\'s attributes into the wrapper, replacing those it set earlier.',
    ),
  ],
  'py-classes': [
    guess('A method is called through an instance and through the class. What does this program show?', clGuess, ['Rex says woof Rex says woof', 'Rex says woof Dog says woof', 'An error: bark takes no argument'], 0, '`d.bark()` is the same as `Dog.bark(d)`: Python passes the instance as the first argument, which the method calls `self`. Both lines build the same text.', 'Rex says woof Rex says woof'),
    explain(
      'A class makes objects',
      'A class is a recipe for objects. Calling `Account(\'Ann\')` makes a new, empty object and runs `__init__` on it, with the new object passed as `self`. Inside, `self.owner = owner` stores a value on that one object. Every method has `self` as its first parameter and you write it out; Python never adds it silently, unlike `this` in JavaScript or Java. The program shows `50 75 Ann`.',
      clAccount,
      '50 75 Ann',
    ),
    explain(
      'Bound methods',
      '`lamp.flip` without parentheses is a bound method: the function with `lamp` already attached as `self`. You can store it and call it later, and it still changes `lamp`. `Light.flip(lamp)` is the same call written the long way. This is why a method can be passed as a callback: it carries its object. The program shows `True False True`, because the third call flips the lamp back on.',
      clBound,
      'True False True',
    ),
    explain(
      'Class attributes and instance attributes',
      'A name assigned in the class body belongs to the class and is shared; a name assigned on `self` belongs to one object. Looking up `b.tax` checks the object first, then the class. Assigning `a.tax = 0.5` creates a new attribute on `a` only (`del a.tax` removes it and uncovers the class value again), but `a.items.append(...)` changes the one shared list. The program shows `[\'tea\'] 0.2 0.2 0.5`: `b` sees the shared list change but not the new `tax`. When the name is held in a string, `getattr(b, \'tax\')` reads the attribute, `setattr(b, \'tax\', 0.3)` sets it, `hasattr(b, \'zip\')` asks whether it exists, and `vars(b)` is the object\'s own attributes as a dict.',
      clAttrs,
      "['tea'] 0.2 0.2 0.5\n0.3 False {'owner': 'y', 'tax': 0.3}",
    ),
    explain(
      'property: methods that read like attributes',
      '`@property` lets a method be read like an attribute, without parentheses, so you can start with a plain attribute and add checks later without changing callers. A matching `@r.setter` runs when someone assigns: `c.r = 5` calls it with 5, and here it refuses negative values by raising `ValueError` (`raise` signals an error; Chapter 3 explains). Without a setter the property is read-only. A single leading underscore (`_r`) marks the stored value as internal by convention. The program shows `5`.',
      clProp,
      '5',
    ),
    explain(
      'classmethod and staticmethod',
      '`@classmethod` receives the class as `cls` instead of an object, which makes it a second constructor: `Temp.from_f(212)` builds a `Temp` from another unit. In a subclass, `cls` is the subclass. `@staticmethod` receives nothing special: it is a plain function that lives in the class for tidiness, and you call it on the class or an object. The program shows `100.0 False`.',
      clKinds,
      '100.0 False',
    ),
    explain(
      '__repr__ and composition',
      '`__repr__` returns the text shown inside lists and by the debugger, and by `print()` too unless the class also defines `__str__` (next lesson); without it you get an unhelpful `<__main__.Engine object at 0x…>` with a memory address. Aim for text that looks like the code that rebuilds the object. The example also shows composition: a `Car` has an `Engine` in an attribute. Prefer "has a" to inheritance when you only need to use another object\'s behaviour. The program shows `Engine(90) [Engine(90)] 90`.',
      clRepr,
      'Engine(90) [Engine(90)] 90',
    ),
    watch('Run it. `Counter.count` is one number on the class, raised each time an object is made; `self.id` is a separate value on each object. Change `Counter.count += 1` to `self.count += 1` and predict what `Counter.count` is at the end.'),
    gotcha(
      'Python has no access modifiers. A name with one leading underscore is internal by agreement only. A name with two leading underscores, such as `__secret`, is renamed to `_Vault__secret` inside the class so subclasses do not clash with it by accident; it is not a lock. `hasattr(v, \'__secret\')` asks whether the object has an attribute of that name. The program shows `False 42`: the plain name is gone but the renamed one is readable. If you come from Java or C++, expect to rely on naming and review, not on the language.',
      clMangle,
      'False 42',
    ),
    recap(
      'A class makes objects; `__init__` sets them up and `self` is the object, written out in every method. `obj.m()` is `Class.m(obj)`.',
      'Names set in the class body are shared; names set on `self` belong to one object, and assigning through an object creates its own attribute. A shared list in the class body is shared by every object.',
      '`property`, `classmethod` and `staticmethod` change how a method is called. Give classes a `__repr__`, prefer has-a to is-a, and use `_name` for internal names.',
    ),
  ],
  'py-dunder': [
    guess('A class defines `__add__`. What does this program show?', duGuess, ['Money(12)', '12', 'An error'], 0, '`Money(5) + Money(7)` calls `Money(5).__add__(Money(7))`, which builds a new `Money`. `print()` then uses `__repr__`, since there is no `__str__`.', 'Money(12)'),
    explain(
      'Syntax calls special methods',
      'Methods named with double underscores on both sides are special methods ("dunder" for double underscore). Python calls them for you: `len(x)` calls `x.__len__()`, `x[i]` calls `__getitem__`, `y in x` calls `__contains__`, `bool(x)` calls `__bool__` and falls back to `__len__` (zero is false), and `x(...)` calls `__call__`. Python looks them up on the class, never on the object. The program shows `2 tea True False`.',
      duBasket,
      '2 tea True False',
    ),
    explain(
      '__repr__ and __str__',
      '`__repr__` is for programmers: debugging output and the display inside containers. `__str__` is for readers: `print()` and `str()` use it. If only `__repr__` exists, `str()` falls back to it, so write `__repr__` first. `!r` in an f-string asks for the repr. The program shows `v1.2 [Version(\'1.2\')] Version(\'1.2\') v1.2`: the list shows the repr of its items even when `print()` of the object itself shows the `__str__`.',
      duRepr,
      "v1.2 [Version('1.2')] Version('1.2') v1.2",
    ),
    explain(
      '__eq__ and __hash__',
      '`==` calls `__eq__`; without one, `==` means identity. Sets and dict keys need a hash too, and objects that are equal must have equal hashes. So a class that defines `__eq__` and no `__hash__` becomes unhashable, which Python does on purpose. Build the hash from the same fields that `__eq__` compares, usually `hash((self.x, self.y))`. Mutable fields make a poor hash. The program shows `True 1 True`.',
      duEq,
      'True 1 True',
    ),
    explain(
      'Ordering and NotImplemented',
      'When an operator does not know the other operand\'s type, return `NotImplemented` (a special value, not an exception). Python then tries the other operand\'s reflected method and, if that also declines, falls back to identity for `==` and raises `TypeError` for `<`. That is why `Money(1) == 1` is `False`, not an error. `NotImplemented` is not a truth value: testing it in an `if` raises `TypeError` in 3.14 (a warning before), so return it and never test it. `sorted` and `min` need only `__lt__`. The program shows `True False 1`.',
      duNotImpl,
      'True False 1',
    ),
    explain(
      'Arithmetic: __add__, __radd__, __iadd__',
      '`a + b` calls `a.__add__(b)`. If that is missing or returns `NotImplemented`, Python tries `b.__radd__(a)`, with the operands swapped back: this is how `3 + x` works. The built-in `sum` starts from the number 0, so `sum` of your own objects needs `__radd__` to accept 0. The program shows `[11, 22] [11, 22]`. In-place `a += b` calls `__iadd__` if there is one and otherwise rebinds `a` to the result of `a + b`.',
      duRadd,
      '[11, 22] [11, 22]',
    ),
    explain(
      '__iadd__ changes the object',
      'When `__iadd__` exists, `s += 1` calls it and then rebinds `s` to whatever it returns; returning `self` keeps the same object, so every other name for it sees the change, exactly like `list +=` in Chapter 1. Without `__iadd__`, `+=` builds a new object with `__add__` and only `s` moves. The program shows `[1, 2] True`.',
      duIadd,
      '[1, 2] True',
    ),
    watch('Run it. `min` and `sorted` compare the `Temp` objects with `<`, which calls `__lt__`; `print()` of the list uses `__repr__`. Rename `__lt__` to `__le__` and predict what happens.'),
    gotcha(
      'A class that defines `__eq__` and leaves out `__hash__` gets `__hash__ = None`, so its instances cannot go in a set or be a dict key: the last line raises `TypeError: unhashable type`. Java has the same pairing rule for `equals` and `hashCode`; Python enforces it by taking away the hash. Define both, or keep the object mutable and unhashable on purpose.',
      duHash,
      { error: 'TypeError' },
    ),
    recap(
      'Special methods are how syntax reaches your class: `len`, `[]`, `in`, `bool`, calls, `==`, `<` and `+` each map to one. Python looks them up on the class.',
      'Write `__repr__` for debugging; add `__str__` only when display text differs. `__eq__` without `__hash__` makes instances unhashable.',
      'Return `NotImplemented` for operand types you do not handle. `__radd__` handles `other + self`; `__iadd__` mutates and returns `self`.',
    ),
  ],
  'py-inheritance': [
    guess('`Dog` overrides one method of `Animal`. What does this program show?', inGuess, ['Woof! ...!', '...! ...!', 'Woof! Woof!'], 0, '`speak` is inherited, but `self.sound()` looks for `sound` on the object\'s own class first. A `Dog` finds its own, an `Animal` finds the base one.', 'Woof! ...!'),
    explain(
      'Subclasses and super()',
      'A subclass is written `class Child(Base)`. It inherits every attribute and method of `Base`, and defines its own to override them. When `__init__` is overridden, call `super().__init__(...)` to run the base setup, or the base attributes are never created. `isinstance(c, Base)` is true for objects of subclasses too, and `issubclass` asks the same of classes. The program shows `Ann 9 True True`.',
      inSuper,
      'Ann 9 True True',
    ),
    explain(
      'Method resolution order',
      'With several bases, Python lists the classes once in a fixed order, the method resolution order (MRO), kept in `__mro__`: each class comes before its bases and the bases keep the order you wrote them. `super()` means "the next class after this one in the MRO of the object", not "the parent". So in `D(B, C)`, `B`\'s `super().who()` reaches `C`, not `A` (`pass` is a statement that does nothing, for a body with no lines). The program shows `BCA [\'D\', \'B\', \'C\', \'A\', \'object\']`. Java has single inheritance plus interfaces; Python allows mixins this way.',
      inMro,
      "BCA ['D', 'B', 'C', 'A', 'object']",
    ),
    explain(
      'Abstract base classes',
      'An abstract base class names methods that every subclass must supply. Inherit from `abc.ABC` and mark them with `@abstractmethod` (the `...` after `def area(self):` is a placeholder body, like `pass`). A class that still has an unimplemented abstract method cannot be instantiated: `Shape()` raises `TypeError`, and so does a subclass that forgot (or misspelled) the method. Older code raises `NotImplementedError` in the base method, which fails only when called; this fails at creation. The program shows `9 True`.',
      inAbc,
      '9 True',
    ),
    explain(
      'Duck typing and collections.abc',
      'Python usually does not ask what class an object has, only whether it has the method needed: "if it walks like a duck". A function that loops over its argument works for any iterable. The module `collections.abc` names these shapes. For one-method shapes such as `Iterable` and `Sized`, `isinstance` only checks that the class has the method, with no inheritance needed. `Sequence` and `Mapping` ask for more, so a class must inherit from them or be registered with `Sequence.register(cls)`. The program shows `True True` and then `False True`.',
      inDuck,
      'True True\nFalse True',
    ),
    explain(
      'Protocol: duck typing for type checkers',
      'A `typing.Protocol` class describes the methods an object must have. A type checker such as mypy accepts any class with those methods, whether or not it inherits from the protocol. Python itself ignores annotations when it runs. `isinstance` with a protocol is refused unless the protocol is marked `@runtime_checkable`, and even then it only checks that the names exist, not their signatures. A protocol class only describes: `Closeable()` itself raises `TypeError`. The program shows `True` and then `closed`.',
      inProto,
      'True\nclosed',
    ),
    watch('Run it. `Db` lists `Logged` first, so its MRO is `Db, Logged, Store, object`. `super().save()` inside `Logged` reaches `Store` only because of that order; `Logged` never names `Store`. Swap the two bases and predict the result.'),
    gotcha(
      'An overriding `__init__` replaces the base one completely; Python does not call both. If `Child` never calls `super().__init__()`, `ready` is never set and the last line raises `AttributeError`. Java and C++ call the base constructor for you, which makes this a common surprise from there. Call `super().__init__(...)` first unless you mean to skip it.',
      inGotcha,
      { error: 'AttributeError' },
    ),
    recap(
      '`class Child(Base)` inherits and overrides; call `super().__init__(...)` when you override `__init__`. `isinstance` is true for subclass objects.',
      'The MRO fixes the lookup order, and `super()` follows it: it is the next class in the MRO, not necessarily the parent.',
      'Use `abc.ABC` to force methods, duck typing and `collections.abc` for flexible code, and `Protocol` to describe a shape for a type checker.',
    ),
  ],
  'py-dataclasses-enum': [
    guess('A dataclass declares its fields as annotations. What does this program show?', deGuess, ['P(x=1, y=0) True', 'An object address and False', 'P(1) True'], 0, '`@dataclass` writes `__init__`, `__repr__` and `__eq__` from the annotated fields, in order. The repr names each field, and `==` compares the fields.', 'P(x=1, y=0) True'),
    explain(
      'What @dataclass writes for you',
      'A class decorated with `@dataclass` gets `__init__`, `__repr__` and `__eq__` built from its annotated class variables, in the order written. Annotations are labels only: Python does not check that `price` is a float. A field with a default must not come before one without, or the class raises `TypeError`. `asdict(obj)` turns an instance into a dict. This replaces the constructor boilerplate of Java classes and the plain-object habit of JavaScript. The program shows `Item(name=\'tea\', price=2.5, qty=1) True 2.5` and then the dict.',
      deBasic,
      "Item(name='tea', price=2.5, qty=1) True 2.5\n{'name': 'tea', 'price': 2.5, 'qty': 1}",
    ),
    explain(
      'Mutable defaults need default_factory',
      'A default of `[]` or `{}` would be one object shared by every instance, so `@dataclass` rejects it with a `ValueError` when the class is built. Write `field(default_factory=list)` instead: the factory, a function with no arguments, is called for each new instance. `field()` also takes `compare=False` and `init=False`, to leave a field out of `==` or of the constructor. `fields(Cart)` lists the fields; each has `.name`, `.default` and `.default_factory`, and `MISSING` stands for "none given". The program shows `Cart(owner=\'x\', items=[\'tea\']) Cart(owner=\'y\', items=[])`.',
      deFactory,
      "Cart(owner='x', items=['tea']) Cart(owner='y', items=[])\n[('owner', True), ('items', False)]",
    ),
    explain(
      'frozen, order, slots and __post_init__',
      'Options go in the decorator. `frozen=True` forbids assigning to fields afterwards and makes instances hashable. `order=True` adds `<`, `<=`, `>`, `>=` comparing the fields as a tuple in order. `slots=True` and `kw_only=True` (3.10 and later) save memory and force named arguments. `__post_init__` runs after the generated `__init__`: validate there. `dataclasses.replace(obj, x=1)` makes a changed copy, the way to edit a frozen one. The program shows `True` and then `[Ver(major=1, minor=5), Ver(major=2, minor=0)]`.',
      deOptions,
      'True\n[Ver(major=1, minor=5), Ver(major=2, minor=0)]',
    ),
    explainErr(
      'Fields and inheritance',
      'A dataclass collects the fields of its base classes first, then its own. `Base` has a field with a default, so `Child`\'s `size`, which has none, would come after it and the class raises `TypeError` while it is being built. Give `size` a default, reorder, or declare the subclass with `@dataclass(kw_only=True)` so its fields are keyword-only and the order stops mattering.',
      deOrderErr,
      'TypeError',
    ),
    explain(
      'NamedTuple',
      '`NamedTuple` makes an immutable record that is also a tuple: you can unpack it, index it, use it as a dict key and compare it with a plain tuple. Choose it for small fixed records. Choose a dataclass when you need mutation, defaults of mutable kinds, or behaviour; choose `TypedDict` only to describe the shape of a dict for a type checker. `_replace` returns a modified copy. The program shows `Pt(x=1, y=2) 1 3 Pt(x=9, y=2)`.',
      deNamedTuple,
      'Pt(x=1, y=2) 1 3 Pt(x=9, y=2)',
    ),
    explain(
      'Enum',
      'An `Enum` is a fixed set of named constants. `Color.RED` is a single object, so compare members with `is` or `==`; look one up by value with `Color(2)` or by name with `Color[\'RED\']`; `auto()` numbers the members from 1. Iterating the class gives the members in order. A second name with an existing value, `CRIMSON = 1`, is an alias: the same member, which iteration skips. `IntEnum` members also behave as integers, which is convenient and easy to misuse. `StrEnum` (3.11) does the same for text, and `Flag` members combine with `|`. The program shows `Color.RED RED 1 Color.GREEN Color.RED` and then `[<Color.RED: 1>, <Color.GREEN: 2>] True True Color.RED`.',
      deEnum,
      'Color.RED RED 1 Color.GREEN Color.RED\n[<Color.RED: 1>, <Color.GREEN: 2>] True True Color.RED',
    ),
    watch('Run it. `order=True` sorts by `priority` first, and `compare=False` removes `name` from every comparison. `sorted(tasks)[0]` is the lowest priority and `max(tasks)` the highest. Change `compare=False` to `compare=True` and predict whether the result changes.'),
    gotcha(
      'With the default `eq=True`, a dataclass sets `__hash__` to `None`: its instances are mutable and compared by value, so they cannot be a set member or a dict key, and the last line raises `TypeError: unhashable type`. If you need it hashable, declare `@dataclass(frozen=True)`. Using `unsafe_hash=True` forces a hash on a mutable object and is rarely wise.',
      deGotcha,
      { error: 'TypeError' },
    ),
    recap(
      '`@dataclass` writes `__init__`, `__repr__` and `__eq__` from annotated fields. Use `field(default_factory=list)` for mutable defaults and `__post_init__` to validate.',
      'Options: `frozen` (immutable, hashable), `order`, `slots`, `kw_only`. Fields without defaults cannot follow fields with defaults, including across inheritance.',
      '`NamedTuple` is an immutable tuple record. `Enum` names fixed constants, compared by identity; `IntEnum` and `StrEnum` also act as `int` and `str`.',
      '`fields(cls)` lists a dataclass\'s fields, each with `.name`, `.default` and `.default_factory`; `MISSING` means none was given.',
    ),
  ],
};
