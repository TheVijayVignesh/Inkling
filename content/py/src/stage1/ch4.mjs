// Python Chapter 4 · Modules and the standard library: the checks (WP-PY-456). predict_output keys are filled by the build from a
// real Pyodide run (src/keys.json); mcq / multi_select / short_answer keys are tied to run programs wherever the runner can show them.
import { L, F, po, mcq, multi, sa, fb, fix } from '../lib.mjs';
import * as S from '../steps/ch4.mjs';

const { modSnippet, ffSnippet, reSnippet, dtSnippet, coSnippet, tySnippet } = S;
const entries = [];
export default entries;

// ------------------------------------------------------------ py-modules
entries.push({
  concept: 'py-modules',
  lesson: {
    mentalModel:
      'A module is a Python file; import runs it once, on first use, and caches the result in sys.modules, so later imports run nothing. A folder with __init__.py is a package, and a dot in from .core import f means "this package". __name__ is "__main__" for the file you run, so the main guard keeps start-up code from running on import. A circular import fails because one module is asked for a name while it is half run, and a local file named like a library hides the library.',
    snippet: modSnippet,
    gotcha: 'Python looks in the script\'s own folder first: a file called json.py or random.py replaces the library of that name. If a library "has no attribute" you know it has, look for a file with its name beside your script.',
  },
  questions: [
    po('a', 1, 'Which names does each import form create, and what is in sys.modules? What does this program print?', L('import sys', 'import json as j', 'from json import dumps', "print('json' in sys.modules, 'j' in sys.modules, dumps is j.dumps)"), ['An alias is a name in this file; sys.modules is keyed by the real module name.']),
    mcq('b', 1, 'After `from math import sqrt`, what happens when the program then runs `print(math.pi)`?', ['It prints 3.141592653589793', 'NameError: only sqrt was bound, not math', 'ImportError', 'It prints nothing'], 1, ['Which names did that import line create?'], { checks: [{ code: L('from math import sqrt', 'print(math.pi)'), error: 'NameError' }] }),
    sa('c', 2, 'You run `python main.py`, and main.py contains `print(__name__)`. What does it show? Give the exact text.', ['__main__'], 'text', ['The run file is the program, not an import.'], { checks: [{ code: 'print(__name__)', output: '__main__' }] }),
    po('d', 2, 'A version guard compares tuples, element by element. What does this program print?', L('import sys', 'print(sys.version_info >= (3, 12), sys.version_info[0] == 3, (3, 9) < (3, 10), (3, 9) > (3, 10, 1))'), ['Compare the first elements; only on a tie look at the next.']),
    fix('e', 3, 'This program should print `ran` when it is run, but it prints nothing. Which line is wrong?', L('def main():', "    print('ran')", '', "if __name__ == '__main':", '    main()'), [4], { line: 4, text: "if __name__ == '__main__':" }, 'ran', ['Compare the string with the value the run file has.']),
    mcq(
      'f',
      3,
      'main.py contains `import a`. Then a.py is `from b import NAME` then `VALUE = 1`, and b.py is `from a import VALUE` then `NAME = 2`. What happens?',
      ['It runs and shows nothing', 'ImportError: a is only partly run when b asks for VALUE', 'ModuleNotFoundError: b cannot be found', 'RecursionError, because each import calls the other forever'],
      1,
      ['Which line of a.py is running when b starts?'],
      { checks: [{ files: { 'a.py': L('from b import NAME', 'VALUE = 1'), 'b.py': L('from a import VALUE', 'NAME = 2') }, code: 'import a', entry: 'main.py', error: { type: 'ImportError', contains: 'partially initialized' } }] },
    ),
    multi(
      'g',
      4,
      'A folder `pkg` holds `__init__.py` and `core.py`. Which statements are true?',
      ['`import pkg` runs `pkg/__init__.py`', '`import pkg` also runs `pkg/core.py`, automatically', 'Inside `pkg`, `from .core import f` finds `core.py` in the same package', '`__all__` in `__init__.py` controls what `from pkg import *` binds', 'A second `import pkg` runs `__init__.py` again', 'While a module\'s own code is still running, `sys.modules` already holds that module'],
      [0, 2, 3, 5],
      ['Which of these runs a file, and which only looks in the cache?'],
      { checks: [{ files: { 'pkg/__init__.py': "print('init')", 'pkg/core.py': "print('core')" }, code: L('import pkg', 'import pkg'), output: 'init' }, { files: { 'mod.py': L('import sys', "print('mod' in sys.modules)") }, code: 'import mod', output: 'True' }] },
    ),
  ],
});

