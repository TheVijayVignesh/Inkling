// Python Chapter 6 · Beyond the browser (WP-PY-456). Optional and mostly reading. Small demonstrations run on Pyodide (CPython 3.14.2):
// descriptors, the MRO, weakref, dis (labelled 3.14), asyncio cooperative scheduling. Nothing prints id(), hashes of strings, sizes, paths
// or refcounts. What the runner cannot show (threads in parallel, the GIL, free-threading, subinterpreters, venv, pip, wheels, profiling)
// is explained from the documentation, and the checks about it carry `verify: { docs, claim }` (listed in UNVERIFIED.json).
import { L, guess, reasoned, explain, explainErr, watch, gotcha, recap, pydoc, pep, ref } from '../lib.mjs';

export const sources = {
  'py-object-model': [
    pydoc('howto/descriptor.html', 'Descriptor HowTo Guide'),
    pydoc('reference/datamodel.html#implementing-descriptors', 'Data model: implementing descriptors'),
    pydoc('reference/datamodel.html#slots', 'Data model: __slots__'),
    pydoc('reference/datamodel.html#customizing-class-creation', 'Data model: customizing class creation'),
  ],
  'py-memory-gc': [
    pydoc('reference/datamodel.html#object.__del__', 'Data model: __del__'),
    pydoc('library/gc.html', 'gc: garbage collector interface'),
    pydoc('library/weakref.html', 'weakref: weak references'),
    pydoc('whatsnew/3.14.html#garbage-collection', 'What\'s new in 3.14: garbage collection'),
  ],
  'py-bytecode': [
    pydoc('library/dis.html', 'dis: disassembler for Python bytecode'),
    pydoc('reference/import.html', 'Reference: the import system'),
    pydoc('library/sys.html#sys.settrace', 'sys.settrace'),
    pydoc('glossary.html#term-bytecode', 'Glossary: bytecode'),
  ],
  'py-concurrency': [
    pydoc('library/threading.html', 'threading: thread-based parallelism'),
    pydoc('howto/free-threading-python.html', 'Python support for free threading'),
    pydoc('library/asyncio-task.html', 'asyncio: coroutines and tasks'),
    pep(703, 'Making the Global Interpreter Lock optional in CPython'),
  ],
  'py-packaging-perf': [
    ref('Python Packaging User Guide: installing with pip and virtual environments', 'https://packaging.python.org/en/latest/guides/installing-using-pip-and-virtual-environments/'),
    ref('Python Packaging User Guide: package formats (wheels and sdists)', 'https://packaging.python.org/en/latest/discussions/package-formats/'),
    pydoc('library/venv.html', 'venv: creation of virtual environments'),
    pydoc('library/timeit.html', 'timeit: measure execution time of small code snippets'),
  ],
};

// ---------------------------------------------------------------- py-object-model
const omLookup = L('class Data:', "    def __get__(self, obj, owner): return 'data descriptor'", '    def __set__(self, obj, value): pass', 'class NonData:', "    def __get__(self, obj, owner): return 'non-data descriptor'", 'class A:', '    d = Data()', '    n = NonData()', 'a = A()', "a.__dict__['d'] = 'instance'", "a.__dict__['n'] = 'instance'", 'print(a.d, a.n)');
const omField = L('class Field:', '    def __set_name__(self, owner, name):', '        self.name = name', '    def __get__(self, obj, owner=None):', "        return self if obj is None else obj.__dict__.get(self.name, 'unset')", '    def __set__(self, obj, value):', '        obj.__dict__[self.name] = value', 'class P:', '    age = Field()', 'p = P()', 'print(P.age.name, p.age)', 'p.age = 5', 'print(p.age, p.__dict__)');
const omMethod = L('class C:', "    def m(self): return 'hi'", 'c = C()', 'print(type(C.m).__name__, type(c.m).__name__)', 'print(c.m.__self__ is c, C.m.__get__(c)())');
const omClass = L('class Base:', '    registry = []', '    def __init_subclass__(cls, **kw):', '        super().__init_subclass__(**kw)', '        Base.registry.append(cls.__name__)', 'class A(Base): pass', 'class B(Base): pass', 'print(Base.registry, type(A).__name__, type(type).__name__)', "K = type('K', (Base,), {'x': 1})", 'print(K.x, Base.registry)');
const omMro = L('class A:', "    def who(self): return ['A']", 'class B(A):', "    def who(self): return ['B'] + super().who()", 'class C(A):', "    def who(self): return ['C'] + super().who()", 'class D(B, C):', "    def who(self): return ['D'] + super().who()", 'print(D().who())', "print([k.__name__ for k in D.__mro__])");
const omSlots = L('class P:', "    __slots__ = ('x', 'y')", 'p = P()', 'p.x = 1', 'try:', '    p.z = 3', 'except AttributeError:', "    print('no z')", "print(hasattr(p, '__dict__'))", 'class Ix:', '    def __index__(self): return 2', 'class D(dict):', '    def __missing__(self, k): return k * 2', 'print([10, 20, 30][Ix()], hex(Ix()), D()[4])');
export const omSnippet = L('class Loud:', '    def __get__(self, obj, owner=None):', "        return 'computed'", 'class Box:', '    label = Loud()', 'b = Box()', "b.__dict__['label'] = 'own'", 'print(b.label)', "print(type(Box.__dict__['label']).__name__)");


