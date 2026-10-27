// Python Chapter 6 · Beyond the browser: the checks (WP-PY-456). Optional, mostly reading: a check about something the runner cannot
// show (threads in parallel, the GIL, free-threading, subinterpreters, venv, pip, wheels, profiling) carries `verify: { docs, claim }`.
// Demonstrations that can run, run. 3.14-only details are labelled in the prompt.
import { L, po, mcq, multi, sa } from '../lib.mjs';
import * as S from '../steps/ch6.mjs';

const { omSnippet } = S;
const entries = [];
export default entries;

// ------------------------------------------------------------ py-object-model
entries.push({
  concept: 'py-object-model',
  lesson: {
    mentalModel:
      'A class is an object made by type. Attribute lookup tries a data descriptor on the class first, then the instance dictionary, then a non-data descriptor or plain class value, then __getattr__. A descriptor defines __get__, __set__ or __delete__, and __set_name__ tells it its name; functions are non-data descriptors that return bound methods, and property is a data descriptor. __init_subclass__ is the light hook for subclasses, a metaclass the heavy one. The MRO is the C3 order, and super() means the next class in it. __slots__ removes the instance __dict__.',
    snippet: omSnippet,
    gotcha: 'Most uses of a metaclass are simpler with __init_subclass__, a class decorator or a descriptor. And super() follows the instance\'s MRO, not the parent of the class where it is written.',
  },
  questions: [
    mcq('a', 1, 'In Python, classes are objects too. What does `type(str)` return?', ["<class 'str'>", "<class 'object'>", "<class 'type'>", "<class 'class'>"], 2, ['A class is created by calling its metaclass.'], { checks: [{ code: 'print(type(str))', output: "<class 'type'>" }] }),
    po('b', 2, 'The MRO decides which method runs first. What does this program print?', L('class A:', "    def hi(self): return 'A'", 'class B(A):', "    def hi(self): return 'B' + super().hi()", 'class C(A):', "    def hi(self): return 'C' + super().hi()", 'class D(C, B):', "    def hi(self): return 'D' + super().hi()", 'print(D().hi())'), ['The order of the bases you write is kept.']),
    sa('c', 2, 'Which special method of a descriptor is called when the owner class is created, with the class and the attribute name? Give its name.', ['__set_name__', 'set_name'], 'text', ['It is how a descriptor learns the name it was assigned to.'], { checks: [{ code: L('class Tag:', '    def __set_name__(self, owner, name):', "        print('__set_name__', name)", 'class Holder:', '    label = Tag()'), output: '__set_name__ label' }] }),
    po('d', 3, 'A data descriptor, a non-data descriptor and the instance dictionary. What does this program print?', L('class Up:', '    def __get__(self, obj, owner=None): return "up"', '    def __set__(self, obj, value): pass', 'class Down:', '    def __get__(self, obj, owner=None): return "down"', 'class T:', '    a = Up()', '    b = Down()', 't = T()', "t.__dict__.update(a='own', b='own')", 'print(t.a, t.b)'), ['Only one of the two descriptors can be overridden by the instance.']),
    multi(
      'e',
      4,
      'Which statements about attribute lookup and descriptors are true?',
      ['Data descriptors override the instance dictionary', 'Non-data descriptors can be overridden by an instance dictionary entry', 'A function in a class body is a non-data descriptor that gives bound methods', 'The default metaclass of a class is `object`', '`super()` always returns the direct parent class'],
      [0, 1, 2],
      ['Which statements come from the descriptor documentation?'],
      { docs: 'https://docs.python.org/3/howto/descriptor.html', claim: 'Data descriptors always override instance dictionaries.' },
    ),
    mcq(
      'f',
      4,
      'Class `C` inherits from `A` (metaclass `M1`) and `B` (metaclass `M2`), where `M1` and `M2` are unrelated subclasses of `type`. What happens at the `class C(A, B)` statement?',
      ['Python picks M1 because A is listed first', 'TypeError: a metaclass conflict, because no metaclass is a subclass of all the others', 'Python builds a new combined metaclass automatically', 'Nothing special: C uses type'],
      1,
      ['The data model says the most derived metaclass is used, and what if there is none?'],
      { checks: [{ code: L('class M1(type): pass', 'class M2(type): pass', 'class A(metaclass=M1): pass', 'class B(metaclass=M2): pass', 'try:', '    class C(A, B): pass', 'except TypeError as e:', "    print('TypeError', 'metaclass conflict' in str(e))"), output: 'TypeError True' }] },
    ),
    po('g', 4, 'A class decides how it is rebuilt by copy. What does this program print?', L('import copy', 'class Pt:', '    def __init__(self, x):', '        self.x = x', '    def __reduce__(self):', '        return (Pt, (self.x + 10,))', 'print(copy.copy(Pt(1)).x, copy.copy(Pt(5)).x)'), ['__reduce__ gives the callable and the arguments used to build the copy.']),
    po('h', 4, 'Three kinds of attribute that are not plain values. What does this program print?', L('from functools import cached_property', 'class A:', '    @cached_property', '    def v(self):', "        print('compute')", '        return 7', '    @staticmethod', '    def s(x): return x + 1', '    def __call__(self, n): return n * 2', 'a = A()', "print(a.v, a.v, A.s(1), a(4), 'v' in vars(a))"), ['cached_property stores its first result in the instance dictionary.']),
  ],
});