// ------------------------------------------------------------ py-files-formats
entries.push({
  concept: 'py-files-formats',
  lesson: {
    mentalModel:
      'Open files with `with open(name, mode, encoding="utf-8")`: "w" empties the file, "a" appends, "b" means bytes, and iterating gives lines that keep their newline. pathlib.Path joins with / and reads or writes in one call. JSON turns tuples into arrays and makes every object key text; csv understands quoted fields (open real files with newline=""); tomllib only reads; configparser lower-cases keys. struct packs numbers into bytes, and pickle must never read data you do not trust.',
    snippet: ffSnippet,
    gotcha: 'JSON has only text keys, so {1: "a"} comes back as {"1": "a"}, and a tuple comes back as a list. Never call pickle.loads on bytes from someone else: unpickling can run code.',
  },
  questions: [
    po('a', 1, 'How does JSON write each of these Python values? What does this program print?', L('import json', "print(json.dumps({'x': (1, 2), 'y': None, 'ok': True}))"), ['Tuples become arrays; None and True have their own spellings.']),
    mcq(
      'b',
      1,
      'A file `log.txt` already holds text. What does `open("log.txt", "w")` do as soon as it runs?',
      ['It adds to the end of the existing text', 'It reads the file and refuses to write', 'It empties the file, so writing starts from nothing', 'It raises FileExistsError'],
      2,
      ['Which mode name means "append"?'],
      { checks: [{ code: L("with open('log.txt', 'w') as f:", "    f.write('old')", "with open('log.txt', 'w') as f:", '    pass', "with open('log.txt') as f:", '    print(repr(f.read()))'), output: "''" }] },
    ),
    po('c', 2, 'The csv module quotes fields that need it. What does this program print (note the final empty line)?', L('import csv', 'import io', 'out = io.StringIO()', "csv.writer(out, lineterminator='\\n').writerow(['a,b', 'c\"d', 3])", 'print(out.getvalue())'), ['Quote a field that has a comma; double a quote inside it.']),
    sa('d', 2, 'What does `Path("reports/2026/jan.tar.gz").suffix` give? Write the exact text.', ['.gz'], 'text', ['Only the last dot counts.'], { checks: [{ code: L('from pathlib import Path', "print(Path('reports/2026/jan.tar.gz').suffix)"), output: '.gz' }] }),
    po('e', 3, 'configparser lowers keys and reads values as text until asked. What does this program print?', L('import configparser', 'c = configparser.ConfigParser()', "c.read_string('[db]\\nHost = local\\nport = 5\\n')", "print(list(c['db']), c['db'].getint('port') + 1, c.has_option('db', 'HOST'))"), ['has_option folds the name the same way.']),
    fix('f', 3, 'This program should print `{\'a\': 1}`, but it raises an error. Which line is wrong?', L('import json', "text = \"{'a': 1}\"", 'data = json.loads(text)', 'print(data)'), [2], { line: 2, text: "text = '{\"a\": 1}'" }, "{'a': 1}", ['JSON text uses double quotes only.']),
    fb('g', 3, 'Fill in the blanks so that the program prints `logs/app.txt`.', L('from pathlib import Path', "p = Path('logs') ___ 'app.log'", "print(p.___('.txt'))"), [['/'], ['with_suffix']], 'logs/app.txt', ['One operator joins paths; one method swaps the ending.']),
  ],
});

