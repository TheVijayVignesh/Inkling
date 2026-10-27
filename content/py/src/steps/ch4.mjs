// Python Chapter 4 · Modules and the standard library (WP-PY-456). Facts checked against the tutorial (modules, input/output), the
// reference (import system), and the library pages for re, json, csv, pathlib, tomllib, configparser, datetime, collections,
// typing. Multi-file examples run with `files` in the step's verify; the text names every file the example needs. Nothing prints
// a clock, an address, a hash, a path or a set of strings. 3.12+ idioms; version-specific features are labelled.
import { L, guess, reasoned, explain, explainErr, watch, gotcha, recap, pydoc, pep } from '../lib.mjs';

export const sources = {
  'py-modules': [
    pydoc('tutorial/modules.html', 'Tutorial: modules, packages and `__name__`'),
    pydoc('reference/import.html', 'Reference: the import system'),
    pydoc('library/sys.html#sys.modules', 'sys.modules'),
    pydoc('library/__main__.html', '`__main__`: top-level code environment'),
  ],
  'py-files-formats': [
    pydoc('tutorial/inputoutput.html#reading-and-writing-files', 'Tutorial: reading and writing files'),
    pydoc('library/pathlib.html', 'pathlib: object-oriented filesystem paths'),
    pydoc('library/json.html', 'json: encoder and decoder'),
    pydoc('library/csv.html', 'csv: reading and writing CSV files'),
  ],
  'py-regex': [
    pydoc('library/re.html', 're: regular expression operations'),
    pydoc('howto/regex.html', 'Regular expression HOWTO'),
    pydoc('library/re.html#match-objects', 're: match objects'),
  ],
  'py-datetime': [
    pydoc('library/datetime.html', 'datetime: basic date and time types'),
    pydoc('library/datetime.html#strftime-and-strptime-behavior', 'strftime and strptime behaviour'),
    pydoc('library/datetime.html#aware-and-naive-objects', 'Aware and naive objects'),
  ],
  'py-collections': [
    pydoc('library/collections.html', 'collections: container datatypes'),
    pydoc('library/heapq.html', 'heapq: heap queue algorithm'),
    pydoc('library/bisect.html', 'bisect: array bisection algorithm'),
    pydoc('library/statistics.html', 'statistics: mathematical statistics functions'),
  ],
  'py-typing': [
    pydoc('library/typing.html', 'typing: support for type hints'),
    pydoc('reference/compound_stmts.html#generic-functions', 'Reference: generic functions and the `type` statement'),
    pep(695, 'Type parameter syntax'),
    pep(749, 'Implementing PEP 649 (3.14)'),
  ],
};

// ---------------------------------------------------------------- py-modules
const moImports = L('import math', 'from math import floor, ceil as up', 'import statistics as st', 'print(math.pi > 3, floor(2.7), up(2.1), st.mean([1, 2, 6]))');
const moOnce = L('import sys', 'import helper', 'import helper', "print('helper' in sys.modules, helper.double(4))");
const moOnceFiles = { 'helper.py': L("print('helper loaded')", 'def double(n):', '    return n * 2') };
const moPkg = L('import shapes', 'from shapes.core import perimeter', 'print(shapes.area(3, 4), perimeter(3, 4))', 'print(shapes.__name__)');
const moPkgFiles = {
  'shapes/__init__.py': L('from .core import area', "__all__ = ['area']"),
  'shapes/core.py': L('def area(w, h):', '    return w * h', 'def perimeter(w, h):', '    return 2 * (w + h)'),
};
const moMain = L('import tool', 'print(__name__)');
const moMainFiles = { 'tool.py': L("print('tool name is', __name__)", "if __name__ == '__main__':", "    print('tool run directly')") };
const moVersion = L('from __future__ import annotations', 'import sys', 'print(sys.version_info >= (3, 12), sys.version_info[0])');
const moShadow = L('import statistics', "print(hasattr(statistics, 'mean'))");
export const modSnippet = L('import sys', 'import json', 'def main():', "    print('ran', __name__)", '', "if __name__ == '__main__':", '    main()', "print('json' in sys.modules)");


// ---------------------------------------------------------------- py-files-formats
const ffOpen = L("with open('notes.txt', 'w', encoding='utf-8') as f:", "    f.write('one\\ntwo\\n')", "with open('notes.txt', 'a', encoding='utf-8') as f:", "    f.write('three')", "with open('notes.txt', encoding='utf-8') as f:", '    for line in f:', '        print(repr(line))');
const ffPath = L('from pathlib import Path', "p = Path('data') / 'reports' / 'jan.csv'", 'print(p, p.name, p.suffix, p.stem, p.parent)', 'p.parent.mkdir(parents=True)', "p.write_text('x,y\\n1,2\\n')", "print(p.exists(), p.read_text().splitlines())", "print(p.with_suffix('.txt'), [q.name for q in p.parent.glob('*.csv')])");
const ffJson = L('import json', "d = {'b': (1, 2), 'a': None, 'n': 3.0, 't': True}", 'print(json.dumps(d, sort_keys=True))', 'print(json.loads(\'[1, 2.5, "x", null, true]\'))', "print(json.dumps({'k': [1, 2]}, indent=2))", "print(json.dumps({1, 2}, default=sorted), json.dumps(float('nan')))");
const ffCsv = L('import csv', 'import io', "text = 'name,note\\nAda,\"likes, commas\"\\nBo,\"two\\nlines\"\\n'", 'print(list(csv.reader(io.StringIO(text))))', 'for row in csv.DictReader(io.StringIO(text)):', "    print(row['name'], len(row['note']))", 'out = io.StringIO()', "csv.writer(out, lineterminator='\\n').writerow(['x,y', 'z'])", "print(out.getvalue(), end='')");
const ffToml = L('import tomllib', 'import configparser', "cfg = tomllib.loads('[server]\\nport = 8080\\nname = \"demo\"\\n')", 'print(cfg)', 'ini = configparser.ConfigParser()', "ini.read_string('[Server]\\nPort = 8080\\nHost = h\\nUrl = http://%(host)s:%(port)s/\\n')", "print(ini['Server']['port'], ini.getint('Server', 'port') + 1, list(ini['Server']))", "print(ini['Server']['url'])");
const ffStruct = L('import struct', 'import io', "packed = struct.pack('<hI', 1, 2)", 'print(packed, len(packed))', 'print(struct.unpack(\'<hI\', packed))', 'raw = io.BytesIO(packed)', 'print(raw.read(2), raw.tell(), raw.read())');
const ffEnc = L("raw = b'caf\\xe9'", 'try:', "    raw.decode('utf-8')", 'except UnicodeDecodeError:', "    print('not UTF-8')", "text = raw.decode('utf-8', errors='surrogateescape')", "print(ascii(text), text.encode('utf-8', errors='surrogateescape') == raw)");
export const ffSnippet = L('import json', 'from pathlib import Path', "p = Path('cfg.json')", "p.write_text(json.dumps({'depth': 2, 'tags': ['a', 'b']}))", 'data = json.loads(p.read_text())', "print(data['depth'] + 1, data['tags'])");