// ---------------------------------------------------------------- py-memory-gc
const mgRef = L('import weakref', 'class Box:', '    pass', 'b = Box()', 'r = weakref.ref(b)', 'print(r() is b)', 'del b', 'print(r())');
const mgCycle = L('import gc', 'import weakref', 'class Node:', '    pass', 'a, b = Node(), Node()', 'a.other, b.other = b, a', 'r = weakref.ref(a)', 'del a, b', 'print(r() is not None)', 'gc.collect()', 'print(r())');
const mgDel = L('class Res:', '    def __del__(self):', "        print('freed')", 'r = Res()', 'r = None', "print('after')");
const mgIntern = L('import sys', "s = ''.join(['a', 'b'])", "t = 'a' + 'b'", 'print(s == t, sys.intern(s) is sys.intern(t))', "print({1: 'a', 1.0: 'b', True: 'c'})", 'print(hash(2) == hash(2.0))');
const mgNum = L('from decimal import Decimal', 'from fractions import Fraction', 'print(0.1.hex())', "print(Decimal('0.1') + Decimal('0.2'), Fraction(1, 3) + Fraction(1, 6))", 'try:', "    int('9' * 5000)", 'except ValueError:', "    print('over the digit limit')", "print(len('\\U0001F600'), len('\\U0001F600'.encode('utf-16-le')), len('\\U0001F600'.encode('utf-8')))");
export const mgSnippet = L('import weakref', 'class Cache:', '    pass', 'obj = Cache()', 'alias = obj', 'ref = weakref.ref(obj)', 'del obj', 'print(ref() is alias)', 'alias = None', 'print(ref())');



// ---------------------------------------------------------------- py-bytecode
const byDis = L('import dis', 'def add(a, b):', '    return a + b', 'dis.dis(add)');
const byCode = L('def f(x):', '    return len(x) + 1', 'c = f.__code__', 'print(c.co_name, c.co_varnames, c.co_names, c.co_argcount)', "print(type(c).__name__, len(c.co_code) > 0)");
const byOps = L('import dis', 'def f(a, b):', '    return a * b + 1', 'print([i.opname for i in dis.get_instructions(f)])');
const byTrace = L('import sys', 'def trace(frame, event, arg):', "    if event == 'line':", "        print('line', frame.f_lineno)", '    return trace', 'def g():', '    a = 1', '    b = 2', 'sys.settrace(trace)', 'g()', 'sys.settrace(None)');
const byImport = L('import importlib.util', 'import mod', 'spec = importlib.util.find_spec("mod")', 'print(spec.name, spec.loader is not None)');
const byImportFiles = { 'mod.py': L('import sys', "print('inside:', 'mod' in sys.modules)") };
export const byDisOut = '  2           RESUME                   0\n\n  3           LOAD_FAST_BORROW_LOAD_FAST_BORROW 1 (a, b)\n              BINARY_OP                0 (+)\n              RETURN_VALUE';
export const bySnippet = L('import dis', 'def double(n):', '    return n * 2', "print([i.opname for i in dis.get_instructions(double)][-1])", "print(double.__code__.co_varnames)");



// ---------------------------------------------------------------- py-concurrency
const ccThread = L('import threading', '', 't = threading.Thread(target=print)', 't.start()');
const ccGil = L('import sysconfig', '', "print(sysconfig.get_config_var('Py_GIL_DISABLED'))");
const ccGather = L('import asyncio', 'async def worker(name):', "    print(name, 1)", '    await asyncio.sleep(0)', "    print(name, 2)", 'async def main():', "    await asyncio.gather(worker('a'), worker('b'))", 'asyncio.run(main())');
const ccTasks = L('import asyncio', 'async def slow():', '    try:', '        await asyncio.sleep(10)', '    except asyncio.CancelledError:', "        print('cancelled')", '        raise', 'async def main():', '    task = asyncio.create_task(slow())', '    await asyncio.sleep(0)', '    task.cancel()', '    await asyncio.gather(task, return_exceptions=True)', "    print('done', task.cancelled())", 'asyncio.run(main())');
export const ccSnippet = L('import asyncio', 'async def step(n):', '    await asyncio.sleep(0)', '    return n * 2', 'async def main():', '    async with asyncio.TaskGroup() as tg:', '        jobs = [tg.create_task(step(i)) for i in range(3)]', '    print([j.result() for j in jobs])', 'asyncio.run(main())');