// ------------------------------------------------------------ py-regex
entries.push({
  concept: 'py-regex',
  lesson: {
    mentalModel:
      'Write a pattern as a raw string. re.match tries only the start of the text, re.search tries everywhere, re.fullmatch needs all of it, and each gives None on no match. Parentheses capture groups, (?P<name>...) names them, findall returns strings, finditer gives match objects with positions, and sub can take a function. Quantifiers are greedy until you add ?; flags such as re.I change the whole pattern. Nested quantifiers can backtrack for a very long time.',
    snippet: reSnippet,
    gotcha: 'm.group() on None is an AttributeError: re.match and re.search return None when nothing matches, so test the result before you use it. And remember match only looks at the start of the text.',
  },
  questions: [
    po('a', 1, 'One call anchors at the start, the other looks anywhere. What does this program print?', L('import re', "print(re.match(r'\\d', 'a1'), re.search(r'\\d', 'a1').group())"), ['A failed match is None, and print shows it as None.']),
    mcq(
      'b',
      1,
      'What does `re.findall(r"(\\w)(\\d)", "a1 b2")` return?',
      ["['a1', 'b2']", "['a', '1', 'b', '2']", "[('a', '1'), ('b', '2')]", "[('a1',), ('b2',)]"],
      2,
      ['With two groups, findall gives a tuple of the groups for each match.'],
      { checks: [{ code: L('import re', "print(re.findall(r'(\\w)(\\d)', 'a1 b2'))"), output: "[('a', '1'), ('b', '2')]" }] },
    ),
    sa('c', 2, 'Which function in `re` matches only if the pattern covers the whole text? Give its name.', ['fullmatch', 're.fullmatch'], 'text', ['Its name says what it needs.'], { checks: [{ code: L('import re', 'print(re.fullmatch.__name__)'), output: 'fullmatch' }] }),
    po('d', 2, 'The replacement can refer to groups. What does this program print?', L('import re', "print(re.sub(r'(\\w+)@(\\w+)', r'\\2 at \\1', 'ann@home bo@work'))"), ['\\1 is the first group, \\2 the second.']),
    po('e', 3, 'A lazy quantifier and a named group. What does this program print?', L('import re', "m = re.search(r'\"(?P<q>.+?)\"', 'say \"hi\" and \"bye\"')", "print(m['q'], m.end())"), ['The lazy dot stops at the first closing quote; end is the index just after the match.']),
    fix('f', 3, 'This program should print `[\'one\', \'two\']`, but the pattern is greedy and prints one long string. Which line is wrong?', L('import re', "text = '<i>one</i> and <i>two</i>'", "print(re.findall(r'<i>(.*)</i>', text))"), [3], { line: 3, text: "print(re.findall(r'<i>(.*?)</i>', text))" }, "['one', 'two']", ['Make the repeat take as little as possible.']),
    po('g', 4, 'Each match gives its groups and its position. What does this program print?', L('import re', "for m in re.finditer(r'(?P<k>[a-z]+)=(?P<v>\\d+)', 'x=1, yy=22'):", "    print(m['k'], m['v'], m.span())"), ['span is the start and the end index of the whole match.']),
  ],
});