// ---------------------------------------------------------------- py-regex
const reMatch = L('import re', "text = 'order 66 and order 7'", "print(re.match(r'\\d+', text))", "m = re.search(r'\\d+', text)", 'print(m.group(), m.span())', "print(bool(re.fullmatch(r'order \\d+', 'order 66')))", "print(bool(re.match(r'\\d+$', '66\\n')), bool(re.fullmatch(r'\\d+', '66\\n')))");
const reRaw = L('import re', "print(len('\\n'), len(r'\\n'))", "print(re.findall(r'[a-z]+\\d?', 'ab1 cd e5'))", "print(re.findall(r'\\bcat\\b', 'cat concat cat.'))", "print(re.findall(r'[^\\S\\n]+', 'a \\t b\\nc'))");
const reGroups = L('import re', "m = re.search(r'(\\d{4})-(\\d{2})-(?P<day>\\d{2})', 'on 2026-10-27!')", "print(m.group(0), m.group(1), m.group('day'), m.groups())", "print(m.groupdict(), m.start('day'))");
const reFind = L('import re', "s = 'a1 b22 c333'", "print(re.findall(r'[a-z](\\d+)', s))", "print([(m.start(), m.group()) for m in re.finditer(r'\\d+', s)])", "print(re.sub(r'\\d+', lambda m: str(len(m.group())), s))", "print(re.sub(r'(\\w)(\\d+)', r'\\2\\1', s))");
const reLazy = L('import re', "html = '<b>one</b><b>two</b>'", "print(re.findall(r'<b>(.*)</b>', html))", "print(re.findall(r'<b>(.*?)</b>', html))", "print(re.findall(r'^\\w+', 'Hi\\nyou', re.M), re.search('HI', 'hi', re.I) is not None)", "pat = re.compile(r'(\\d+)  # digits', re.X)", "print(pat.findall('a12 b3'))", "print(pat.match('a12 b3', 1).span())");
const reLook = L('import re', "print(re.findall(r'\\w+(?=,)', 'a,bb,c'))", "print(re.findall(r'(?<=\\$)\\d+', 'cost $15 or 20'))", "print(re.sub(r'\\s+', ' ', 'a   b \\n c'))", "print(re.sub(r'(?<=[a-z])(?=[A-Z])', '_', 'fooBarBaz'))", "print(re.findall(r'\\b(?!cat)\\w+', 'cat dog'))");
export const reSnippet = L('import re', "line = 'GET /users/42 HTTP/1.1'", "m = re.match(r'(?P<verb>[A-Z]+) (?P<path>\\S+)', line)", "print(m['verb'], m['path'])", "print(re.findall(r'\\d+', m['path']))");



// ---------------------------------------------------------------- py-datetime
const dtBasic = L('from datetime import date, datetime, timedelta', 'd = date(2026, 10, 27)', 'print(d.weekday(), d.isoformat(), d + timedelta(days=5))', 'dt = datetime(2026, 10, 27, 12, 30)', 'print(dt + timedelta(hours=14), dt.date())', 'print(date(2026, 12, 25) - d)');
const dtMonth = L('import calendar', 'from datetime import date, timedelta', 'print(calendar.isleap(2028), calendar.monthrange(2026, 2)[1])', 'print(date(2028, 2, 28) + timedelta(days=1))', 'print(date(2026, 3, 1) - timedelta(days=1))', 'try:', '    date(2026, 2, 29)', 'except ValueError as e:', '    print(type(e).__name__)');
const dtParse = L('from datetime import datetime', "dt = datetime.fromisoformat('2026-10-27T09:05:00')", "print(dt.strftime('%A %d %B %Y, %H:%M'))", "p = datetime.strptime('27/10/26 21:07', '%d/%m/%y %H:%M')", 'print(p.isoformat(), p.year)');
const dtAware = L('from datetime import datetime, timezone, timedelta', 'utc = datetime(2026, 10, 27, 12, 0, tzinfo=timezone.utc)', 'ist = utc.astimezone(timezone(timedelta(hours=5, minutes=30)))', 'print(utc.isoformat(), ist.isoformat(), utc == ist)', 'naive = datetime(2026, 10, 27, 12, 0)', 'print(naive.tzinfo)', 'print(naive == utc)', 'try:', '    naive < utc', 'except TypeError as e:', "    print('TypeError')");
const dtDivmod = L('from datetime import timedelta', 'span = timedelta(days=1, hours=3, minutes=25, seconds=40)', 'secs = int(span.total_seconds())', 'h, rest = divmod(secs, 3600)', 'm, s = divmod(rest, 60)', 'print(secs, h, m, s, span.days, span.seconds)');
const dtTest = L('from datetime import datetime, timezone', 'def is_expired(expiry, now):', '    return now >= expiry', '', 'exp = datetime(2026, 1, 1, tzinfo=timezone.utc)', 'before = datetime(2025, 12, 31, 23, 59, tzinfo=timezone.utc)', 'print(is_expired(exp, before), is_expired(exp, exp))');
export const dtSnippet = L('from datetime import date, timedelta', 'start = date(2026, 2, 27)', 'for n in range(3):', "    print(start + timedelta(days=n), (start + timedelta(days=n)).strftime('%a'))");