// ------------------------------------------------------------ py-memory-gc
entries.push({
  concept: 'py-memory-gc',
  lesson: {
    mentalModel:
      'CPython frees an object the moment its reference count reaches zero; objects in a cycle wait for the cycle collector in gc, and weakref observes an object without keeping it alive. __del__ is not guaranteed, so use with or weakref.finalize. When the collector runs is a version detail. Equal numbers hash equal, so 1, 1.0 and True are one dict key; is, id() and the hash of a str are not portable. int has no size limit (text over 4300 digits is refused), float is a double, Decimal and Fraction are exact, and str stores code points.',
    snippet: S.mgSnippet,
    gotcha: 'Never depend on when an object dies: __del__ running at once is a CPython habit, not a promise. Release resources with with.',
  },
  questions: [
    mcq('a', 1, 'What does CPython do when the reference count of an object that is not in a cycle falls to zero?', ['It waits for the next garbage collection', 'It frees the object at once', 'It keeps it until the interpreter exits', 'It moves it to a cache'], 1, ['The cycle collector is only needed for objects that point at each other.'], { docs: 'https://docs.python.org/3/glossary.html#term-reference-count', claim: 'When the reference count of an object drops to zero, it is deallocated.' }),
    po('b', 2, 'Two names point at one object and a weak reference watches it. What does this program print?', L('import weakref', 'class T:', '    pass', 'x = T()', 'y = x', 'r = weakref.ref(x)', 'del x', 'print(r() is y)', 'y = None', 'print(r())'), ['A name is removed, but one name is left.']),
    sa('c', 2, 'Which standard-library module gives you references that do not keep an object alive? Give its name.', ['weakref'], 'text', ['Its name says what kind of reference it makes.'], { checks: [{ code: L('import weakref', 'print(weakref.__name__)'), output: 'weakref' }] }),
    po('d', 3, 'Numbers that compare equal count as one dictionary key. What does this program print?', L("d = {2: 'int', 2.0: 'float', 3: 'three'}", 'print(d, len(d), 3.0 in d)'), ['2 and 2.0 are the same key; the key keeps its first form, the value its last.']),
    multi(
      'e',
      4,
      'Which statements about object lifetime in CPython are true?',
      ['Reference counting frees most objects as soon as the last reference goes', 'Objects in a reference cycle are found later by the cycle collector', '`del x` calls `x.__del__()` directly', 'Python guarantees that `__del__` is called for every object at interpreter exit', 'Use `with` rather than relying on `__del__` to release resources'],
      [0, 1, 4],
      ['Which are guaranteed by the language, and which are habits of one implementation?'],
      { docs: 'https://docs.python.org/3/reference/datamodel.html#object.__del__', claim: "del x doesn't directly call x.__del__() — the former decrements the reference count for x by one, and the latter is only called when x's reference count reaches zero." },
    ),
    mcq(
      'f',
      4,
      'The Python 3.14 release notes say 3.14.0 to 3.14.4 shipped an incremental cycle collector and 3.14.5 reverted to the generational one. What does this teach a program author?',
      ['Reference counts changed meaning in 3.14', 'Never rely on exactly when cyclic garbage is freed, since the collector\'s behaviour is a version detail', '`gc.collect()` was removed in 3.14.5', 'Cycles can no longer be created from 3.14.5'],
      1,
      ['Which part of lifetime is the language promising?'],
      { docs: 'https://docs.python.org/3/whatsnew/3.14.html#garbage-collection', claim: 'Python 3.14.0-3.14.4 shipped with a new incremental GC.' },
    ),
    po('g', 4, 'Equal text, interning and equal keys. What does this program print?', L('import sys', "a = ''.join(['py', 'thon'])", "b = ''.join(['py', 'thon'])", "print(a == b, sys.intern(a) is sys.intern(b), len({a, b}), {1: 'x', 1.0: 'y'.upper()})"), ['intern makes equal strings one object; 1 and 1.0 are the same key and the later value wins.']),
    po('h', 4, 'Characters, bytes and a byte that is not UTF-8. What does this program print?', L("text = 'na\\u00efve \\U0001F600'", "raw = b'caf\\xe9'", 'print(len(text), len(text.encode("utf-8")), len(text.encode("utf-16-le")))', "print(ascii(raw.decode('utf-8', errors='surrogateescape')))"), ['len counts characters; UTF-8 uses 2 bytes for the i with the dots and 4 for the emoji; UTF-16 uses 2 for most.']),
  ],
});