// ---------------------------------------------------------------- py-packaging-perf
const ppVenv = L('import sys', '', 'print(sys.prefix == sys.base_prefix)');
const ppToml = L('import tomllib', "text = '''", '[project]', 'name = "tally"', 'version = "1.0"', 'dependencies = ["rich>=13"]', '[project.scripts]', 'tally = "tally.cli:main"', "'''", 'data = tomllib.loads(text)', "print(data['project']['name'], data['project']['scripts'])");
const ppTime = L('import timeit', '', "t = timeit.timeit('sum(range(100))', number=1000)", "print(type(t).__name__, t > 0)");
const ppAudit = L('import sys', 'events = []', 'def hook(event, args):', "    if event == 'open':", '        events.append(event)', 'sys.addaudithook(hook)', "open('x.txt', 'w').close()", 'print(events)');
export const ppSnippet = L('from collections import deque', 'items = list(range(5))', 'queue = deque(items)', 'print(items.pop(0), queue.popleft())', 'print(3 in set(items), 3 in items)');


export default {
  'py-object-model': [
    guess(
      'A class attribute that has only `__get__` is looked up on an instance whose own dictionary holds the same name. What does this program show?',
      L('class Loud:', '    def __get__(self, obj, owner=None):', "        return 'computed'", 'class Box:', '    label = Loud()', 'b = Box()', "b.__dict__['label'] = 'own'", 'print(b.label)'),
      ['own', 'computed', 'An error'],
      0,
      'An object with only `__get__` is a non-data descriptor, and the instance dictionary wins over it. If the class also defined `__set__`, the descriptor would win.',
      'own',
    ),
    explain(
      'Attribute lookup: who wins',
      'Everything is an object, and a class is an object too: `type(str)` is `type`. When you write `a.name`, Python searches in this order: a data descriptor on the class (an object with `__set__` or `__delete__`, as well as `__get__`); then the instance\'s `__dict__`; then a non-data descriptor or plain value on the class; lastly `__getattr__` if defined. `__getattribute__` runs for every lookup; `__getattr__` only after the lookup failed. In the example, `d` has `__set__` and wins over the instance entry; `n` only has `__get__` and loses. The program shows `data descriptor instance`.',
      omLookup,
      'data descriptor instance',
    ),
    explain(
      'Writing a descriptor: __get__, __set__, __set_name__',
      'A descriptor is an object stored on a class that defines `__get__`, `__set__` or `__delete__`; Python calls them when the attribute is read, assigned or deleted. `__set_name__(self, owner, name)` is called once, when the class is created, and tells the descriptor its name. The `obj is None` case is a read through the class, so return the descriptor itself. This one keeps its value in the instance dictionary. `property`, `classmethod` and `staticmethod` are descriptors written in C; `functools.cached_property` is a non-data one that stores its result in the instance dictionary, so later reads find that entry first. The program shows `age unset`, then `5 {\'age\': 5}`.',
      omField,
      "age unset\n5 {'age': 5}",
    ),
    explain(
      'Functions are descriptors: how methods get self',
      'A function defined in a class body is a non-data descriptor. Reading it through the class gives the plain function. Reading it through an instance calls its `__get__`, which returns a bound method: the function with the instance stored in `__self__`. Calling the bound method passes the instance as the first argument. That is the whole trick behind `self`. The program shows `function method` and then `True hi`.',
      omMethod,
      'function method\nTrue hi',
    ),
    explain(
      'Class creation: type(), __init_subclass__ and metaclasses',
      'A `class` statement runs its body and then calls its metaclass, `type` by default, with the name, the bases and the namespace; `type("K", (Base,), {"x": 1})` does the same by hand. `__init_subclass__` is a hook on the parent that runs for each new subclass, which makes a registry without a metaclass. A custom metaclass (a subclass of `type`) is the heavier tool; two bases whose metaclasses are unrelated cause a metaclass conflict (`TypeError`). Prefer `__init_subclass__` or a class decorator. The program shows `[\'A\', \'B\'] type type`, then `1 [\'A\', \'B\', \'K\']`.',
      omClass,
      "['A', 'B'] type type\n1 ['A', 'B', 'K']",
    ),
    explain(
      'MRO and cooperative super()',
      'The method resolution order (MRO) is the list of classes searched for an attribute. It is computed by C3 linearisation: each class comes before its bases, and the order of the bases you wrote is kept. `super()` is not "the parent": it means "the next class after this one in the MRO of the instance". With `D(B, C)`, `D().who()` goes D, B, C, A, because B\'s `super()` finds C, not A. So every method must call `super()` to cooperate. The program shows `[\'D\', \'B\', \'C\', \'A\']` and then the MRO, which ends with `object`.',
      omMro,
      "['D', 'B', 'C', 'A']\n['D', 'B', 'C', 'A', 'object']",
    ),
    explain(
      '__slots__ and protocol hooks',
      '`__slots__ = ("x", "y")` reserves room for just those attributes: the instance gets no `__dict__` (and no `__weakref__`), so it uses less memory and rejects new names. Subclasses get a `__dict__` again unless they define `__slots__` too. Protocol hooks let your classes work with the language: `__index__` makes an object usable as a list index or in `hex()`; `__missing__` in a `dict` subclass answers a missing key. `__reduce__` returns a callable and its arguments, which `pickle` and `copy` call to rebuild the object, and `__getstate__` chooses what is saved. The program shows `no z`, `False`, and then `30 0x2 8`.',
      omSlots,
      'no z\nFalse\n30 0x2 8',
    ),
    watch('Run it and give `Loud` a `__set__` method that does nothing. The same program now shows `computed`: the descriptor became a data descriptor and beats the instance dictionary.'),
    gotcha(
      'Metaclasses are rarely the right tool. Most things people do with them (registries, validation, adding methods) are done more simply with `__init_subclass__`, a class decorator or a descriptor. And `super()` follows the MRO of the instance\'s class, not the parent of the class you are writing in, so adding a new subclass can change which method a `super()` call reaches. Coming from JavaScript: lookup walks the instance and then the class chain, like the prototype chain, with descriptors able to intercept.',
    ),
    recap(
      'Lookup order: data descriptor, instance `__dict__`, non-data descriptor or class value, `__getattr__`. Functions are non-data descriptors that return bound methods.',
      'Descriptors implement `__get__`, `__set__`, `__delete__` and `__set_name__`; `property` is one. Classes are made by `type`; `__init_subclass__` is the light hook, a metaclass the heavy one.',
      'The MRO comes from C3; `super()` means the next class in it. `__slots__` removes the instance `__dict__`; `__index__` and `__missing__` are protocol hooks.',
    ),
  ],
  'py-memory-gc': [
    guess(
      'A weak reference follows an object without keeping it alive. What does this program show?',
      L('import weakref', 'class Box:', '    pass', 'b = Box()', 'r = weakref.ref(b)', 'del b', 'print(r())'),
      ['None', 'A Box object', 'NameError'],
      0,
      '`del b` removes the only name, so the reference count of the object falls to zero and CPython frees it at once. The weak reference does not count, and calling it now gives `None`.',
      'None',
    ),
    explain(
      'Reference counting',
      'CPython keeps a count of references in every object: each name, list item or attribute pointing at it adds one. When the count falls to zero the object is freed at once; that is why a file or a lock usually closes as soon as the last name goes. `del b` removes a name, not the object. A weak reference (`weakref.ref`) does not add to the count; calling it returns the object while it lives and `None` afterwards. The count is a CPython detail, so lessons never print it. The program shows `True` and then `None`.',
      mgRef,
      'True\nNone',
    ),
    explain(
      'Cycles and the cycle collector',
      'Two objects that point at each other keep each other\'s count above zero, even when nothing else can reach them. The cyclic garbage collector (module `gc`) finds such islands and frees them, in passes that run from time to time (it keeps objects in generations, young ones checked most often). `gc.collect()` forces a pass. Here the weak reference shows the cycle alive after `del`, and gone after the collection. The program shows `True` and then `None`. In Python 3.14.0 to 3.14.4 the collector was incremental; 3.14.5 went back to the generational design, so when cycles are freed is a version detail.',
      mgCycle,
      'True\nNone',
    ),
    explain(
      '__del__ is not a destructor you can rely on',
      '`__del__` runs when an object is about to be freed. In CPython that is usually at once, as here (`freed` appears before `after`), but the language does not promise it: on other implementations, in cycles and at interpreter exit it may be late or never. `del x` only removes a name. Release resources with `with` and context managers, or register `weakref.finalize` for cleanup. The program shows `freed` and then `after`.',
      mgDel,
      'freed\nafter',
    ),
    explain(
      'Equal values, shared objects, and hash',
      'Equal text may or may not be one object: Python caches some (small integers, identifiers, interned strings) and from 3.12 some objects are immortal, so `is` and `id()` results vary between versions and runners. `sys.intern` makes equal strings share one object on purpose. Dictionaries and sets find items by hash, and numbers that are equal must hash equal: `1`, `1.0` and `True` are one key. The `str` hash is randomised per process, so the order of a set of strings varies between runs, while dict order is the insertion order. The program shows `True True`, then `{1: \'c\'}`, then `True`.',
      mgIntern,
      "True True\n{1: 'c'}\nTrue",
    ),
    explain(
      'Numbers and text underneath',
      'An `int` is stored as a list of digits and has no size limit, except that text with more than 4300 digits raises `ValueError` when converted (`sys.set_int_max_str_digits` changes it). A `float` is a 64-bit IEEE-754 double; `0.1.hex()` shows its real bits. `Decimal` and `Fraction` (modules `decimal`, `fractions`) do exact arithmetic, and `math.fsum` adds floats with exact rounding. A `str` stores code points, using 1, 2 or 4 bytes per character as needed (PEP 393), so `len` counts characters, not bytes: one emoji is 1 character, 4 bytes in UTF-8 and in UTF-16 (which uses 2 for most characters). The program shows `0x1.999999999999ap-4`, `0.3 1/2`, `over the digit limit`, then `1 4 4`.',
      mgNum,
      '0x1.999999999999ap-4\n0.3 1/2\nover the digit limit\n1 4 4',
    ),
    watch('Run the first example, then add a second name `c = b` before `del b`, and predict the last line. The object lives while any name points at it.'),
    gotcha(
      'Do not rely on the moment an object dies. Code that works because `__del__` runs immediately in CPython breaks on other implementations, in a cycle, or at exit. Use `with`, `try/finally` or `weakref.finalize`, and never keep caches that hold strong references forever: they are a common cause of memory that never shrinks. Coming from C++: reference counting is like `shared_ptr`; Java and JavaScript trace reachability instead.',
    ),
    recap(
      'CPython frees an object when its reference count reaches zero; the cycle collector in `gc` frees cycles later. `weakref` observes without owning.',
      '`__del__` is not guaranteed; use `with`. When the collector runs is a version detail (3.14.0 to 3.14.4 incremental, 3.14.5 generational again).',
      'Equal numbers hash equal; `is`, `id()` and string hashes are not portable; `int` is unbounded, `float` is a double, `str` is code points.',
    ),
  ],
  'py-bytecode': [
    guess(
      'Python 3.14 shows the bytecode of a function with `dis.dis`. What is the LAST instruction of `add`?',
      byDis,
      ['RETURN_VALUE', 'BINARY_OP', 'RESUME'],
      0,
      'Every function ends by returning. The stack machine loads `a` and `b`, `BINARY_OP` adds them, and `RETURN_VALUE` hands the top of the stack back.',
      L('  2           RESUME                   0', '', '  3           LOAD_FAST_BORROW_LOAD_FAST_BORROW 1 (a, b)', '              BINARY_OP                0 (+)', '              RETURN_VALUE'),
    ),
    explain(
      'Source becomes bytecode, bytecode runs on a stack machine',
      'CPython does not run your text. It compiles each function to bytecode: a list of small instructions for a virtual machine that keeps a stack of values. `dis.dis(f)` prints them (the output below is from Python 3.14; other versions differ). `RESUME` marks the start; the double instruction loads the two arguments onto the stack; `BINARY_OP` takes two values off the stack and pushes the sum; `RETURN_VALUE` returns the top. The left numbers are source lines. Compiled code is cached in `.pyc` files so the next import skips compiling.',
      byDis,
      byDisOut,
    ),
    explain(
      'Code objects',
      'The compiled function is a code object, kept in `f.__code__`. It records the function\'s name, its argument count (`co_argcount`), its local variable names (`co_varnames`, arguments first), the global and attribute names it uses (`co_names`), the constants, and the bytes of bytecode (`co_code`). Here `len` is a global name, so it is in `co_names`, while the parameter `x` is a local. The program shows `f (\'x\',) (\'len\',) 1` and then `code True`.',
      byCode,
      "f ('x',) ('len',) 1\ncode True",
    ),
    explain(
      'Reading instructions, and the specialising interpreter',
      '`dis.get_instructions` returns the instructions as objects, so you can list their `opname`. For `a * b + 1` in Python 3.14 the list is `RESUME`, a combined load of both arguments, `BINARY_OP` (multiply), `LOAD_SMALL_INT` (the 1), `BINARY_OP` (add) and `RETURN_VALUE`. Since 3.11 the interpreter also rewrites hot instructions into specialised versions that match the types it has seen, using hidden cache entries; `dis.dis(f, adaptive=True)` and `show_caches=True` reveal them. The documentation says no bytecode is guaranteed between versions, so never write code that depends on opcode names.',
      byOps,
      "['RESUME', 'LOAD_FAST_BORROW_LOAD_FAST_BORROW', 'BINARY_OP', 'LOAD_SMALL_INT', 'BINARY_OP', 'RETURN_VALUE']",
    ),
    explain(
      'Frames and tracing',
      'Each call creates a frame holding the code being run, the local variables and the current line. `sys._getframe()` and the `inspect` module reach frames: `frame.f_code` is the code object and `frame.f_back` the caller\'s frame. The stack is limited to about 1000 frames; going deeper raises `RecursionError`. `sys.settrace(f)` installs a function called for every new call, and the function it returns is called for each `line`, `return` and `exception` in that frame; debuggers and coverage tools work this way (newer ones use `sys.monitoring`). The trace here sees the two lines inside `g`: `line 7` and `line 8`.',
      byTrace,
      'line 7\nline 8',
    ),
    explain(
      'Imports: finders, loaders and sys.modules',
      '`import mod` asks the finders in `sys.meta_path` for a module spec: a record of its name and the loader that can run it. The loader creates an empty module, **puts it into `sys.modules` first**, and then runs the file in it. That order is why a circular import sees a half-built module. Later imports get the stored module (`importlib.reload` runs the file again in the same module object, which can leave old references behind). `python -X importtime` times imports. The example module prints `inside: True` while it is running, and the program then shows `mod True`.',
      byImport,
      { files: byImportFiles, output: 'inside: True\nmod True' },
    ),
    watch('Run the dis example, then change `a + b` to `a - b`. Only the argument of `BINARY_OP` changes: the shape is the same because the operator is data, not a different program.'),
    gotcha(
      'Bytecode is an implementation detail. The `dis` page says no guarantees are made that bytecode will not be added, removed or changed between versions, and it should not be expected to work across Python VMs. Do not parse it in production, and do not compare `dis` output across versions: the 3.12 listing of the same function shows `LOAD_FAST`, the 3.14 one shows `LOAD_FAST_BORROW`.',
    ),
    recap(
      'Functions compile to bytecode for a stack machine; `dis.dis` shows it, `f.__code__` holds it with `co_varnames`, `co_names` and `co_argcount`. The output is 3.14-specific.',
      'A frame holds the running code and current line; `sys.settrace` calls your function for each line. The adaptive interpreter specialises hot instructions.',
      'An import puts the module in `sys.modules` before running it; finders and loaders produce the spec. Bytecode is not stable across versions.',
    ),
  ],
  'py-concurrency': [
    guess(
      'Two coroutines each print, give way with `await asyncio.sleep(0)`, then print again. What does this program show?',
      ccGather,
      ['a 1, b 1, a 2, b 2', 'a 1, a 2, b 1, b 2', 'b 1, a 1, b 2, a 2'],
      0,
      'A coroutine runs until it awaits. `a` prints `a 1` and gives way, `b` prints `b 1` and gives way, then each resumes in turn. The tasks take turns on one thread; nothing runs at the same time.',
      'a 1\nb 1\na 2\nb 2',
    ),
    explainErr(
      'Threads, processes and asyncio: three tools, and the limit here',
      'A thread is a second line of execution inside one process; a process is a separate program with its own memory; asyncio runs many coroutines on one thread that take turns. Rule of thumb: threads or asyncio for waiting on I/O (network, disk), processes for CPU-bound work; `concurrent.futures` gives one interface to thread pools and process pools. This page is a single-threaded WebAssembly program, so a thread cannot start: the example ends in `RuntimeError: can\'t start new thread`. Everything about real threads below comes from the Python documentation, not from a run.',
      ccThread,
      'RuntimeError',
      "can't start new thread",
    ),
    explain(
      'The GIL',
      'The global interpreter lock (GIL) is a lock in the standard CPython build that lets only one thread execute Python bytecode at a time. It keeps the interpreter\'s own data safe (a `dict` never corrupts itself) at the cost of parallelism: CPU-bound threads do not run on several cores. A thread gives up the lock while it waits for I/O, so I/O-bound threads still help, and C extensions may release it. The GIL does not protect your logic: Python can switch threads between bytecode instructions, so `i = i + 1` on a shared variable is a read-then-write that can lose updates. Use a `Lock` or a `queue.Queue`.',
    ),
    explain(
      'Free-threaded Python (PEP 703, PEP 779)',
      'A free-threaded build runs without the GIL, so threads can use several cores. PEP 703 added it as an experimental option in 3.13, with per-object locking and biased reference counting; its ABI tag has a `t`. Python 3.14 lists it as officially supported (PEP 779), still optional, with a small single-thread slowdown. `sys._is_gil_enabled()` tells a running program; the environment variable `PYTHON_GIL` can turn the GIL back on; some C extension modules re-enable it. The standard build, which this runner is, reports `0` for `Py_GIL_DISABLED`, shown below.',
      ccGil,
      '0',
    ),
    explain(
      'Processes and subinterpreters (PEP 734)',
      '`multiprocessing` and `concurrent.futures.ProcessPoolExecutor` start separate processes: real parallelism, but data crosses the boundary by pickling, and each process costs memory. Python 3.14 adds `concurrent.interpreters` (PEP 734): several interpreters in one process, each with its own GIL, so threads in different interpreters can use several cores. Interpreters share little, but extension modules can break the isolation, so they are not a security sandbox. The module does not work on WebAssembly, so none of this runs here.',
    ),
    explain(
      'asyncio: one thread, many tasks',
      '`async def` defines a coroutine; calling it only creates it. `await` runs another coroutine or waits for an event and lets the event loop run something else meanwhile. `asyncio.run(main())` starts the loop; `asyncio.TaskGroup` runs tasks together and waits for all of them (if one fails, the others are cancelled). A task must not block the loop: `time.sleep` stops everything, `await asyncio.sleep` does not. Keep a reference to every task you create, because the loop holds only a weak one. Coming from JavaScript: the same single-thread event loop, with `await` written out. The program shows `[0, 2, 4]`.',
      ccSnippet,
      '[0, 2, 4]',
    ),
    explain(
      'Cancellation',
      '`task.cancel()` asks a task to stop: a `CancelledError` is raised inside it at its next `await`. The task may clean up in `try/finally` and must re-raise, so the cancellation completes; awaiting the cancelled task raises it again (`gather` with `return_exceptions=True` collects it instead). `asyncio.timeout(seconds)` uses the same mechanism and turns it into `TimeoutError`. The program shows `cancelled` and then `done True`, and does not wait ten seconds, because the sleep is cancelled.',
      ccTasks,
      'cancelled\ndone True',
    ),
    watch('Run the first asyncio program and replace `asyncio.sleep(0)` by a call to `time.sleep(0)` after `import time`. The order becomes `a 1`, `a 2`, `b 1`, `b 2`: with no `await`, nothing gives way to the other task.'),
    gotcha(
      'The GIL makes the interpreter safe, not your program. `count += 1` from two threads is several bytecode steps (load, add, store) and a switch can fall between them, so counts get lost; free-threaded builds make this even more visible. Protect shared state with a `threading.Lock`, hand work over with `queue.Queue`, or avoid sharing by using processes or `asyncio`. Two threads that each wait for a lock the other holds are deadlocked: take locks in one fixed order.',
    ),
    recap(
      'Threads and asyncio suit I/O waiting; processes suit CPU work. In the standard build the GIL lets one thread run bytecode at a time, but it does not make `x += 1` safe.',
      'Free-threaded builds (3.13 experimental, 3.14 officially supported, optional) remove the GIL; `concurrent.interpreters` (3.14) gives each interpreter its own GIL. None of these run in this page.',
      'asyncio runs coroutines on one thread: they switch at `await`; cancel raises `CancelledError` at the next `await`; keep references to tasks.',
    ),
  ],
  'py-packaging-perf': [
    guess(
      'Run in this page, which is not inside a virtual environment, what does this program show?',
      ppVenv,
      ['True', 'False', 'An error'],
      0,
      'Inside a virtual environment `sys.prefix` points at the environment while `sys.base_prefix` points at the Python it was built from, so they differ. Outside one they are the same.',
      'True',
    ),
    explain(
      'Virtual environments and pip',
      'A virtual environment (venv) is a folder with its own `site-packages`, so each project has its own versions of libraries and nothing leaks between projects. `python3 -m venv .venv` creates it, `source .venv/bin/activate` (Windows: `.venv\\Scripts\\activate`) selects it, and `python3 -m pip install requests` installs into it; `-m pip` makes sure pip belongs to the same Python. A requirements file lists dependencies for `pip install -r requirements.txt`. `pip install -e .` installs your own project in place, so edits show at once. None of these commands can run in this page; the Python Packaging User Guide describes them.',
    ),
    explain(
      'pyproject.toml, wheels and entry points',
      '`pyproject.toml` is the project\'s one configuration file: `[project]` holds the name, version and dependencies, `[build-system]` names the build backend, and `[project.scripts]` creates console commands (an entry point: `tally = "tally.cli:main"` calls `main` in `tally/cli.py`). Building makes two kinds of file. A source distribution (sdist) is an archive of the source and needs a build step; a wheel is a ready-to-copy archive, so installers prefer it. Its file name ends in three tags, for Python, ABI and platform: `tally-1.0-py3-none-any.whl` is pure Python for any platform. The program reads the example file and shows `tally {\'tally\': \'tally.cli:main\'}`.',
      ppToml,
      "tally {'tally': 'tally.cli:main'}",
    ),
    explain(
      'The cost of built-in operations',
      'Knowing the cost of the common operations settles most performance questions. Appending to a list, indexing it, and looking up a key in a `dict` or a `set` take constant time (on average). `x in a_list` scans the list: time grows with its length. `list.insert(0, x)` and `list.pop(0)` move every other item. A `deque` adds and removes at both ends in constant time. Joining many strings with `"".join` is linear; adding to a string in a loop can be quadratic. Pick the structure for the operation you repeat, then measure. A generator avoids building a whole list when you only loop once.',
    ),
    explain(
      'Measuring: timeit and profiling',
      '`timeit.timeit(code, number=n)` runs a small snippet `n` times and returns the total seconds as a float; `timeit.repeat` returns several results, and the documentation says to look at `min()` of them, because slower runs come from other programs interfering. `cProfile` lists where a whole program spends time: `ncalls` (calls), `tottime` (inside the function) and `cumtime` (including the functions it calls); `tracemalloc` shows where memory goes. Timings differ from run to run and between machines, so compare two versions in the same session and never trust one number. The program shows the type of the result and `True`.',
      ppTime,
      'float True',
    ),
    explain(
      'The C boundary, and what WebAssembly changes',
      'When Python is too slow, the work moves to C: write an extension module, call a shared library with `ctypes` or `cffi`, use a ready-made C-backed package such as NumPy, or compile with Cython. Extensions manage reference counts themselves and often use the buffer protocol to share memory; the stable ABI lets one compiled file work with several Python versions. A WebAssembly build such as Pyodide, which runs this page, restricts what C code can do: no threads, no sockets, no subprocesses and no loading of arbitrary shared libraries, which is why those lessons are read-only.',
    ),
    explain(
      'Hardening a Python program',
      '`python -I` runs in isolated mode: it ignores `PYTHON*` environment variables and leaves the script\'s folder and the user\'s site-packages out of `sys.path`; `-P` alone stops Python from adding the script\'s folder, which closes the shadowing trap from the modules lesson. Audit hooks (`sys.addaudithook`) are called on events such as opening a file; they help to observe a program but are not a sandbox, because malicious code can bypass them. Hash randomisation protects dictionaries from crafted keys. Do not unpickle strangers\' data, pin your dependencies, and treat in-process sandboxing as unreliable. The program shows `[\'open\']`.',
      ppAudit,
      "['open']",
    ),
    watch('Run the audit-hook program, then add `open("y.txt", "w").close()` as a second line and predict the list before you run it. Each call to `open` is one event.'),
    gotcha(
      'A venv is not portable: it points at the Python that created it. Do not copy the folder to another machine or commit it; commit `pyproject.toml` and a requirements or lock file and recreate the environment. Coming from npm: `pyproject.toml` is the `package.json`, and a venv is the `node_modules` folder you never commit. And installing with a bare `pip` can put packages into a different Python than the one you run; `python -m pip` removes the doubt.',
    ),
    recap(
      'A venv isolates a project\'s packages; `python -m pip install` fills it; `pyproject.toml` describes the project and its entry points; installers prefer wheels to sdists.',
      'List append, index and dict/set lookups are constant on average; `in` on a list and `insert(0, x)` are linear; a `deque` is constant at both ends. Measure with `timeit` and `cProfile`, and expect noise.',
      'C extensions and Pyodide limits define where Python stops; harden with `-I`, `-P`, pinned dependencies and no unpickling of unknown data.',
    ),
  ],
};