// ---------------------------------------------------------------- py-collections
const coCount = L('from collections import defaultdict, Counter', 'groups = defaultdict(list)', "for w in ['ant', 'bee', 'ape', 'bat']:", '    groups[w[0]].append(w)', 'print(dict(groups))', "c = Counter('mississippi')", "print(c['s'], c['z'], c.most_common(2))", "c.update('ss')", "print(c['s'])");
const coQueue = L('import bisect', 'import heapq', 'from collections import deque', 'q = deque([1, 2, 3], maxlen=3)', 'q.append(4)', 'q.appendleft(0)', 'print(q)', 'print(q.popleft())', 'h = []', 'for n in [5, 1, 4]:', '    heapq.heappush(h, n)', 'print(heapq.heappop(h), heapq.nsmallest(2, [9, 3, 7]))', 'print(bisect.bisect([10, 20, 30], 25))');
const coNamed = L('from collections import namedtuple, ChainMap, OrderedDict', "Point = namedtuple('Point', ['x', 'y'])", 'p = Point(1, y=2)', 'print(p, p.x + p.y, p._replace(x=9), p[1])', "cfg = ChainMap({'size': 3}, {'color': 'red', 'size': 1})", "print(cfg['size'], cfg['color'], list(cfg))", 'a = OrderedDict(x=1, y=2)', 'b = OrderedDict(y=2, x=1)', 'print(a == b, dict(a) == dict(b))', "a.move_to_end('x')", 'print(list(a))');
const coOp = L('import operator', 'import statistics', "rows = [('b', 2), ('a', 3)]", 'print(sorted(rows, key=operator.itemgetter(1)))', 'print(statistics.mean([2, 4, 9]), statistics.median([5, 1, 3, 2]), statistics.mode([1, 2, 2, 3]))', 'print(list(map(operator.mul, [1, 2], [3, 4])))');
const coMap = L('import base64', 'import hashlib', 'import textwrap', "print(hashlib.sha256(b'abc').hexdigest()[:8])", "print(base64.b64encode(b'hi'))", "print(textwrap.shorten('one two three four', width=12))");
const coGot = L('from collections import defaultdict', 'd = defaultdict(int)', "print(d['x'], 'x' in d, len(d))", "print(d.get('y'), 'y' in d)");
export const coSnippet = L('from collections import Counter, deque', "words = 'to be or not to be'.split()", 'print(Counter(words).most_common(1))', 'recent = deque(words, maxlen=2)', 'print(list(recent))');



// ---------------------------------------------------------------- py-typing
const tyHints = L("name: str = 'Ada'", 'ids: list[int] = [1, 2]', 'lookup: dict[str, int] = {}', 'maybe: int | None = None', '', 'def greet(who: str, times: int = 1) -> str:', '    return who * times', '', 'print(greet.__annotations__)', "print(greet('ab', 2))");
const tyUnion = L('from collections.abc import Callable', '', 'def apply(f: Callable[[int], str], n: int) -> str:', '    return f(n)', '', 'def label(x: int | None) -> str:', '    if x is None:', "        return 'none'", '    return str(x + 1)', '', 'print(apply(str, 4), label(None), label(1))');
const tyGeneric = L('from typing import Annotated, get_args, get_origin, get_type_hints', '', 'def first[T](items: list[T]) -> T:', '    return items[0]', '', 'type Pair[A] = tuple[A, A]', 'p: Pair[int] = (1, 2)', "print(first(['a', 'b']), first([3]), p, type(Pair).__name__)", "Height = Annotated[int, 'cm']", '', 'def grow(h: Height): ...', 'print(get_origin(list[int]), get_args(Height))', 'print(get_type_hints(grow), get_type_hints(grow, include_extras=True))');
const tyProto = L('from typing import Protocol', '', 'class Speaker(Protocol):', '    def speak(self) -> str: ...', '', 'class Dog:', '    def speak(self) -> str:', "        return 'woof'", '', 'def talk(s: Speaker) -> str:', '    return s.speak()', '', 'print(talk(Dog()))');
const tyTD = L('from typing import Literal, Self, TypedDict', 'class Movie(TypedDict):', '    title: str', '    year: int', 'class Box:', '    def __init__(self) -> None:', '        self.n = 0', '    def inc(self) -> Self:', '        self.n += 1', '        return self', "m: Movie = {'title': 'Alien', 'year': 1979}", "mode: Literal['r', 'w'] = 'x'", 'print(m[\'year\'], Box().inc().inc().n, mode)');
const tyLazy = L('from annotationlib import Format, get_annotations', 'def g(a: Later) -> None:', '    pass', "print('defined')", 'try:', '    g.__annotations__', 'except NameError:', "    print('NameError')", 'print(get_annotations(g, format=Format.STRING))', 'class Later:', '    pass', 'print(g.__annotations__)');
const tyGot = L('def f(x: int | None) -> str:', '    return str(x)', '', 'try:', '    f()', 'except TypeError:', "    print('still required')");
export const tySnippet = L('def total(prices: list[float], tax: float = 0.5) -> float:', '    return sum(prices) * (1 + tax)', '', "print(total([10.0, 5.0]), total.__annotations__['tax'])", 'print(total([2, 4]))');