// ------------------------------------------------------------ py-bytecode
entries.push({
  concept: 'py-bytecode',
  lesson: {
    mentalModel:
      'CPython compiles each function to bytecode for a stack machine; dis.dis shows it and f.__code__ holds the code object with co_varnames, co_names and co_argcount. A frame holds the running code and the current line (f_code, f_back), the stack is about 1000 frames deep, and sys.settrace calls your function for each line. Since 3.11 the interpreter specialises hot instructions. An import creates the module, stores it in sys.modules and then runs it. Bytecode is not stable across versions: the listings here are from Python 3.14.',
    snippet: S.bySnippet,
    gotcha: 'Never write code that depends on opcode names: the dis documentation promises nothing between versions. Python 3.12 shows LOAD_FAST where 3.14 shows LOAD_FAST_BORROW.',
  },
  questions: [
    mcq('a', 1, 'In Python 3.14, what does `dis.dis(f)` show for a function `f`?', ['The source lines of f', 'The bytecode instructions of f\'s code object', 'The machine code the CPU runs for f', 'The names of the variables in f'], 1, ['Disassembling means turning compiled code back into readable instructions.'], { checks: [{ code: L('import dis', 'def f(a):', '    return a', "print('RETURN_VALUE' in [i.opname for i in dis.get_instructions(f)])"), output: 'True' }] }),
    po('b', 2, 'A function\'s code object records its names. What does this program print?', L('def area(w, h):', '    total = w * h', '    return round(total)', 'c = area.__code__', 'print(c.co_varnames, c.co_names, c.co_argcount)'), ['Arguments come first among the local names; round is a global.']),
    sa('c', 2, 'Which special attribute of a function holds its compiled code object? Give the name with its underscores.', ['__code__'], 'text', ['It is a dunder name, like __name__.'], { checks: [{ code: L('def f(): pass', "print(f.__code__.__class__.__name__, [n for n in dir(f) if n == '__code__'][0])"), output: 'code __code__' }] }),
    multi(
      'd',
      3,
      'Which statements about CPython bytecode are true?',
      ['It runs on a virtual machine that uses a stack', 'It is cached in `.pyc` files so the next run can skip compiling', 'It is guaranteed to be identical in every Python version', 'Since 3.11 the interpreter adapts (specialises) hot instructions', '`dis` output is portable to other Python implementations'],
      [0, 1, 3],
      ['The dis documentation says what is and is not guaranteed.'],
      { docs: 'https://docs.python.org/3/library/dis.html', claim: 'No guarantees are made that bytecode will not be added, removed, or changed between versions of Python.' },
    ),
    po('e', 3, 'A function asks who called it. What does this program print?', L('import sys', 'def who():', '    return sys._getframe(1).f_code.co_name', 'def outer():', '    return who()', 'print(outer(), who())'), ['_getframe(1) is the caller\'s frame; its code object has the name of the function running there.']),
    mcq(
      'f',
      4,
      'A module `mod.py` starts with `import sys; print("mod" in sys.modules)` and is imported by another file. What does it print, and why?',
      ['False, because the module is stored only after it has run', 'True, because the import system stores the module in sys.modules before it runs the module\'s code', 'An error, because sys.modules is empty during imports', 'It prints nothing, since modules cannot print'],
      1,
      ['This is why a circular import sees a half-built module.'],
      { checks: [{ files: { 'mod.py': L('import sys', "print('inside:', 'mod' in sys.modules)") }, code: 'import mod', output: 'inside: True' }] },
    ),
  ],
});