// ------------------------------------------------------------ py-datetime
entries.push({
  concept: 'py-datetime',
  lesson: {
    mentalModel:
      'A date is a calendar day, a datetime adds a time, and a timedelta is a length of time counted in days and seconds, never months. Use calendar for leap years and month lengths. isoformat and fromisoformat store dates; strftime and strptime use format directives and must match exactly. A naive datetime has no zone and cannot be compared with an aware one: keep UTC inside and convert at the edges. Split durations with divmod, and pass now in as an argument instead of calling now().',
    snippet: dtSnippet,
    gotcha: 'timedelta has no months: adding 30 days to 31 January lands in March. And datetime.now() changes every run, so code that calls it deep inside cannot be tested; pass the time in.',
  },
  questions: [
    po('a', 1, 'Dates move by calendar days, leap years included. What does this program print?', L('from datetime import date, timedelta', 'd = date(2028, 2, 28)', 'print(d + timedelta(days=1), d + timedelta(days=2))'), ['2028 is a leap year.']),
    mcq(
      'b',
      1,
      'A program compares a naive datetime with an aware one using `<`. What happens?',
      ['It returns True', 'It returns False', 'ValueError', 'TypeError'],
      3,
      ['One of them has no time zone to compare with.'],
      { checks: [{ code: L('from datetime import datetime, timezone', 'a = datetime(2026, 1, 1)', 'b = datetime(2026, 1, 1, tzinfo=timezone.utc)', 'try:', '    a < b', 'except TypeError:', "    print('TypeError')"), output: 'TypeError' }] },
    ),
    sa('c', 2, 'In a `strftime` or `strptime` format, which directive is the month as a two-digit number? Write the percent sign and the letter.', ['%m'], 'text', ['Capital M is minutes in other languages; Python uses lower case here.'], { checks: [{ code: L('from datetime import datetime', "print('%m', datetime(2026, 3, 5).strftime('%m'))"), output: '%m 03' }] }),
    po('d', 2, 'A date is read from text and written in another layout. What does this program print?', L('from datetime import datetime', "t = datetime.strptime('2026-10-27 08:15', '%Y-%m-%d %H:%M')", "print(t.strftime('%d/%m/%Y %I:%M %p'), t.weekday())"), ['Monday is 0.']),
    po('e', 3, 'Split a number of seconds into hours, minutes and seconds. What does this program print?', L('secs = 7384', 'h, rest = divmod(secs, 3600)', 'm, s = divmod(rest, 60)', "print(f'{h:02}:{m:02}:{s:02}')"), ['divmod returns quotient then remainder; the :02 pads to two digits.']),
    fix('f', 3, 'This program should print the last day of February 2026, `2026-02-28`, but it prints another date. Which line is wrong?', L('from datetime import date, timedelta', 'first_of_march = date(2026, 3, 1)', 'last_of_feb = first_of_march + timedelta(days=1)', 'print(last_of_feb)'), [3], { line: 3, text: 'last_of_feb = first_of_march - timedelta(days=1)' }, '2026-02-28', ['Which direction is the day before?']),
  ],
});

// ------------------------------------------------------------ py-collections
entries.push({
  concept: 'py-collections',
  lesson: {
    mentalModel:
      'collections holds containers for common jobs: defaultdict groups and counts without a key test, Counter counts and ranks with most_common, deque is a queue with fast ends and an optional maxlen, namedtuple names tuple fields and ChainMap layers lookups. heapq keeps the smallest item first and bisect finds where an item belongs in a sorted list. operator and statistics replace small helpers. Before writing a helper, look for the module.',
    snippet: coSnippet,
    gotcha: 'Reading a missing key from a defaultdict creates it, so even a lookup changes the container. Use get or "in" to look without adding.',
  },
  questions: [
    po('a', 1, 'Counters can be added together. What does this program print?', L('from collections import Counter', "c = Counter('aab') + Counter('bc')", 'print(sorted(c.items()))'), ['The counts of equal items are summed.']),
    mcq(
      'b',
      1,
      'With `Point = namedtuple("Point", "x y")` and `p = Point(1, 2)`, what does the statement `p.x = 5` do?',
      ['It raises AttributeError, because a namedtuple cannot be changed', 'It changes x to 5', 'It raises TypeError', 'It makes p a list'],
      0,
      ['A namedtuple is a tuple underneath; _replace gives a changed copy.'],
      { checks: [{ code: L('from collections import namedtuple', "Point = namedtuple('Point', 'x y')", 'p = Point(1, 2)', 'p.x = 5'), error: 'AttributeError' }] },
    ),
    sa('c', 2, 'Which function of the `heapq` module removes and returns the smallest item? Give its name.', ['heappop', 'heapq.heappop'], 'text', ['It is the partner of heappush.'], { checks: [{ code: L('import heapq', 'print(heapq.heappop.__name__)'), output: 'heappop' }] }),
    po('d', 2, 'A ChainMap writes to its first mapping only. What does this program print?', L('from collections import ChainMap', "base = {'a': 1, 'b': 2}", "top = {'b': 20}", 'c = ChainMap(top, base)', "c['c'] = 3", "print(c['b'], top, base)"), ['Reads search first to last; writes go to the first.']),
    po('e', 3, 'A sorted list, a rotating queue and a search. What does this program print?', L('import bisect', 'from collections import deque', 'scores = [10, 20, 30]', 'bisect.insort(scores, 25)', 'd = deque(scores)', 'd.rotate(1)', 'print(scores, list(d), bisect.bisect_left(scores, 20))'), ['rotate(1) moves the last item to the front.']),
    fix('f', 3, 'This program should print `{\'o\': [\'ox\', \'owl\'], \'b\': [\'bee\']}`, but it raises KeyError. Which line is wrong?', L("words = ['ox', 'owl', 'bee']", 'groups = {}', 'for w in words:', '    groups[w[0]].append(w)', 'print(groups)'), [4], { line: 4, text: '    groups.setdefault(w[0], []).append(w)' }, "{'o': ['ox', 'owl'], 'b': ['bee']}", ['The first word with a letter finds no list yet.']),
  ],
});