// ---------------------------------------------------------------- steps
export default {
  'py-modules': [
    guess(
      'A file `helper.py` holds one line, `print(\'helper loaded\')`. `main.py` is below, in the same folder. How many times does "helper loaded" appear?',
      L('import helper', 'import helper', 'from helper import *', "print('done')"),
      ['Once', 'Three times', 'Never'],
      0,
      'A module is run the first time it is imported, then kept in a cache called `sys.modules`. The later imports find it there and run nothing.',
      'helper loaded\ndone',
      { files: { 'helper.py': "print('helper loaded')" } },
    ),
    explain(
      'Three ways to import',
      'A module is a Python file; `import` runs it and gives you its names. `import math` binds one name, `math`, and you write `math.pi`. `from math import floor` binds `floor` directly, and `ceil as up` renames it. `import statistics as st` renames the whole module. Only the names you wrote are bound: `from math import floor` does not define `math`. Prefer `import x` or `from x import name`; `from x import *` hides where names come from. The program shows `True 2 3 3`.',
      moImports,
      'True 2 3 3',
    ),
    explain(
      'A module runs once, then lives in sys.modules',
      '`sys.modules` is a dictionary from module names to module objects. The first `import helper` searches the folders in `sys.path` (the script\'s folder first, then the standard library), runs `helper.py` from top to bottom and stores the result in `sys.modules`. Every later `import helper`, in any file, returns the stored object and runs nothing. With `helper.py` holding one print call and a function `double`, the program shows `helper loaded` once, then `True 8`. Coming from JavaScript: this is the `require` cache, and an `import` line is a statement that runs when Python reaches it, not hoisted like an ES module import.',
      moOnce,
      { files: moOnceFiles, output: 'helper loaded\nTrue 8' },
    ),
    explain(
      'A package is a folder with an __init__.py',
      'A folder of modules is a package when it holds `__init__.py`, which runs when the package is imported. Inside a package a dot means "this package": `from .core import area` in `shapes/__init__.py` loads `shapes/core.py`. `__all__` lists the names `from shapes import *` brings in. Here `__init__.py` re-exports only `area`, so `shapes.area` works while `perimeter` is imported from `shapes.core` by its dotted name. A folder without `__init__.py` can still be imported (a namespace package), but write the file. To read an unfamiliar package, start with its `__init__.py` and its tests, then follow the imports from the entry file. The program shows `12 14` and `shapes`.',
      moPkg,
      { files: moPkgFiles, output: '12 14\nshapes' },
    ),
    explain(
      '__name__ and the main guard',
      'Every module has a `__name__`. For the file you run it is `"__main__"`; for an imported module it is the module\'s own name. `if __name__ == "__main__":` therefore runs code only when the file is the program, not when another file imports it: put the start-up call there. In the example `tool.py` prints its name and then, only if run directly, a second line. Imported from `main.py`, it prints `tool name is tool`, and `main.py` prints `__main__`. A package with a `__main__.py` file is started by `python -m shapes`.',
      moMain,
      { files: moMainFiles, output: 'tool name is tool\n__main__' },
    ),
    explainErr(
      'Circular imports',
      'If two modules import each other, one of them is asked for a name while it is still half run. Here `main.py` imports `a`. The first line of `a.py` is `from b import NAME`, so `b` starts. The first line of `b.py` is `from a import VALUE`: `a` is already in `sys.modules`, but it is still on its first line and has not defined `VALUE`. Python stops with an `ImportError` that names the partially initialized module.',
      L('import a', 'print(a.VALUE)'),
      'ImportError',
      'partially initialized',
      undefined,
      { files: { 'a.py': L('from b import NAME', "VALUE = 'a'"), 'b.py': L('from a import VALUE', "NAME = 'b'") } },
    ),
    watch('Run it and read the last line. To break the cycle, move the shared value into a third module that imports neither, or do the import inside the function that needs it, which runs after both modules have finished loading.'),
    gotcha(
      'Your own file can hide a library. Python looks in the script\'s folder first, so a file called `json.py` (or `random.py`, `email.py`) is imported instead of the standard module, and `import json` then gives you your file. Here a `statistics.py` that only prints a line is imported, so `statistics` has no `mean`. If a library \'has no attribute\' you know it has, look for a file of that name beside your script. ',
      moShadow,
      { files: { 'statistics.py': "print('my statistics')" }, output: 'my statistics\nFalse' },
    ),
    explain(
      'Versions and `from __future__`',
      '`sys.version_info` compares like a tuple, so `sys.version_info >= (3, 12)` guards a feature (this page runs Python 3.14). A `from __future__ import …` line must come before other code (only a docstring and comments may precede it); it turns on a behaviour early. Milestones worth knowing: 3.10 `match`; 3.11 `ExceptionGroup` and `tomllib`; 3.12 `type` statements and new f-string rules; 3.13 `batched(strict=)`; 3.14 template strings, deferred annotations and `except A, B:` without parentheses. Code that must run on older versions avoids what is newer. A feature is deprecated with a `DeprecationWarning` at least two releases before it is removed (PEP 387). The program shows `True 3`.',
      moVersion,
      'True 3',
    ),
    recap(
      'A module runs once, on first import; `sys.modules` caches it. `import x`, `from x import y` and `import x as z` bind only the names written.',
      'A folder with `__init__.py` is a package; `.` in `from .core import f` means "this package"; `__all__` controls `import *`.',
      '`__name__` is `"__main__"` for the file you run: the main guard keeps start-up code from running on import. A circular import fails with a half-built module, and a file named like a library shadows it.',
    ),
  ],
  'py-files-formats': [
    guess(
      'A dictionary with whole-number keys goes through JSON text and back. What does this program show?',
      L('import json', "data = {1: 'a', 2: 'b'}", 'print(json.loads(json.dumps(data)))'),
      ["{1: 'a', 2: 'b'}", "{'1': 'a', '2': 'b'}", 'TypeError'],
      1,
      'JSON object keys are always text, so `dumps` writes the keys `"1"` and `"2"`. Reading them back gives text keys: the round trip changed the dictionary.',
      "{'1': 'a', '2': 'b'}",
    ),
    explain(
      'Open a file with `with`, and say the encoding',
      '`open(name, mode)` returns a file object. The mode is `"r"` to read (the default), `"w"` to write (it empties an existing file first), `"a"` to append, `"x"` to create (an error if it exists); add `"b"` for bytes instead of text. `with` closes the file when its block ends, even after an error. In text mode say `encoding="utf-8"`; the default depends on the machine. Iterating a file gives one line at a time, each ending with its newline; `read()` returns everything and `readline()` one line. The program shows `\'one\\n\'`, `\'two\\n\'` and `\'three\'`, one per line.',
      ffOpen,
      "'one\\n'\n'two\\n'\n'three'",
    ),
    explain(
      'Paths with pathlib',
      '`pathlib.Path` treats a path as an object, not a string. The `/` operator joins parts (on any operating system), and `.name`, `.stem`, `.suffix` and `.parent` take it apart; `.with_suffix(".txt")` swaps the ending. `.write_text()` and `.read_text()` open, use and close a file in one call; `.exists()`, `.mkdir(parents=True)` and `.glob("*.csv")` ask, create and list. Prefer `Path` to gluing strings with `+` (in Node, `read_text()` is `fs.readFileSync(path, "utf8")`). The program shows `data/reports/jan.csv jan.csv .csv jan data/reports`, then `True [\'x,y\', \'1,2\']`, then `data/reports/jan.txt [\'jan.csv\']`. Here the files live in memory.',
      ffPath,
      "data/reports/jan.csv jan.csv .csv jan data/reports\nTrue ['x,y', '1,2']\ndata/reports/jan.txt ['jan.csv']",
    ),
    explain(
      'JSON: text for lists, dicts, numbers and null',
      '`json.dumps` turns Python data into JSON text and `json.loads` reads it back. Tuples become arrays, `None` becomes `null`, `True` becomes `true`; `sort_keys=True` orders the keys and `indent=2` lays it out. Object keys are always text. A value JSON has no form for, such as a set or a dataclass, raises `TypeError` unless you pass `default=` a function that converts it. `nan` is written as `NaN`, which strict JSON does not allow (`allow_nan=False` raises `ValueError`). Reading gives lists, never tuples. The program shows the sorted line, then `[1, 2.5, \'x\', None, True]`, a two-space indented object, and `[1, 2] NaN`.',
      ffJson,
      '{"a": null, "b": [1, 2], "n": 3.0, "t": true}\n[1, 2.5, \'x\', None, True]\n{\n  "k": [\n    1,\n    2\n  ]\n}\n[1, 2] NaN',
    ),
    explain(
      'CSV: quotes and commas inside fields',
      'A CSV line is not `line.split(",")`: a field in double quotes may hold commas and even newlines, and `""` is a quote inside it. `csv.reader` handles this and yields a list of strings per row; `csv.DictReader` uses the first row as keys. `csv.writer(file).writerow(row)` quotes only the fields that need it and ends each line with `\\r\\n` unless you pass `lineterminator`; `delimiter=";"` changes the separator. Both take any text file, such as `io.StringIO(text)`. For a real file, open it with `newline=""`. Values come back as text. The program shows the three rows, `Ada 13`, `Bo 9`, then `"x,y",z`.',
      ffCsv,
      "[['name', 'note'], ['Ada', 'likes, commas'], ['Bo', 'two\\nlines']]\nAda 13\nBo 9\n\"x,y\",z",
    ),
    explain(
      'TOML and INI: configuration files',
      '`tomllib` (3.11+) reads TOML into dictionaries, with numbers and booleans typed; it cannot write TOML. For a file, open it in binary: `tomllib.load(f)`. `configparser` reads INI files: sections in brackets, `key = value`. Its keys are folded to lower case, values are always text until you call `getint` or `getboolean`, and `%(name)s` in a value is replaced by another key of the section (write a literal percent sign as `%%`). The program shows `{\'server\': {\'port\': 8080, \'name\': \'demo\'}}`, then `8080 8081 [\'port\', \'host\', \'url\']` (the key `Port` became `port`) and `http://h:8080/`.',
      ffToml,
      "{'server': {'port': 8080, 'name': 'demo'}}\n8080 8081 ['port', 'host', 'url']\nhttp://h:8080/",
    ),
    explain(
      'Bytes, positions and safe writes',
      'Binary formats are bytes. `struct.pack(fmt, ...)` packs numbers into bytes: `<` means little-endian with standard sizes, `h` is a 2-byte integer, `I` a 4-byte one; `struct.unpack` returns a tuple. `io.BytesIO` is an in-memory binary file, and real files behave the same: `read(n)` moves a position forward, `tell()` reports it and `seek(0)` rewinds. To replace a file safely, write a temporary file and `os.replace` it over the original, so a crash never leaves half a file. `pickle` turns objects into bytes, but unpickling can run code: only load bytes you made. The program shows `b\'\\x01\\x00\\x02\\x00\\x00\\x00\' 6`, `(1, 2)`, then `b\'\\x01\\x00\' 2 b\'\\x02\\x00\\x00\\x00\'`.',
      ffStruct,
      "b'\\x01\\x00\\x02\\x00\\x00\\x00' 6\n(1, 2)\nb'\\x01\\x00' 2 b'\\x02\\x00\\x00\\x00'",
    ),
    watch('Run it, then in the first example replace the `for` loop with a single call to `f.read()` and look at the one long string. Nothing separates the lines except the newline each of them already carried.'),
    gotcha(
      'Text mode is not byte-exact. Reading turns `\\r\\n` into `\\n`, and writing turns `\\n` into the platform\'s line ending; `newline=""` switches that off. Bytes that are not valid UTF-8 raise `UnicodeDecodeError`: `errors="replace"` swaps them for a placeholder, and `errors="surrogateescape"` keeps each bad byte as a lone surrogate (`\'\\udce9\'` for byte E9), so encoding with the same handler gives the original bytes back. The program shows `not UTF-8`, then `\'caf\\udce9\' True`.',
      ffEnc,
      "not UTF-8\n'caf\\udce9' True",
    ),
    recap(
      'Use `with open(name, mode, encoding="utf-8")`; `"w"` empties the file, `"a"` appends; iterate a file for lines; `pathlib.Path` joins with `/` and has `.read_text()` and `.with_suffix()`. Text mode translates line endings unless `newline=""`.',
      '`json` maps tuples to arrays and keys to text; `csv` quotes fields (use `newline=""` on real files); `tomllib` only reads; `configparser` lower-cases keys and expands `%(name)s`.',
      '`struct` packs numbers into bytes; write a temporary file and `os.replace` it; `pickle` is only for data you trust; bad bytes need an `errors=` handler.',
    ),
  ],
  'py-regex': [
    guess(
      'Three searches on the same text. What does this program show?',
      L('import re', "print(bool(re.match('b', 'abc')), bool(re.search('b', 'abc')), bool(re.fullmatch('a', 'abc')))"),
      ['False True False', 'True True True', 'False False False'],
      0,
      '`match` only tries the start of the text, `search` looks anywhere, and `fullmatch` needs the whole text. `b` is not at the start, so `match` fails; `search` finds it; `a` is not all of `abc`.',
      'False True False',
    ),
    explain(
      'match, search and fullmatch; None means no match',
      'A regular expression (regex) is a pattern for text. `re.match(p, s)` tries the pattern at the start of `s`; `re.search` tries every position; `re.fullmatch` needs the pattern to cover the whole text. Each returns a match object, or `None` when nothing matches, so check before you use the result. `m.group()` is the matched text; `m.start()`, `m.end()` (just after the match) and `m.span()` give positions. `$` also matches just before a final newline, so `fullmatch` is the strict test. In JavaScript `str.match(re)` searches anywhere; Python\'s `re.match` anchors at the start. The program shows `None`, `66 (6, 8)`, `True`, then `True False`.',
      reMatch,
      'None\n66 (6, 8)\nTrue\nTrue False',
    ),
    explain(
      'Raw strings, classes and word boundaries',
      'Write a pattern as a raw string, `r"..."`, so Python leaves backslashes alone: `len("\\n")` is 1 but `len(r"\\n")` is 2, and the regex engine reads `\\n` itself. `\\d` is a digit, `\\w` a letter, digit or underscore, `\\s` white space, `\\S` anything that is not white space, `[a-z]` one character from a set, `[^a-z]` one character not in it, `?` makes the last item optional, `+` means one or more, and `\\b` marks a word boundary. Sets can nest these: `[^\\S\\n]` is white space that is not a line break. `findall` returns every non-overlapping match. The program shows `1 2`, `[\'ab1\', \'cd\', \'e5\']`, `[\'cat\', \'cat\']` and a list holding one run of a space, a tab and a space.',
      reRaw,
      "1 2\n['ab1', 'cd', 'e5']\n['cat', 'cat']\n[' \\t ']",
    ),
    explain(
      'Groups and named groups',
      'Parentheses make a group that remembers part of the match. `m.group(0)` is the whole match, `m.group(1)` the first group, and `m.groups()` all of them as a tuple. `(?P<name>...)` gives a group a name you can use with `m.group("name")`, `m["name"]` or `m.groupdict()`. `{4}` means exactly four repeats. The program shows `2026-10-27 2026 27 (\'2026\', \'10\', \'27\')` and then `{\'day\': \'27\'} 11`, where 11 is the index of the day group in the text.',
      reGroups,
      "2026-10-27 2026 27 ('2026', '10', '27')\n{'day': '27'} 11",
    ),
    explain(
      'findall, finditer and sub',
      '`findall` returns a list of strings, or of the group when the pattern has one group (a tuple when it has several). `finditer` yields match objects, so you also get positions. `re.sub(pattern, replacement, text)` replaces every match; the replacement can use `\\1` or `\\g<name>` for a group, or be a function that gets the match and returns the new text. The program shows `[\'1\', \'22\', \'333\']`, then the positions, then `a1 b2 c3` (each number replaced by its length) and `1a 22b 333c`.',
      reFind,
      "['1', '22', '333']\n[(1, '1'), (4, '22'), (8, '333')]\na1 b2 c3\n1a 22b 333c",
    ),
    explain(
      'Greedy or lazy, and flags',
      '`*`, `+` and `?` are greedy: they take as much as they can and give back only when the rest fails. `.*` between two tags therefore runs to the last closing tag. Add `?` (`.*?`) to take as little as possible. Flags change the whole pattern: `re.I` ignores case, `re.M` lets `^` match at each line start, `re.X` (verbose) ignores spaces and allows `#` comments. `re.compile(pattern, flags)` builds a pattern once for reuse, and its `match(text, 1)` starts trying at index 1 instead of at the start. The program shows `[\'one</b><b>two\']` for the greedy pattern, `[\'one\', \'two\']` for the lazy one, `[\'Hi\', \'you\'] True`, then `[\'12\', \'3\']` and the span `(1, 3)`.',
      reLazy,
      "['one</b><b>two']\n['one', 'two']\n['Hi', 'you'] True\n['12', '3']\n(1, 3)",
    ),
    watch('Run it and change `.*?` to `[^<]*`. This says "any characters except `<`", which cannot run past the end of a tag, and it also gives `[\'one\', \'two\']`. Often a character class that excludes the end is clearer than a lazy dot.'),
    explain(
      'Lookaround and tidying space',
      'A lookahead `(?=,)` requires what follows without using it up: `\\w+(?=,)` finds the words that are followed by a comma, and the comma stays out of the match. A lookbehind `(?<=\\$)` requires what comes before; it must have a fixed width. `(?!...)` and `(?<!...)` are the negative forms: that text must not be there. A pattern made only of lookarounds matches a position, not text, so `sub` inserts its replacement there. `\\s+` with `sub` collapses runs of white space. The program shows `[\'a\', \'bb\']`, then `[\'15\']`, then `a b c`, then `foo_Bar_Baz`, then `[\'dog\']`.',
      reLook,
      "['a', 'bb']\n['15']\na b c\nfoo_Bar_Baz\n['dog']",
    ),
    gotcha('A regex engine that backtracks can take exponential time. A pattern such as `(a+)+$` tried on thirty `a` characters followed by `b` makes the engine try an enormous number of ways to split the `a` characters before it fails. Nested quantifiers on input you do not control can hang a program. Keep patterns simple, limit repeats, and for markup such as HTML use a parser instead of a regex.'),
    recap(
      '`match` anchors at the start, `search` looks anywhere, `fullmatch` needs the whole text; all give `None` when nothing matches.',
      'Write patterns as raw strings. Groups capture; `(?P<name>...)` names them. `findall` returns strings, `finditer` match objects with positions, `sub` can take a function.',
      '`*`, `+` are greedy; `?` after them is lazy. Nested quantifiers can backtrack for a very long time.',
      '`\\S` is anything but white space and `[^...]` negates a set. A pattern of lookarounds alone matches a position, and `sub` can insert there.',
    ),
  ],
  'py-datetime': [
    guess(
      'Add 30 days to the last day of January. What does this program show?',
      L('from datetime import date, timedelta', 'print(date(2026, 1, 31) + timedelta(days=30))'),
      ['2026-03-02', '2026-03-01', 'ValueError: there is no 30 February'],
      0,
      'A `timedelta` counts days, not months, so the date moves forward 30 calendar days: 28 to the end of February, then 2 more.',
      '2026-03-02',
    ),
    explain(
      'date, datetime and timedelta',
      'A `date` is a calendar day, a `datetime` a day plus a time, and a `timedelta` a length of time. Subtracting two dates gives a `timedelta`; adding a `timedelta` to a date or datetime gives a later one. `d.weekday()` counts Monday as 0, so 27 October 2026, a Tuesday, is 1. `.isoformat()` writes `YYYY-MM-DD`. The program shows `1 2026-10-27 2026-11-01`, then `2026-10-28 02:30:00 2026-10-27`, then `59 days, 0:00:00`.',
      dtBasic,
      '1 2026-10-27 2026-11-01\n2026-10-28 02:30:00 2026-10-27\n59 days, 0:00:00',
    ),
    explain(
      'Month ends and leap years',
      'There is no "add a month" in `timedelta`; to reach month ends, count days or ask the `calendar` module. `calendar.isleap(year)` and `calendar.monthrange(year, month)` (a pair: the weekday of the 1st and the number of days) answer the leap-year and month-length questions; item `[1]` is the length. A date that does not exist, such as 29 February 2026, raises `ValueError`. The last day of February is the day before 1 March, in every year. The program shows `True 28`, `2028-02-29`, `2026-02-28` and `ValueError`.',
      dtMonth,
      'True 28\n2028-02-29\n2026-02-28\nValueError',
    ),
    explain(
      'Reading and writing text: iso, strftime, strptime',
      '`datetime.fromisoformat` reads the ISO 8601 form (`2026-10-27T09:05:00`, and from 3.11 a trailing `Z`) and `.isoformat()` writes it: use it to store dates. For other layouts `strftime(format)` writes and `strptime(text, format)` reads, with directives such as `%Y` (four-digit year), `%y` (two-digit year), `%m`, `%d`, `%H` (24-hour), `%I` and `%p` (12-hour clock, AM or PM), `%M` (minutes), `%S`, `%A` (day name), `%B` (month name). The text must match the format exactly, or `strptime` raises `ValueError`. The program shows `Tuesday 27 October 2026, 09:05` and `2026-10-27T21:07:00 2026`.',
      dtParse,
      'Tuesday 27 October 2026, 09:05\n2026-10-27T21:07:00 2026',
    ),
    explain(
      'Naive and aware, and UTC',
      'A datetime with no time zone is naive (`tzinfo` is `None`); one with a zone is aware. They cannot be ordered or subtracted: `<` and `-` raise `TypeError`, while `==` is just `False`. Keep times in UTC inside your program and convert at the edges, with `.astimezone(zone)`. Two aware datetimes are equal when they are the same instant, whatever their offsets. The program shows `2026-10-27T12:00:00+00:00 2026-10-27T17:30:00+05:30 True`, then `None`, `False` and `TypeError`. `zoneinfo` adds named zones with daylight saving, from the system data or the `tzdata` package (neither is in this runner). When clocks go back, one wall time happens twice and `fold` tells which.',
      dtAware,
      '2026-10-27T12:00:00+00:00 2026-10-27T17:30:00+05:30 True\nNone\nFalse\nTypeError',
    ),
    explain(
      'Durations with divmod',
      'A `timedelta` stores days and seconds; `total_seconds()` gives the whole length in seconds. To split seconds into hours, minutes and seconds, use `divmod(a, b)`, which returns the quotient and remainder together. Note that `span.seconds` is only the part below one day. The program shows `98740 27 25 40 1 12340`: 98,740 seconds is 27 hours, 25 minutes and 40 seconds.',
      dtDivmod,
      '98740 27 25 40 1 12340',
    ),
    watch('Run it and change `days=1` to `days=0`. The hours drop to 3, and `span.days` is 0 while `span.seconds` equals the whole duration. Compare the total with the pieces.'),
    gotcha(
      '`datetime.now()` returns a different answer on every run, so a test that uses it passes on some days and fails on others: pass the time in, as `is_expired(expiry, now)` does, and the same call always gives the same answer. In real code ask for `datetime.now(timezone.utc)`; `utcnow()` is deprecated since 3.12 because its result is naive. To time a task use `time.monotonic()`, which never runs backwards when the clock is adjusted. Coming from JavaScript: a `Date` is always one instant; a `datetime` may be naive. The program shows `False True`.',
      dtTest,
      'False True',
    ),
    recap(
      'A `timedelta` counts days and seconds, not months. Use `calendar` for leap years and month lengths; a date that does not exist raises `ValueError`.',
      '`isoformat`/`fromisoformat` store dates; `strftime`/`strptime` use format directives and must match exactly. A naive and an aware datetime cannot be ordered or subtracted.',
      'Keep UTC inside, convert at the edges, split durations with `divmod`, pass `now` in rather than calling `now()`, and use `time.monotonic()` to time a task.',
    ),
  ],
  'py-collections': [
    guess(
      'Count the letters of a word and ask for the two most common. What does this program show?',
      L('from collections import Counter', "print(Counter('banana').most_common(2))"),
      ["[('a', 3), ('n', 2)]", "[('b', 1), ('a', 3)]", "['a', 'n']"],
      0,
      '`Counter` maps each item to how many times it occurs. `most_common(2)` returns the two highest as (item, count) pairs, largest first.',
      "[('a', 3), ('n', 2)]",
    ),
    explain(
      'defaultdict and Counter',
      'The `collections` module holds containers built for common jobs. `defaultdict(list)` is a dictionary that, for a missing key, creates a new empty list instead of raising `KeyError`, so grouping needs no `if`. `Counter` counts what you give it; a missing item counts as 0 without being added, `most_common(n)` lists the top n (ties keep the order first seen), and `update` or `+` add more counts. The program shows `{\'a\': [\'ant\', \'ape\'], \'b\': [\'bee\', \'bat\']}`, then `4 0 [(\'i\', 4), (\'s\', 4)]` and `6`.',
      coCount,
      "{'a': ['ant', 'ape'], 'b': ['bee', 'bat']}\n4 0 [('i', 4), ('s', 4)]\n6",
    ),
    explain(
      'deque, heapq and bisect',
      'A list is slow at its front (every item shifts). A `deque` adds and removes at both ends quickly, and `maxlen` drops the oldest item when full: appending 4 pushes out 1 from the left, then `appendleft(0)` pushes out 4 from the right; `rotate(1)` moves the last item to the front. `heapq` keeps the smallest item first: `heappush` adds, `heappop` removes it, `nsmallest(n, items)` takes the n smallest. `bisect` finds where an item belongs in a sorted list (`bisect_left` before equal items, `bisect` after them) and `insort` inserts it there. The program shows `deque([0, 2, 3], maxlen=3)`, `0`, then `1 [3, 7]` and `2`.',
      coQueue,
      'deque([0, 2, 3], maxlen=3)\n0\n1 [3, 7]\n2',
    ),
    explain(
      'namedtuple, ChainMap and OrderedDict',
      '`namedtuple` makes a light tuple class whose fields have names: `p.x` as well as `p[0]`; it is immutable, and `_replace` returns a changed copy. `ChainMap(a, b)` looks up a key in `a` first, then `b`, and writes go to `a`: a layered view, handy for settings with defaults. A plain `dict` already keeps insertion order; `OrderedDict` additionally compares order when two are `==`, and has `move_to_end`. The program shows `Point(x=1, y=2) 3 Point(x=9, y=2) 2`, then `3 red [\'color\', \'size\']`, then `False True`, then `[\'y\', \'x\']`.',
      coNamed,
      "Point(x=1, y=2) 3 Point(x=9, y=2) 2\n3 red ['color', 'size']\nFalse True\n['y', 'x']",
    ),
    explain(
      'operator and statistics',
      '`operator` turns operators into functions: `itemgetter(1)` fetches item 1 of what it is given (a quick sort key), `mul` is `*`. `statistics` has `mean`, `median` (the middle value, or the average of the two middle ones) and `mode` (the most common value). `functools.cmp_to_key` turns an old two-argument comparison into a `key=`, and `total_ordering` fills in the other comparisons. The program shows `[(\'b\', 2), (\'a\', 3)]`, then `5 2.5 2`, then `[3, 8]`.',
      coOp,
      "[('b', 2), ('a', 3)]\n5 2.5 2\n[3, 8]",
    ),
    explain(
      'A map of the standard library',
      'Before writing a helper, find the module. Coming from Java: `deque` is an `ArrayDeque`, and `heapq` is a `PriorityQueue` kept in a plain list. Paths: `pathlib`; copy or delete trees: `shutil`; temporary files: `tempfile`; name patterns: `glob`; counting: `Counter`; queues: `deque`; smallest first: `heapq`; sorted insertion: `bisect`; text layout: `textwrap`; hashes: `hashlib`; base64 text: `base64`; averages: `statistics`; unique ids: `uuid`; `subprocess` and network modules exist but do not run in this runner. The program shows the first eight characters of a SHA-256 hash, a base64 byte string, and a shortened line.',
      coMap,
      "ba7816bf\nb'aGk='\none [...]",
    ),
    watch('Run it and change `maxlen=3` to `maxlen=2`, then predict the deque before you run it again. The deque keeps the newest items that fit.'),
    gotcha(
      'Reading a missing key from a `defaultdict` creates it. `d["x"]` returns 0 and leaves `x` in the dictionary, so merely looking changes the container and `len(d)` grows. The method `get` does not create anything. The program shows `0 True 1`, then `None False`.',
      coGot,
      '0 True 1\nNone False',
    ),
    recap(
      '`defaultdict` groups and counts without `if`; `Counter` counts and `most_common` ranks; `deque` is a queue with fast ends; `heapq` and `bisect` keep order cheaply.',
      '`namedtuple` names tuple fields, `ChainMap` layers lookups, plain `dict` keeps insertion order. `operator` and `statistics` replace small helpers.',
      'Look in the standard library first, and remember that reading a `defaultdict` key creates it.',
    ),
  ],
  'py-typing': [
    guess(
      'The parameter is annotated as an `int`, but the call passes text. What does this program show?',
      L('def double(n: int) -> int:', '    return n * 2', '', "print(double('ab'))"),
      ['abab', 'TypeError: expected int', 'abab, with a warning'],
      0,
      'Python does not check annotations when the code runs. The function simply does `n * 2` on the text, and repeating text twice is legal.',
      'abab',
    ),
    explain(
      'Annotations: the syntax',
      'A type hint (annotation) says what kind of value you intend. `name: str = "Ada"` annotates a variable; `def greet(who: str, times: int = 1) -> str` annotates parameters and the return value. Use the built-in generics `list[int]` and `dict[str, int]`, and `X | None` for "X or None". Python stores the hints and does nothing else with them: the function\'s `__annotations__` dictionary lists them, and `typing.get_type_hints(f)` returns them with quoted names turned into real types. Coming from TypeScript or Java: a separate tool (mypy, pyright) plays the compiler; Python itself never rejects a wrong hint. The program shows the dictionary of `greet` and then `abab`.',
      tyHints,
      "{'who': <class 'str'>, 'times': <class 'int'>, 'return': <class 'str'>}\nabab",
    ),
    explain(
      'Unions, None and Callable',
      '`int | None` means "an int, or None" (older code writes `Optional[int]`). A type checker such as mypy or pyright reads the hints without running the program and reports a mismatch; after `if x is None: return`, it knows `x` is an int. `Callable[[int], str]` is a function taking an int and returning text; import it from `collections.abc`. `Any` turns checking off for a value, `Final` marks a name that must not be rebound, `@overload` declares the call shapes a checker accepts, and `assert_never(x)` marks a branch a checker should find unreachable (it raises if reached). The program shows `4 none 2`.',
      tyUnion,
      '4 none 2',
    ),
    explain(
      'Generics (3.12), and taking a hint apart',
      'A generic function works for many types and keeps track of them: since Python 3.12 the type parameter goes in square brackets, so `def first[T](items: list[T]) -> T` says the result has the type of the items. The `type` statement names an alias, `type Pair[A] = tuple[A, A]`; before 3.12 this needed `TypeVar` and `TypeAlias`. A hint is also an object a program can read: `get_origin(list[int])` is `list`, and `get_args(Height)` is the type followed by any extras. `Annotated[int, \'cm\']` attaches extra data to a type for tools such as validators; `get_type_hints` drops it unless you pass `include_extras=True`. The first line shows `a 3 (1, 2) TypeAliasType`.',
      tyGeneric,
      "a 3 (1, 2) TypeAliasType\n<class 'list'> (<class 'int'>, 'cm')\n{'h': <class 'int'>} {'h': typing.Annotated[int, 'cm']}",
    ),
    explain(
      'Protocol: matching by shape',
      'A `Protocol` describes the methods an object needs, not its ancestry. `Dog` never mentions `Speaker`, yet a checker accepts a `Dog` where a `Speaker` is expected, because it has `speak() -> str`. This is duck typing written down. The `...` is the placeholder body. At run time nothing checks it, unless the class is marked `@runtime_checkable`: then `isinstance` tests that the methods exist (not their signatures). `Sequence.register(cls)` makes `isinstance` true for a class that does not inherit from it. The program shows `woof`.',
      tyProto,
      'woof',
    ),
    explain(
      'TypedDict, Literal and Self',
      '`TypedDict` types the keys of a plain dictionary: a `Movie` has `title` text and `year` an int, and at run time it is just a dict. `Literal["r", "w"]` allows only those values. `Self` is the type of the instance in a method that returns it, so chained calls keep their type. The example assigns `"x"` to a `Literal["r", "w"]` variable: a checker would complain, but Python runs it. The program shows `1979 2 x`.',
      tyTD,
      '1979 2 x',
    ),
    explain(
      'Python 3.14: annotations are evaluated lazily',
      'Before 3.14, `def g(a: Later)` raised `NameError` at once if `Later` did not exist yet, so forward references had to be written as strings. Python 3.14 (PEP 649 and 749) stores the annotation unevaluated and evaluates it only when something reads `__annotations__`. The first read here fails with `NameError` because `Later` is not defined yet; after the class exists, it works. `annotationlib.get_annotations(g, format=Format.STRING)` reads the hints without evaluating anything (`Format.FORWARDREF` keeps unknown names as `ForwardRef` objects). The program shows `defined`, `NameError`, the hints as text, then the dictionary with the class.',
      tyLazy,
      "defined\nNameError\n{'a': 'Later', 'return': 'None'}\n{'a': <class '__main__.Later'>, 'return': None}",
    ),
    watch('Run the program, then move `class Later` above the `def`. The first read of `g.__annotations__` now works at once. With deferred annotations, the order only matters at the moment someone reads them.'),
    gotcha(
      '`int | None` does not make a parameter optional: it only says `None` is allowed as a value. A call that leaves the argument out is still a `TypeError`, unless you give a default (`x: int | None = None`). The program prints `still required`.',
      tyGot,
      'still required',
    ),
    recap(
      'Hints state intent: `x: int`, `list[int]`, `int | None`, `Callable[[int], str]`. Python stores them in `__annotations__` and does not enforce them; a checker reads them.',
      '`def f[T]` and `type X = …` are 3.12 syntax. `Protocol` matches by methods, `TypedDict` types dict keys, `Literal` limits values, `Self` types a returned `self`.',
      'From 3.14, annotations are evaluated lazily, so forward references need no quotes; `typing.get_type_hints` and `annotationlib.get_annotations` read them. `X | None` does not make an argument optional.',
      '`Annotated[T, extra]` carries extra data for tools; `get_origin` and `get_args` take a hint apart, and `get_type_hints(..., include_extras=True)` keeps the extras.',
    ),
  ],
};