// ------------------------------------------------------------ py-concurrency
entries.push({
  concept: 'py-concurrency',
  lesson: {
    mentalModel:
      'Threads and asyncio suit waiting on I/O; processes suit CPU-bound work. In the standard CPython build the GIL lets one thread run bytecode at a time, which protects the interpreter but not your logic: count += 1 can still lose updates. Free-threaded builds (3.13 experimental, 3.14 officially supported but optional) remove the GIL, and concurrent.interpreters (3.14) gives each interpreter its own. asyncio runs coroutines on one thread that take turns at await; cancel raises CancelledError at the next await. Threads cannot start in this page, so the thread facts are read, not run.',
    snippet: S.ccSnippet,
    gotcha: 'The GIL makes the interpreter safe, not your program: i = i + 1 on shared state is several steps and a thread switch can fall between them. Use a Lock or a queue.',
  },
  questions: [
    mcq('a', 1, 'A program does heavy arithmetic on large data and you want it to use several CPU cores in standard CPython. What does the threading documentation advise?', ['Start many threads', 'Use multiprocessing or concurrent.futures.ProcessPoolExecutor', 'Use asyncio with more tasks', 'Increase the recursion limit'], 1, ['Which tool is not held back by the GIL?'], { docs: 'https://docs.python.org/3/library/threading.html', claim: 'you are advised to use multiprocessing or concurrent.futures.ProcessPoolExecutor.' }),
    sa('b', 1, 'What do the letters GIL stand for? Answer in words.', ['global interpreter lock'], 'text', ['The first word is "global".'], { docs: 'https://docs.python.org/3/glossary.html#term-global-interpreter-lock', claim: 'The mechanism used by the CPython interpreter to assure that only one thread executes Python bytecode at a time.' }),
    mcq(
      'c',
      2,
      'Two coroutines each run `print(n, 1)`, `await asyncio.sleep(0)`, `print(n, 2)`, started together with `asyncio.gather` as `x` then `y`. In what order are the lines printed?',
      ['x 1, x 2, y 1, y 2', 'x 1, y 1, y 2, x 2', 'x 1, y 1, x 2, y 2', 'y 1, x 1, y 2, x 2'],
      2,
      ['A coroutine runs until it awaits; then the next one gets its turn.'],
      { checks: [{ code: L('import asyncio', 'async def w(n):', "    print(n, 1)", '    await asyncio.sleep(0)', "    print(n, 2)", 'async def main():', "    await asyncio.gather(w('x'), w('y'))", 'asyncio.run(main())'), output: 'x 1\ny 1\nx 2\ny 2' }] },
    ),
    multi(
      'd',
      3,
      'Which statements about the GIL in the standard CPython build are true?',
      ['Only one thread executes Python bytecode at a time', 'Threads that wait for I/O can still run usefully in parallel with each other', 'CPU-bound threads get faster with each added core', 'It makes `i = i + 1` on a shared variable safe', 'Python may switch threads between bytecode instructions'],
      [0, 1, 4],
      ['Think about what the lock protects: the interpreter or your logic?'],
      { docs: 'https://docs.python.org/3/faq/library.html#what-kinds-of-global-value-mutation-are-thread-safe', claim: 'In general, Python offers to switch among threads only between bytecode instructions' },
    ),
    mcq(
      'e',
      3,
      'What is the status of the free-threaded (no-GIL) build in Python 3.14?',
      ['Removed again', 'Officially supported but still optional (PEP 779, phase II)', 'The default build for every platform', 'Still only an unsupported experiment, as in 3.13'],
      1,
      ['PEP 779 describes three phases; 3.14 is the second.'],
      { docs: 'https://peps.python.org/pep-0779/', claim: 'Phase II would make the free-threaded build officially supported but still optional' },
    ),
    sa('f', 4, 'Which function of the `sys` module (its name starts with an underscore) tells a running program whether the GIL is enabled? Write the full dotted name.', ['sys._is_gil_enabled', '_is_gil_enabled', 'sys._is_gil_enabled()'], 'text', ['The Python support for free threading guide names it.'], { docs: 'https://docs.python.org/3/howto/free-threading-python.html', claim: 'The new sys._is_gil_enabled() function can be used to check whether the GIL is actually disabled in the running process.' }),
    multi(
      'g',
      4,
      'Which statements about multiple interpreters (PEP 734, the `concurrent.interpreters` module added in 3.14) are true?',
      ['They live in one process and can be created and run from Python code', 'Interpreters do not share the GIL, so threads with separate interpreters can use several cores', 'They are a safe sandbox for running untrusted code', 'The module is available on WebAssembly', 'Extension modules can break the isolation between interpreters'],
      [0, 1, 4],
      ['The documentation warns about security-sensitive uses.'],
      { docs: 'https://docs.python.org/3/library/concurrent.interpreters.html', claim: 'interpreters are sufficiently isolated that they do not share the GIL, which means combining threads with multiple interpreters enables full multi-core parallelism.' },
    ),
    po('h', 4, 'One task fails inside a TaskGroup while another is waiting. What does this program print?', L('import asyncio', 'async def waits():', '    try:', '        await asyncio.sleep(10)', '    finally:', "        print('waiter stopped')", 'async def boom():', "    raise ValueError('x')", 'async def main():', '    async with asyncio.TaskGroup() as tg:', '        tg.create_task(waits())', '        tg.create_task(boom())', 'try: asyncio.run(main())', "except* ValueError as eg: print('caught', len(eg.exceptions))"), ['A failing task makes the group cancel the others, and the errors arrive together as a group.']),
  ],
});