// ------------------------------------------------------------ py-typing
entries.push({
  concept: 'py-typing',
  lesson: {
    mentalModel:
      'Type hints state intent: x: int, list[int], int | None, Callable[[int], str]. Python keeps them in __annotations__ and does not enforce them; a checker such as mypy or pyright reads them without running the code. def f[T] and the type statement (3.12) declare generics and aliases; Protocol matches by methods, TypedDict types dict keys, Literal limits values and Self types a returned self. From 3.14 annotations are evaluated lazily, so a forward reference needs no quotes.',
    snippet: tySnippet,
    gotcha: 'A hint is not a check: the call with the wrong type runs until a real error occurs, or never errors at all. And int | None does not make an argument optional; give it a default.',
  },
  questions: [
    po('a', 1, 'The variable is annotated as an int, but holds text. What does this program print?', L("x: int = 'hello'", 'print(x, type(x).__name__)'), ['Does Python check the hint?']),
    mcq(
      'b',
      1,
      'Which annotation means "an int, or None"?',
      ['Optional(int)', 'int & None', 'int + None', 'int | None'],
      3,
      ['One of these is written with the same bar as the union operator.'],
      { checks: [{ code: 'print(int | None)', output: 'int | None' }] },
    ),
    sa('c', 2, 'Which function of the `typing` module returns a class or function\'s annotations with string annotations resolved? Give its name.', ['get_type_hints', 'typing.get_type_hints'], 'text', ['Its name says what it returns.'], { checks: [{ code: L('from typing import get_type_hints', 'print(get_type_hints.__name__)'), output: 'get_type_hints' }] }),
    po('d', 2, 'A Protocol needs only the right methods. What does this program print?', L('from typing import Protocol', 'class HasLen(Protocol):', '    def __len__(self) -> int: ...', 'def size(x: HasLen) -> int:', '    return len(x)', "print(size([1, 2]), size('abc'), size({1: 2}))"), ['list, str and dict all have __len__.']),
    fix('e', 3, 'This generic function should print `3`, the last item, but it raises an error. Which line is wrong?', L('def last[T](items: list[T]) -> T:', '    return items[len(items)]', '', 'print(last([1, 2, 3]))'), [2], { line: 2, text: '    return items[-1]' }, '3', ['The last index is one less than the length.']),
    multi(
      'f',
      3,
      'Which statements about type hints are true at run time in Python 3.12 or later?',
      ['A function annotated `x: int` still runs when called with text', 'A variable annotated `Literal["a"]` cannot be assigned "b"', 'A function\'s hints are stored in its `__annotations__`', 'A type checker such as mypy can report a mismatch without running the program', 'Writing `x: int | None` makes the parameter optional'],
      [0, 2, 3],
      ['Which of these is checked by Python itself, and which by a separate tool?'],
      { checks: [{ code: L('def f(x: int):', '    return x', "print(f('a'), f.__annotations__)"), output: "a {'x': <class 'int'>}" }] },
    ),
    mcq(
      'g',
      4,
      'In Python 3.14, `def g(a: Later) -> None: pass` runs before `class Later` exists. What happens at that `def` line?',
      ['Nothing: the annotation is not evaluated until something reads `__annotations__`', 'NameError at once, as in every earlier version', 'A SyntaxWarning, then continues', 'Python makes an empty Later class'],
      0,
      ['This is the behaviour of PEP 649 and 749 (3.14 only).'],
      { checks: [{ code: L('def g(a: Later) -> None:', '    pass', "print('defined')"), output: 'defined' }] },
    ),
  ],
});