// ------------------------------------------------------------ py-packaging-perf
entries.push({
  concept: 'py-packaging-perf',
  lesson: {
    mentalModel:
      'A virtual environment gives a project its own packages; python -m pip install fills it and pyproject.toml describes the project, its dependencies and its entry points. Installers prefer wheels, which are ready to copy and carry Python, ABI and platform tags, to source distributions, which need a build. List append, indexing and dict and set lookups are constant on average, x in a list and insert(0, x) are linear, and a deque is constant at both ends. Measure with timeit and cProfile and expect noise. C extensions and Pyodide limits mark where Python stops, and audit hooks, -I and -P harden a program but sandboxing in-process is unreliable.',
    snippet: S.ppSnippet,
    gotcha: 'A venv is not portable and not committed: recreate it from pyproject.toml and a requirements file. And x in a list scans the whole list; switch to a set when you test membership often.',
  },
  questions: [
    mcq('a', 1, 'Why create a separate virtual environment for each project?', ['So that each project has its own versions of installed packages and one cannot break another', 'So that Python code runs faster', 'Because Python refuses to install packages otherwise', 'So that the project can use threads'], 0, ['Think about two projects that need different versions of one library.'], { docs: 'https://packaging.python.org/en/latest/guides/installing-using-pip-and-virtual-environments/', claim: 'will not interfere with another project’s environment' }),
    sa('b', 2, 'Which file at the root of a modern Python project holds the `[project]` table with its name and dependencies? Give the file name.', ['pyproject.toml'], 'text', ['The name says what it is: a TOML file for the project.'], { docs: 'https://packaging.python.org/en/latest/discussions/package-formats/', claim: 'typically [project] in pyproject.toml, and translated by the build backend into PKG-INFO.' }),
    mcq('c', 2, 'Why do installers like pip prefer a wheel to a source distribution (sdist)?', ['A wheel is directly installable because it holds exactly the files to copy, while an sdist must be built first', 'A wheel is always smaller than the source', 'An sdist cannot contain Python code', 'A wheel runs on every operating system'], 0, ['Which one needs a build backend before it can be installed?'], { docs: 'https://packaging.python.org/en/latest/discussions/package-formats/', claim: 'This makes installation much faster for your users, since a wheel is directly installable.' }),
    multi(
      'd',
      3,
      'Which statements about the cost of built-in operations are true?',
      ['`list.append(x)` takes constant time (amortised)', '`x in some_list` takes time proportional to the length of the list', '`list.insert(0, x)` takes constant time', '`x in some_set` takes constant time on average', '`deque.popleft()` must move every other item'],
      [0, 1, 3],
      ['Which operations have to shift or scan items?'],
      { docs: 'https://docs.python.org/3/builtins/time-complexity.html', claim: 'inserting at index k shifts the elements from k onwards one slot to the right, moving n - k elements.' },
    ),
    sa('e', 3, 'Which function of the `timeit` module runs a snippet several times and returns a list of results, of which the documentation says to look at the minimum? Give its name.', ['repeat', 'timeit.repeat'], 'text', ['The name says what it does with the measurement.'], { docs: 'https://docs.python.org/3/library/timeit.html', claim: 'So the min() of the result is probably the only number you should be interested in.' }),
    mcq(
      'f',
      4,
      'A team plans to restrict untrusted code with `sys.addaudithook`, rejecting dangerous events. What does the documentation say?',
      ['It is a reliable sandbox if the hook is written in Python', 'Audit hooks are for collecting information and are not suitable for implementing a sandbox, because malicious code can bypass them', 'Audit hooks only work on Windows', 'Audit hooks are called only for network events'],
      1,
      ['Read the note at the end of the sys.addaudithook entry.'],
      { docs: 'https://docs.python.org/3/library/sys.html#sys.addaudithook', claim: 'They are not suitable for implementing a "sandbox". In particular, malicious code can trivially disable or bypass hooks added using this function.' },
    ),
    mcq(
      'g',
      4,
      'A compiled C extension is built against the stable ABI (abi3). What does that give its users?',
      ['It works with several Python versions without being compiled again', 'It runs without the GIL', 'It also runs in WebAssembly builds', 'It is written in pure Python'],
      0,
      ['ABI stands for application binary interface: the compiled form of the C API.'],
      { docs: 'https://docs.python.org/3/c-api/stable.html', claim: 'Python’s Stable ABI allows extensions to be compatible with multiple versions of Python, without recompilation.' },
    ),
    mcq(
      'h',
      4,
      'A wheel is named `tally-1.0-py3-none-any.whl`. What do its tags `none` and `any` tell an installer?',
      ['It has no compiled code (no ABI) and fits any platform', 'It is an empty package', 'It only installs on systems without Python', 'It has no version'],
      0,
      ['After the version come three tags: Python, ABI and platform.'],
      { docs: 'https://packaging.python.org/en/latest/specifications/binary-distribution-format/', claim: 'with no ABI (pure Python), on any CPU architecture.' },
    ),
  ],
});

// ------------------------------------------------------------ answer positions (spread so no position holds more than a third of the chapter's mcq)
const TARGET = { 'py-object-model:a': 3, 'py-object-model:f': 0, 'py-memory-gc:a': 1, 'py-memory-gc:f': 2, 'py-bytecode:a': 0, 'py-bytecode:f': 2, 'py-concurrency:a': 3, 'py-concurrency:c': 0, 'py-concurrency:e': 1, 'py-packaging-perf:a': 1, 'py-packaging-perf:c': 3, 'py-packaging-perf:f': 2, 'py-packaging-perf:g': 0, 'py-packaging-perf:h': 1 };
for (const e of entries)
  for (const q of e.questions) {
    const t = TARGET[`${e.concept}:${q.key}`];
    if (t === undefined || q.type !== 'mcq') continue;
    const c = q.answerKey.correct;
    [q.choices[c], q.choices[t]] = [q.choices[t], q.choices[c]];
    q.answerKey.correct = t;
  }
