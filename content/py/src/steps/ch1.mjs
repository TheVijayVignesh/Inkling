// Python Chapter 1 · Names, objects and data (WP-PY-01). The "names bind objects" chapter: every aliasing part draws the same
// two-column picture in words (names on the left, objects on the right, an arrow from each name to its object). `is` is used only
// for None and to show identity; id() is never printed. Every example is run by build-stage1.mjs on Pyodide (CPython 3.14).
// Facts checked against the data model, the Programming FAQ, the tutorial (data structures), stdtypes, the format mini-language,
// the Unicode HOWTO and the copy module. 3.12 / 3.14-only features are labelled in the text and kept out of the checks.
import { L, guess, reasoned, explain, explainErr, watch, gotcha, recap, pydoc, pep } from '../lib.mjs';

export const sources = {
  'py-names-objects': [
    pydoc('reference/datamodel.html#objects-values-and-types', 'Data model: objects, values and types'),
    pydoc('faq/programming.html#why-did-changing-list-y-also-change-list-x', 'Programming FAQ: why did changing list y also change list x?'),
    pydoc('faq/programming.html#how-do-i-write-a-function-with-output-parameters-call-by-reference', 'Programming FAQ: arguments are passed by assignment'),
    pydoc('faq/programming.html#when-can-i-rely-on-identity-tests-with-the-is-operator', 'Programming FAQ: when can I rely on identity tests with is?'),
  ],
  'py-mutability': [
    pydoc('reference/datamodel.html#objects-values-and-types', 'Data model: mutable and immutable objects'),
    pydoc('faq/programming.html#how-do-i-create-a-multidimensional-list', 'Programming FAQ: how do I create a multidimensional list?'),
    pydoc('faq/programming.html#why-are-default-values-shared-between-objects', 'Programming FAQ: why are default values shared between objects?'),
    pydoc('library/copy.html', 'copy: shallow and deep copy operations'),
  ],
  'py-sequences': [
    pydoc('library/stdtypes.html#common-sequence-operations', 'Common sequence operations (slicing, +, *, index, count)'),
    pydoc('tutorial/datastructures.html#tuples-and-sequences', 'Tutorial: tuples and sequences (packing and unpacking)'),
    pydoc('howto/sorting.html', 'Sorting techniques (key functions, stability)'),
    pydoc('tutorial/controlflow.html#unpacking-argument-lists', 'Tutorial: unpacking argument lists'),
  ],
  'py-dict-set': [
    pydoc('tutorial/datastructures.html#dictionaries', 'Tutorial: dictionaries'),
    pydoc('library/stdtypes.html#dictionary-view-objects', 'Dictionary view objects'),
    pydoc('tutorial/datastructures.html#sets', 'Tutorial: sets'),
    pep(584, 'Add union operators to dict'),
  ],
  'py-comprehensions': [
    pydoc('tutorial/datastructures.html#list-comprehensions', 'Tutorial: list comprehensions'),
    pydoc('reference/expressions.html#displays-for-lists-sets-and-dictionaries', 'Reference: comprehensions and their scope'),
    pydoc('reference/expressions.html#assignment-expressions', 'Reference: assignment expressions (:=)'),
    pep(572, 'Assignment expressions'),
  ],
  'py-strings': [
    pydoc('library/stdtypes.html#string-methods', 'String methods (split, partition, strip, join, find, translate)'),
    pydoc('library/stdtypes.html#str.split', 'str.split: whitespace versus a separator'),
    pydoc('library/textwrap.html', 'textwrap: wrapping and filling text'),
    pydoc('howto/unicode.html', 'Unicode HOWTO: casefold and normalisation'),
  ],
  'py-formatting': [
    pydoc('library/string.html#format-specification-mini-language', 'The format specification mini-language'),
    pydoc('reference/lexical_analysis.html#formatted-string-literals', 'Reference: formatted string literals (f-strings)'),
    pydoc('howto/unicode.html', 'Unicode HOWTO: str, bytes, encodings and normalisation'),
    pep(750, 'Template strings (3.14)'),
  ],
};

// ---------------------------------------------------------------- py-names-objects
const nmGuess = L('a = [1, 2]', 'b = a', 'b.append(3)', 'print(a)');
const nmTwo = L('a = [1, 2]', 'b = a', 'print(a == b, a is b)');
const nmRebind = L('a = [1, 2]', 'b = a', 'a = a + [3]', 'print(a, b)', 'b.append(9)', 'print(a, b)');
const nmSame = L('x = [1, 2]', 'y = [1, 2]', 'print(x == y, x is y)', 'z = x', 'print(z is x)', 'nothing = None', 'print(nothing is None)');
const nmNumbers = L('n = 5', 'm = n', 'n = n + 1', 'print(n, m)');
const nmArgs = L('def add_item(items):', "    items.append('new')", '', 'def reset(items):', '    items = []', '', "cart = ['tea']", 'add_item(cart)', 'reset(cart)', 'print(cart)');
const nmPlus = L('a = [1]', 'b = a', 'b += [2]', 'print(a)', 'c = a', 'c = c + [3]', 'print(a, c)');
export const namesSnippet = L("team = ['Ann', 'Bo']", 'alias = team', "alias.append('Cy')", 'copy = team.copy()', "copy.append('Di')", 'print(team, alias, copy)');

// ---------------------------------------------------------------- py-mutability
const mutKinds = L("text = 'abc'", 'text.upper()', 'nums = [1, 2]', 'nums.append(3)', 'point = (1, [2, 3])', 'point[1].append(4)', 'print(text, nums, point)');
const mutGrid = L('bad = [[0] * 2] * 3', 'bad[0][0] = 5', 'good = []', 'for _ in range(3):', '    good.append([0] * 2)', 'good[0][0] = 5', 'print(bad)', 'print(good)');
const mutCopy = L('import copy', 'rows = [[1, 2], [3]]', 'shallow = rows.copy()', 'deep = copy.deepcopy(rows)', 'rows[0].append(9)', 'print(shallow)', 'print(deep)');
const mutDefault = L('def add(item, bucket=[]):', '    bucket.append(item)', '    return bucket', "print(add('a'))", "print(add('b'))", 'def safe(item, bucket=None):', '    if bucket is None:', '        bucket = []', '    bucket.append(item)', '    return bucket', "print(safe('a'), safe('b'))");
const mutPlus = L('nums = [1, 2]', 'alias = nums', 'nums += [3]', 'print(alias)', 't = (1, 2)', 'alias_t = t', 't += (3,)', 'print(t, alias_t)');
const mutTuple = L("t = (['foo'], 'bar')", "t[0].extend(['x'])", 'print(t)', "t[0] += ['item']");
export const mutSnippet = L('def collect(x, bucket=None):', '    if bucket is None:', '        bucket = []', '    bucket.append(x)', '    return bucket', 'first = collect(1)', 'second = collect(2)', 'print(first, second)');

// ---------------------------------------------------------------- py-sequences
const sqSlice = L('nums = [10, 20, 30, 40, 50]', 'print(nums[1:3], nums[-2:], nums[:2])', 'print(nums[::2], nums[::-1])', 'print(nums[3:99], nums[7:])', 'print([1, 2] + [3], [0] * 3)', 'print(nums.index(30), nums.count(10))');
const sqAssign = L('nums = [1, 2, 3, 4, 5]', 'nums[1:3] = [20, 30, 40]', 'nums.insert(0, 0)', 'nums.extend([6, 7])', 'print(nums.pop(), nums.pop(0), nums)', 'nums.remove(40)', 'print(nums)', 'del nums[-2:]', 'print(nums)');
const sqSort = L("words = ['pear', 'fig', 'apple', 'kiwi']", 'print(sorted(words))', 'print(sorted(words, key=len))', 'print(sorted(words, key=len, reverse=True))', 'print(words.sort(), words)');
const sqUnpack = L('first, *rest = [1, 2, 3, 4]', 'a, b = 1, 2', 'a, b = b, a', '(x, y), z = (1, 2), 3', "head, *mid, last = 'abcde'", 'print(first, rest, a, b, x, y, z)', 'print(head, mid, last)');
const sqStar = L('a, b = [1, 2], [3]', 'print([*a, *b, 4])', "d1, d2 = {'x': 1}, {'x': 2, 'y': 3}", "print({**d1, **d2, 'z': 4})", 'def area(w, h):', '    return w * h', "print(area(*[3, 4]), area(**{'h': 2, 'w': 5}))");
const sqNone = L('nums = [3, 1, 2]', 'nums = nums.sort()', 'print(nums)');
export const seqSnippet = L("words = ['pear', 'fig', 'apple', 'kiwi']", 'by_length = sorted(words, key=len)', 'print(by_length)', 'print(words[::-1])');

// ---------------------------------------------------------------- py-dict-set
const dsGet = L("config = {'host': 'x', 'port': 80}", "print(config.get('debug', False), 'port' in config)", "print(config.setdefault('mode', 'fast'), config)");
const dsViews = L("stock = {'pen': 3, 'ink': 1}", 'items = stock.items()', "stock['cap'] = 7", 'print(list(items))', 'for name, qty in stock.items():', '    print(name, qty)', 'print(list(stock.keys()), sum(stock.values()))');
const dsMerge = L("base = {'a': 1, 'b': 2}", "extra = {'b': 20, 'c': 3}", 'merged = base | extra', 'print(merged)', 'base.update(extra)', "print(base == merged, dict(zip('xy', [1, 2])))", "del base['a']", 'print(base)');
const dsGroup = L("words = ['apple', 'avocado', 'banana', 'blueberry', 'cherry']", 'groups = {}', 'for w in words:', '    groups.setdefault(w[0], []).append(w)', 'print(groups)', 'counts = {}', 'for w in words:', '    counts[w[0]] = counts.get(w[0], 0) + 1', 'print(counts)');
const dsHash = L("seats = {(1, 'A'): 'Ann', (1, 'B'): 'Bo'}", "print(seats[(1, 'B')])", 'a, b = {1, 2, 3}, {2, 3, 4}', 'print(a | b, a & b, a - b, a ^ b)', 'frozen = frozenset([1, 2])', "print({frozen: 'ok'}[frozenset({2, 1})])");
const dsEqual = L("d = {1: 'int'}", "d[1.0] = 'float'", "d[True] = 'bool'", 'print(d, len(d))', "nan = float('nan')", 'print(nan == nan, nan in [nan], nan in [float(\'nan\')])');
const dsKey = L("table = {[1, 2]: 'pair'}");
export const dsSnippet = L('counts = {}', "for word in ['to', 'be', 'or', 'not', 'to', 'be']:", '    counts[word] = counts.get(word, 0) + 1', 'print(counts)');

// ---------------------------------------------------------------- py-comprehensions
const cpList = L('squares = [n * n for n in range(5)]', 'evens = [n for n in range(10) if n % 2 == 0]', 'print(squares)', 'print(evens)', 'loop = []', 'for n in range(5):', '    loop.append(n * n)', 'print(loop == squares)');
const cpMany = L("pairs = [(x, y) for x in [1, 2] for y in 'ab']", 'print(pairs)', 'squares = {n: n * n for n in range(1, 4)}', 'print(squares)', "print({len(w) for w in ['aa', 'b', 'cc']})");
const cpScope = L("n = 'before'", 'squares = [n * n for n in range(3)]', 'print(n, squares)', 'for k in range(3):', '    last = k', 'print(k, last)');
const cpGen = L('nums = [3, 8, 1, 9]', 'print(sum(n for n in nums if n > 2), any(n > 8 for n in nums), all(n > 0 for n in nums))', "words = ['pear', 'fig', 'apple']", 'print(max(words, key=len), min(words, key=len), max([], default=0))', 'print(any([]), all([]))');
const cpWalrus = L('data = [1, 5, 9, 12]', 'if (n := len(data)) > 3:', "    print('long', n)", 'big = [y for x in data if (y := x * 2) > 10]', 'print(big, y)');
const cpOnce = L('squares = (n * n for n in range(4))', 'print(sum(squares))', 'print(sum(squares))');
export const compSnippet = L("words = ['kiwi', 'fig', 'banana']", 'lengths = {w: len(w) for w in words}', 'long_ones = [w for w in words if len(w) > 3]', 'print(lengths)', 'print(long_ones)');

// ---------------------------------------------------------------- py-strings
const stSplit = L("line = '  red   green blue '", 'print(line.split())', "print('a,b,,c'.split(','))", "print('-'.join(['2026', '10', '27']))", "print(' '.join(str(n) for n in [1, 2]))", "print('a\\nb\\n'.splitlines())");
const stPart = L("print('key=value=x'.partition('='))", "print('key=value=x'.rpartition('='))", "print('a/b/c'.rsplit('/', 1))", "print('xxhixx'.strip('x'), '  hi\\n'.strip())", "print('Thomas'.lstrip('Thom'), 'test_one'.removeprefix('test_'))");
const stFind = L("text = 'banana'", "print(text.find('an'), text.find('z'), text.count('an'))", "print(text.replace('an', 'AN'), text.startswith(('ba', 'xa')))", "print(text.index('n'))", "print(text.rfind('an'), text.replace('an', 'AN', 1))");
const stCase = L("print('Straße'.lower(), 'Straße'.casefold())", "print('straße'.casefold() == 'STRASSE'.casefold())", "table = str.maketrans('ae', '43')", "print('leave'.translate(table))", "print('42'.isdigit(), 'a1'.isalpha(), '7'.zfill(3), 'ab'.ljust(4) + '|')");
const stRecipe = L("title = 'Hello, Big World!'", "words = [w.strip(',!').lower() for w in title.split()]", "print('_'.join(words))", "print('-'.join(words))", 'import textwrap', "print(textwrap.fill('one two three four five six', width=14))");
const stJoin = L('nums = [3, 5, 8]', "print(', '.join(nums))");
export const strSnippet = L("raw = '  Ada Lovelace, 1815  '", "name, _, year = raw.strip().partition(', ')", 'print(name.upper(), year)', 'print(name.split())');

// ---------------------------------------------------------------- py-formatting
const fmSpec = L('price, qty = 4.5, 12', "print(f'{price:.2f}|{qty:>6}|{qty:<6}|{qty:^6}|')", "print(f'{qty:06}|{1234567:,}|{0.256:.1%}|{255:#x}|{255:b}')", "print('{:>5}'.format(7), '%05.1f' % 3.14159)", 'digits = 3', "print(f'{price:.{digits}f}')");
const fmRepr = L("name = 'Ada'", "print(f'{name} {name!r} {name=}')", "print(repr('a\\nb'), len('a\\nb'))", "d = {'k': 1}", 'print(f"value: {d["k"]}")');
const fmTemplate = L("name = 'Ada'", "t = t'Hello {name}'", 'print(type(t).__name__)', 'print(t.strings, t.values)');
const fmBytes = L("text = 'café'", "data = text.encode('utf-8')", 'print(len(text), len(data), data)', 'print(data[0], data[3], data[:2])', "print(data.decode('utf-8') == text)");
const fmNorm = L('import unicodedata', "a, b = 'é', 'e\\u0301'", 'print(a == b, len(a), len(b))', "print(unicodedata.normalize('NFC', b) == a)", "print(ord('A'), ord('a'), chr(233), 'naïve'.encode('ascii', errors='replace'))");
const fmDecode = L("bom = b'\\xef\\xbb\\xbfhi'", "print(repr(bom.decode('utf-8')), repr(bom.decode('utf-8-sig')))", "raw = 'é'.encode('latin-1')", 'print(raw, raw.decode(\'latin-1\'))', "print(raw.decode('utf-8'))");
const fmMix = L("print(b'abc' + 'd')");
export const fmtSnippet = L("item, price, qty = 'tea', 3.5, 4", "print(f'{item:<8}{qty:>3}{price * qty:>8.2f}')", "print(f'{item!r} {qty=}')", "print('é'.encode('utf-8'))");

export default {
  'py-names-objects': [
    guess('Two names, one list. What does this program show?', nmGuess, ['[1, 2]', '[1, 2, 3]', '[3]'], 1, '`b = a` copies nothing: it adds a second name for the same list. `b.append(3)` changes that one list, so `a` shows the change too.', '[1, 2, 3]'),
    explain(
      'Two columns: names and objects',
      'Picture two columns. In the left column are names; in the right column are objects, the values themselves. An arrow runs from each name to the object it points at. `a = [1, 2]` creates a list object in the right column and draws an arrow from `a` to it. `b = a` creates no new object: it draws a second arrow, from `b` to the same list. Assignment never copies (coming from C: assigning a struct copies it, but a name is only an arrow). Two names for one object can be asked about with `==` (equal values) and `is` (the very same object). The program shows `True True`.',
      nmTwo,
      'True True',
    ),
    explain(
      'Rebinding moves an arrow; mutating changes the object',
      'Two different things can happen to a list. `a = a + [3]` works out a new list on the right and moves the arrow of `a` to it; the old list stays where it was, still pointed at by `b`. `b.append(9)` follows the arrow of `b` and changes the object itself, in place. After the first, the names point at different objects; after the second, `b` shows the change and `a` does not. The program shows `[1, 2, 3] [1, 2]` and then `[1, 2, 3] [1, 2, 9]`.',
      nmRebind,
      '[1, 2, 3] [1, 2]\n[1, 2, 3] [1, 2, 9]',
    ),
    explain(
      '== compares values, is compares objects',
      '`x == y` asks whether the two objects have equal values; `x is y` asks whether both names have an arrow to the same object. Two lists written separately are two objects in the right column, equal but not the same, so `x == y` is True and `x is y` is False. After `z = x`, `z is x` is True. Use `is` only for `None`, because there is only one: `nothing is None` is the way to test it. Never use `is` on numbers or text: whether equal ones share an object depends on the Python implementation. (Coming from JavaScript: `===` on two arrays asks about identity, like `is`, while Python\'s `==` compares the contents.)',
      nmSame,
      'True False\nTrue\nTrue',
    ),
    explain(
      'Numbers and text: rebinding is all there is',
      'Numbers and text cannot be changed in place, so for them only the arrow can move. `m = n` points both names at the number 5. `n = n + 1` works out 6, which is a different object, and moves the arrow of `n`; `m` still points at 5. There is no way to change the 5 itself, so the two names can never disturb each other. This is why the confusion in this chapter is only ever about objects that can change in place, such as lists. The program shows `6 5`.',
      nmNumbers,
      '6 5',
    ),
    explain(
      'A function argument is another name',
      'When you call a function, each parameter becomes a new name in the left column, with an arrow to the object the caller passed. `items` and `cart` point at one list. `items.append(\'new\')` follows the arrow and changes the list, so the caller sees it. `items = []` moves only the arrow of `items`, a name that exists inside the function; the list that `cart` points at is not touched. The Python FAQ calls this passing arguments by assignment. The program shows `[\'tea\', \'new\']`.',
      nmArgs,
      "['tea', 'new']",
    ),
    watch('Run it and trace the picture. `alias` is a second name for the list `team`, so the append through `alias` shows in both. `copy` is a new list in the right column, so its append stays separate: the third list has one more name in it. Change `team.copy()` to `team` and predict how the output changes.'),
    gotcha(
      '`+=` on a list changes the list in place, but `c = c + [3]` builds a new one. So `b += [2]` changes what `a` shows (the first line is `[1, 2]`), while `c = c + [3]` moves the arrow of `c` and leaves `a` alone. On numbers, `+=` always rebinds. If you are unsure which happened, ask: did an arrow move, or did the object change?',
      nmPlus,
      '[1, 2]\n[1, 2] [1, 2, 3]',
    ),
    recap(
      'Names point at objects; assignment never copies, it only draws an arrow. `b = a` gives one object two names.',
      'Rebinding (`a = a + [3]`) moves an arrow. Mutating (`b.append(9)`) changes the object every pointing name sees. A function parameter is another name for the same object.',
      '`==` compares values; `is` asks for the same object. Use `is` only for `None`.',
    ),
  ],
  'py-mutability': [
    guess('A grid of three rows. What does this program show?', L('grid = [[0] * 2] * 3', 'grid[0][0] = 5', 'print(grid)'), ['[[5, 0], [0, 0], [0, 0]]', '[[5, 0], [5, 0], [5, 0]]', '[[5, 0, 0], [0, 0, 0]]'], 1, '`* 3` repeats the arrow, not the row: the outer list holds three arrows to one inner list. Changing it through the first position changes all three.', '[[5, 0], [5, 0], [5, 0]]'),
    explain(
      'Which objects can change',
      'An object whose value can change in place is mutable; one that cannot is immutable. Numbers, text, tuples, `True`, `False` and `None` are immutable; lists, dictionaries and sets are mutable. `text.upper()` makes a new string, so `text` is unchanged. `nums.append(3)` changes the list. A tuple cannot change which objects it holds, but one of those objects may itself be mutable: the tuple in the example holds a list, and the list can grow. The program shows `abc [1, 2, 3] (1, [2, 3, 4])`.',
      mutKinds,
      'abc [1, 2, 3] (1, [2, 3, 4])',
    ),
    explain(
      'Repeating a list repeats the arrow',
      'In the two-column picture, `[0] * 2` makes one list object with two arrows to the number 0. Then `[[0] * 2] * 3` makes an outer list with three arrows to that one inner list, so a change through any row shows in all three. To get separate rows, build the inner list again for each row; the loop does that and `_` is the usual name for a counter you never use. The program shows `[[5, 0], [5, 0], [5, 0]]` for the bad grid and `[[5, 0], [0, 0], [0, 0]]` for the good one.',
      mutGrid,
      '[[5, 0], [5, 0], [5, 0]]\n[[5, 0], [0, 0], [0, 0]]',
    ),
    explain(
      'Shallow and deep copies',
      '`rows.copy()` makes a shallow copy: a new outer list in the right column whose arrows point at the same inner lists. So `rows[0].append(9)` shows in `shallow` too. `copy.deepcopy(rows)` makes new inner lists as well, so it is unaffected. Slicing (`rows[:]`), `list(rows)`, `dict.copy()` and `copy.copy(rows)` are shallow too. Use a shallow copy when the inner objects are immutable or you will not change them, and `deepcopy` when you need a fully separate structure. The program shows `[[1, 2, 9], [3]]` and then `[[1, 2], [3]]`.',
      mutCopy,
      '[[1, 2, 9], [3]]\n[[1, 2], [3]]',
    ),
    explain(
      'A default value is made once',
      'The default value of a parameter is built once, when `def` runs, not on every call (JavaScript works a default out again each time). With `bucket=[]` every call that uses the default points at the same list, so the second call sees the first call\'s item: `[\'a\']`, then `[\'a\', \'b\']`. The standard cure is `None` as the default and a new list made inside the function. Here `is None` is the right test. The last line shows `[\'a\'] [\'b\']`: each call got its own list.',
      mutDefault,
      "['a']\n['a', 'b']\n['a'] ['b']",
    ),
    explain(
      '+= on a list versus a tuple',
      '`nums += [3]` extends the list the name points at, in place, so `alias` shows `[1, 2, 3]`. A tuple cannot be extended, so `t += (3,)` builds a new tuple and moves the arrow of `t`; `alias_t` still points at the old one. The same line of code therefore mutates for lists and rebinds for tuples, numbers and text. When you are not sure, ask whether the type can change in place. The program shows `[1, 2, 3]` and then `(1, 2, 3) (1, 2)`.',
      mutPlus,
      '[1, 2, 3]\n(1, 2, 3) (1, 2)',
    ),
    watch('Run it: each call without a second argument creates a fresh list, so `first` and `second` stay separate. Now change `bucket=None` to `bucket=[]`, delete the `if` and its line, and run again to see both names show `[1, 2]`.'),
    gotcha(
      'The Python FAQ has a puzzle: putting a list inside a tuple, `t[0] += [\'item\']` fails with a TypeError, yet the list has already been extended. The `+=` first extends the list in place, then tries to store the result back into the tuple, which cannot change. The program shows the tuple after a successful `extend`, then stops with the TypeError. If an error leaves state half-changed, the in-place step may have run before it.',
      mutTuple,
      { output: "(['foo', 'x'], 'bar')", error: { type: 'TypeError', contains: 'does not support item assignment' } },
    ),
    recap(
      'Numbers, text, tuples and None are immutable; lists, dicts and sets are mutable. Repeating a list with `*` repeats the arrow, not the object.',
      '`copy()`, slices and `list()` are shallow: inner objects are shared. `copy.deepcopy` copies them too.',
      'A default value is made once, so use `None` and build the list inside. `+=` mutates a list and rebinds a tuple.',
    ),
  ],
  'py-sequences': [
    guess('Slices of text. What does this program show?', L("letters = 'abcdef'", 'print(letters[1:4], letters[::2], letters[::-1])'), ['bcd ace fedcba', 'bcde ace fedcba', 'bcd bdf abcdef'], 0, '`[1:4]` takes positions 1, 2 and 3. `[::2]` takes every second character from the start. `[::-1]` walks backwards with a step of -1, which reverses the text.', 'bcd ace fedcba'),
    explain(
      'Slices: start, stop, step',
      'Lists, tuples and text are sequences, and all of them slice the same way: `seq[start:stop:step]`. The stop is never included. A negative start counts from the end, and a negative step walks backwards, so `[::-1]` reverses. A slice of a list builds a new list and leaves the original alone. A bound that is too large is clipped quietly, so `nums[3:99]` is `[40, 50]` and `nums[7:]` is `[]`, while a single index that is too large is an IndexError. `+` joins sequences and `*` repeats them; `index(x)` is the position of the first `x` (a ValueError if there is none) and `count(x)` says how many there are. The program shows five lines, the last two being `[1, 2, 3] [0, 0, 0]` and `2 1`.',
      sqSlice,
      '[20, 30] [40, 50] [10, 20]\n[10, 30, 50] [50, 40, 30, 20, 10]\n[40, 50] []\n[1, 2, 3] [0, 0, 0]\n2 1',
    ),
    explain(
      'Changing a list in place',
      'A slice on the left of `=` replaces that part of a list, and the new part may be longer or shorter. `insert(i, x)` puts `x` before position `i`, `extend(items)` adds several at the end, `pop()` removes and returns the last item (`pop(0)` the first), `remove(x)` deletes the first item equal to `x`, and `del nums[-2:]` deletes a slice. All of them change the list itself. Do not remove items from a list while a `for` loop is going through it: the loop skips the item that slides into the gap; loop over a copy instead. The program shows `7 0 [1, 20, 30, 40, 4, 5, 6]`, then `[1, 20, 30, 4, 5, 6]`, then `[1, 20, 30, 4]`.',
      sqAssign,
      '7 0 [1, 20, 30, 40, 4, 5, 6]\n[1, 20, 30, 4, 5, 6]\n[1, 20, 30, 4]',
    ),
    explain(
      'sort versus sorted, key and stability',
      '`sorted(items)` builds a new sorted list and leaves the original alone. `items.sort()` sorts the list in place and returns `None`. Both accept `key=`, a function that turns each item into the value to sort by, here `len`, and `reverse=True`. The sort is stable: items whose keys are equal stay in their original order, which is why `pear` comes before `kiwi` below. Text sorts by character code, one character at a time, so `\'a10\'` comes before `\'a2\'` and capitals before small letters. (Coming from JavaScript: numbers sort as numbers, not as text.) The program shows the plain order, then by length, then by length reversed, then `None` and the sorted list.',
      sqSort,
      "['apple', 'fig', 'kiwi', 'pear']\n['fig', 'pear', 'kiwi', 'apple']\n['apple', 'pear', 'kiwi', 'fig']\nNone ['apple', 'fig', 'kiwi', 'pear']",
    ),
    explain(
      'Unpacking and swapping',
      'Unpacking assigns the items of a sequence to several names at once, and the number of names must match. `a, b = b, a` swaps two names without a temporary. One name with a star takes whatever is left, as a list: `first, *rest` and `head, *mid, last`. Patterns can nest: `(x, y), z`. By habit `_` names a value you do not need. The program shows `1 [2, 3, 4] 2 1 1 2 3` and then `a [\'b\', \'c\', \'d\'] e`.',
      sqUnpack,
      "1 [2, 3, 4] 2 1 1 2 3\na ['b', 'c', 'd'] e",
    ),
    explain(
      '* and ** in literals and calls',
      'A star spreads a sequence: inside a list, `[*a, *b, 4]` writes out all items of both, and in a call, `area(*[3, 4])` passes them as separate arguments. Two stars spread a dictionary: inside a dictionary, `{**d1, **d2}` merges them and a later key wins, and in a call, `area(**{\'h\': 2, \'w\': 5})` passes keyword arguments. The program shows `[1, 2, 3, 4]`, then `{\'x\': 2, \'y\': 3, \'z\': 4}`, then `12 10`.',
      sqStar,
      "[1, 2, 3, 4]\n{'x': 2, 'y': 3, 'z': 4}\n12 10",
    ),
    watch('Run it: `sorted` builds a new list ordered by length, and the original `words` is untouched; `words[::-1]` reverses it into another new list. Change `key=len` to nothing and see the alphabetical order, then add `reverse=True`.'),
    gotcha(
      '`list.sort()` sorts in place and returns `None`, so `nums = nums.sort()` throws the list away: the program shows `None`. Use `nums.sort()` on its own line, or `nums = sorted(nums)`. The same holds for `append`, `reverse`, `insert` and `remove`: methods that change a list in place return `None`, so never assign their result.',
      sqNone,
      'None',
    ),
    recap(
      '`seq[start:stop:step]` slices; stop is excluded, negatives count from the end, `[::-1]` reverses, out-of-range bounds are clipped, and slicing a list gives a new list.',
      '`sorted` builds a new list; `.sort()` sorts in place and returns None. `key=` picks what to sort by, and the sort is stable.',
      'Unpack with `a, b = b, a` and `first, *rest`; spread with `*` in lists and calls and `**` in dicts and calls.',
    ),
  ],
  'py-dict-set': [
    guess('The usual way to count. What does this program show?', L('counts = {}', "for ch in 'abca':", '    counts[ch] = counts.get(ch, 0) + 1', 'print(counts)'), ["{'a': 2, 'b': 1, 'c': 1}", "{'a': 1, 'b': 1, 'c': 1}", 'An error: the key a does not exist yet'], 0, '`counts.get(ch, 0)` gives the current count or 0 for a new letter, so the first `a` stores 1 and the second stores 2. The dictionary keeps the keys in the order they first appeared.', "{'a': 2, 'b': 1, 'c': 1}"),
    explain(
      'Safe reading: get, setdefault, in',
      '`d[key]` raises a KeyError for a missing key; `d.get(key, default)` never does. `key in d` asks about keys. `d.setdefault(key, value)` is the third tool: if the key exists it returns the stored value, and if not it stores `value` and returns it. It both reads and fills in. In the example `get` finds no `debug` and gives the default `False`; `setdefault` adds `mode` and returns `fast`. The program shows `False True` and then `fast` with the dictionary, now with three keys.',
      dsGet,
      "False True\nfast {'host': 'x', 'port': 80, 'mode': 'fast'}",
    ),
    explain(
      'Views: keys, values, items',
      '`d.keys()`, `d.values()` and `d.items()` return views: live windows onto the dictionary, not copies. The view made before `stock[\'cap\'] = 7` therefore shows the new key too. `items()` gives (key, value) pairs, which a `for` loop takes apart with two names. Do not add or remove keys while looping over a view; loop over `list(d)` when you must. The program shows the three pairs, one line per item, and then `[\'pen\', \'ink\', \'cap\'] 11`.',
      dsViews,
      "[('pen', 3), ('ink', 1), ('cap', 7)]\npen 3\nink 1\ncap 7\n['pen', 'ink', 'cap'] 11",
    ),
    explain(
      'Merging and building',
      'The `|` operator (3.9 and later) merges two dictionaries into a new one, and for a key in both, the right one wins. `update` merges into the left one in place. `dict(zip(keys, values))` builds a dictionary from two sequences. `{**a, **b}` from the last lesson does the same as `a | b`. A key that is in both keeps its first place and takes the new value. `del base[key]` removes a pair. The program shows `{\'a\': 1, \'b\': 20, \'c\': 3}`, then `True {\'x\': 1, \'y\': 2}`, then `{\'b\': 20, \'c\': 3}`.',
      dsMerge,
      "{'a': 1, 'b': 20, 'c': 3}\nTrue {'x': 1, 'y': 2}\n{'b': 20, 'c': 3}",
    ),
    explain(
      'Counting and grouping',
      'Two patterns appear in almost every program. Counting: `counts[key] = counts.get(key, 0) + 1`. Grouping: `groups.setdefault(key, []).append(item)`, which finds or creates the list for the key and appends to it. The key here is the first letter, `w[0]`. The program shows `{\'a\': [\'apple\', \'avocado\'], \'b\': [\'banana\', \'blueberry\'], \'c\': [\'cherry\']}` and then `{\'a\': 2, \'b\': 2, \'c\': 1}`.',
      dsGroup,
      "{'a': ['apple', 'avocado'], 'b': ['banana', 'blueberry'], 'c': ['cherry']}\n{'a': 2, 'b': 2, 'c': 1}",
    ),
    explain(
      'Hashable keys, and set operations',
      'A dictionary key, and a set member, must be hashable: unchangeable, so Python can file it by a number made from its value. Numbers, text and tuples of those qualify; lists, dictionaries and sets do not. A set offers `|` (all in either), `&` (in both), `-` (in the first only) and `^` (in exactly one). `frozenset` is an unchangeable set, so it can be a key. Never rely on the order in which a set of text prints: it can differ from run to run. The program shows `Bo`, then the four results, then `ok`.',
      dsHash,
      'Bo\n{1, 2, 3, 4} {2, 3} {1} {1, 4}\nok',
    ),
    explain(
      'Equal keys, and NaN',
      'A dictionary files a key by its hash, and values that are equal must hash alike. `1`, `1.0` and `True` are equal numbers, so they are one key: the first key object stays and the latest value wins. `float(\'nan\')` ("not a number", the result of some float maths) is the odd one out: `nan == nan` is False, so `in` and dictionary lookups find a NaN only through the very same object, never through another one. Coming from JavaScript: object keys there are always text; here any hashable value works, such as a tuple. The program shows `{1: \'bool\'} 1`, then `False True False`.',
      dsEqual,
      "{1: 'bool'} 1\nFalse True False",
    ),
    watch('Run it: the loop counts the words as it goes, and the dictionary keeps the keys in the order they first appeared. Add `\'be\'` once more at the end of the list and see only the count for `be` change; then add a new word and see a new key at the end.'),
    gotcha(
      'A list cannot be a dictionary key, and not a set member either: the program stops with a TypeError that says `unhashable type: \'list\'`. A list can change, so its hash number would change and the entry could never be found again. Use a tuple instead, `(1, 2)`. A tuple that contains a list is also unhashable, because the list is inside it.',
      dsKey,
      { error: { type: 'TypeError', contains: 'unhashable type' } },
    ),
    recap(
      '`d[key]` raises KeyError; `d.get(key, default)` does not; `setdefault` reads or fills in. Counting is `d[k] = d.get(k, 0) + 1`, grouping is `d.setdefault(k, []).append(x)`.',
      '`keys()`, `values()` and `items()` are live views. `a | b` merges into a new dict, the right side winning; `update` merges in place.',
      'Keys and set members must be hashable: tuples yes, lists no. Sets support `| & - ^`, and a set of text has no reliable order.',
      'Equal numbers are one key (`1`, `1.0`, `True`), and NaN is never equal to anything, itself included.',
    ),
  ],
  'py-comprehensions': [
    guess('A loop in one line. What does this program show?', L('squares = [n * n for n in range(4)]', 'print(squares)'), ['[1, 4, 9, 16]', '[0, 1, 4, 9]', '[0, 1, 4, 9, 16]'], 1, 'The brackets build a list with one item for each n that `range(4)` hands over: 0, 1, 2, 3, each multiplied by itself.', '[0, 1, 4, 9]'),
    explain(
      'A list comprehension is a loop in one expression',
      'A list comprehension builds a list in one line: `[expression for name in iterable if test]`. Read it aloud as "n times n, for each n in range 5". The optional `if` keeps only the items that pass. The first example gives the squares, the second keeps the even numbers. The longhand loop at the bottom builds the same list with `append`, and `loop == squares` is True. Use a comprehension when you are building one list from another (it replaces a JavaScript `.filter(...).map(...)` chain); use a plain loop when the body does more than that. The program shows `[0, 1, 4, 9, 16]`, `[0, 2, 4, 6, 8]` and `True`.',
      cpList,
      '[0, 1, 4, 9, 16]\n[0, 2, 4, 6, 8]\nTrue',
    ),
    explain(
      'Two for clauses, and dict and set versions',
      'A comprehension may have several `for` clauses, written in the same order as nested loops: the first is the outer loop. Curly brackets with `key: value` build a dictionary, and curly brackets with a single expression build a set. The first line pairs every number with every letter. The set holds the lengths 2, 1, 2, so it holds just two items. The program shows `[(1, \'a\'), (1, \'b\'), (2, \'a\'), (2, \'b\')]`, then `{1: 1, 2: 4, 3: 9}`, then `{1, 2}`.',
      cpMany,
      "[(1, 'a'), (1, 'b'), (2, 'a'), (2, 'b')]\n{1: 1, 2: 4, 3: 9}\n{1, 2}",
    ),
    explain(
      'The comprehension name does not leak',
      'A comprehension runs in a scope of its own, so its loop name exists only inside it. The outer `n` is still `\'before\'` after the comprehension, which also means a comprehension cannot disturb a name you are using. A `for` statement is different, as the last lines show: its name stays behind, holding the last item. Python does this on purpose; the comprehension was designed to have no side effects. The program shows `before [0, 1, 4]` and then `2 2`.',
      cpScope,
      'before [0, 1, 4]\n2 2',
    ),
    explain(
      'Generator expressions with sum, any, all, max',
      'Round brackets instead of square ones make a generator expression: it hands over items one at a time and builds no list, which suits a function that just consumes them. When it is the only argument, the brackets of the call are enough: `sum(n for n in nums)`. `sum` adds, `any` asks whether one item passes, `all` whether every item does, and `max` and `min` take `key=` and `default=` for an empty input. With nothing to test, `any` is False and `all` is True. The program shows `20 True True`, then `apple fig 0`, then `False True`.',
      cpGen,
      '20 True True\napple fig 0\nFalse True',
    ),
    explain(
      'The walrus := and its scope rule',
      'The walrus operator `:=` assigns inside an expression (Python 3.8 and later). Read `(n := len(data))` as "n becomes the length, and that value is the result". It needs brackets in most places. In a comprehension the name it creates belongs to the surrounding scope, not to the comprehension, so `y` is still there afterwards, holding the last value tried. It is not allowed in the part that follows `in`. The program shows `long 4` and then `[18, 24] 24`.',
      cpWalrus,
      'long 4\n[18, 24] 24',
    ),
    watch('Run it: one dictionary comprehension maps each word to its length, one list comprehension keeps the long words. Change `> 3` to `> 5` and predict the second line, then add `if len(w) > 3` to the dictionary comprehension and compare.'),
    gotcha(
      'A generator expression can be used only once. After `sum(squares)` has gone through it, nothing is left, so the second `sum` gives 0 instead of 14. The program shows `14` and then `0`. If you need the values twice, build a list with square brackets, or make the generator again.',
      cpOnce,
      '14\n0',
    ),
    recap(
      '`[expr for x in items if test]` builds a list; curly brackets build a set or, with `key: value`, a dict. Several `for` clauses read like nested loops.',
      'A comprehension\'s name does not leak; a `for` statement\'s name does. Generator expressions are lazy and single-use; `sum`, `any`, `all`, `min` and `max` accept them.',
      '`:=` assigns inside an expression, and in a comprehension its name belongs to the surrounding scope.',
    ),
  ],
  'py-strings': [
    guess('Splitting on a comma. What does this program show?', L("print('a,b,,c'.split(','))"), ["['a', 'b', 'c']", "['a', 'b', '', 'c']", "['a,b,,c']"], 1, 'With a separator, every separator splits, so two commas in a row leave an empty string between them. Only `split()` with no argument ignores empty pieces.', "['a', 'b', '', 'c']"),
    explain(
      'split and join',
      '`text.split()` with no argument splits on any run of spaces, tabs or new lines and gives no empty pieces. `text.split(sep)` splits at every `sep`, so repeated separators give empty strings. `splitlines()` cuts at line breaks and leaves out the empty piece after the last one. `sep.join(items)` is the reverse: it is called on the separator, takes any collection of strings and glues them together with the separator between. Every item must be a string, so numbers must be converted first, here with a generator expression. The program shows `[\'red\', \'green\', \'blue\']`, `[\'a\', \'b\', \'\', \'c\']`, `2026-10-27`, `1 2` and `[\'a\', \'b\']`.',
      stSplit,
      "['red', 'green', 'blue']\n['a', 'b', '', 'c']\n2026-10-27\n1 2\n['a', 'b']",
    ),
    explain(
      'partition and strip',
      '`partition(sep)` splits at the first `sep` and always gives three parts: before, the separator, after. `rpartition` splits at the last one, and `rsplit(sep, 1)` splits from the right, at most once. `strip(chars)` removes from both ends any characters that are in `chars`; it treats `chars` as a set of characters, not a prefix, so `\'Thomas\'.lstrip(\'Thom\')` eats every leading T, h, o and m and leaves `as`. To remove an exact prefix use `removeprefix` (3.9 and later). The program shows the two tuples, then `[\'a/b\', \'c\']`, then `hi hi`, then `as one`.',
      stPart,
      "('key', '=', 'value=x')\n('key=value', '=', 'x')\n['a/b', 'c']\nhi hi\nas one",
    ),
    explain(
      'Searching and replacing',
      '`find(sub)` gives the position of the first match, or -1 when there is none; `index(sub)` does the same but raises a ValueError when there is none. `count(sub)` counts non-overlapping matches, `replace(old, new)` makes a new string with every match replaced (a third number limits how many), `rfind` looks from the right, and `startswith` accepts a tuple of options. In `banana`, `an` first appears at position 1 and occurs twice. A `-1` result is a trap: as a position it means the last character. The program shows `1 -1 2`, then `bANANa True`, then `2`, then `3 bANana`.',
      stFind,
      '1 -1 2\nbANANa True\n2\n3 bANana',
    ),
    explain(
      'Case, translate and checks',
      '`lower()` is for display and `casefold()` for comparing: it also folds `ß` into `ss`, so text from different languages compares equal. `str.maketrans(\'ae\', \'43\')` builds a table that turns `a` into 4 and `e` into 3, and `translate` applies it to every character in one pass. The `is...` methods answer True or False: `isdigit`, `isalpha`. `zfill(3)` pads a number with zeros and `ljust(4)` pads with spaces on the right. The program shows `straße strasse`, `True`, `l34v3` and `True False 007 ab  |`.',
      stCase,
      'straße strasse\nTrue\nl34v3\nTrue False 007 ab  |',
    ),
    explain(
      'Recipes: snake_case, slugs and wrapping',
      'Real text jobs combine these tools. To make a snake_case name or a URL slug: split the title into words, strip punctuation and lower-case each one in a comprehension, then join with `_` or `-`. The standard library module `textwrap` breaks long text into lines of at most a given width: `fill` joins them with new lines. Here the width of 14 puts three words on each line. The program shows `hello_big_world`, `hello-big-world`, and then the two wrapped lines `one two three` and `four five six`.',
      stRecipe,
      'hello_big_world\nhello-big-world\none two three\nfour five six',
    ),
    watch('Run it: `strip()` removes the spaces around the whole line, `partition(\', \')` splits the name from the year at the first comma, and `_` takes the separator you do not need. Change the separator to `\' \'` and see how the split moves.'),
    gotcha(
      '`join` needs strings. `\', \'.join(nums)` with a list of numbers stops with a TypeError (`sequence item 0: expected str instance, int found`). Convert first: `\', \'.join(str(n) for n in nums)`. Remember too that `strip`, `split` and the other methods return new strings, and that `find` returns -1 where `index` raises a ValueError.',
      stJoin,
      { error: { type: 'TypeError', contains: 'expected str instance' } },
    ),
    recap(
      '`split()` ignores runs of whitespace; `split(sep)` keeps empty pieces. `sep.join(strings)` needs strings. `partition` always gives three parts.',
      '`strip(chars)` removes any of those characters from the ends; `removeprefix` removes an exact prefix. `find` gives -1, `index` raises ValueError.',
      '`casefold` compares text, `translate` maps characters, and a slug or snake_case name is split, clean, lower and join.',
    ),
  ],
  'py-formatting': [
    guess('Formatting numbers inside text. What does this program show?', L("print(f'{3.14159:.2f} {42:>5} {0.5:.0%}')"), ['3.14    42 50%', '3.14159 42 0.5', '3.14 42 50'], 0, 'After the colon comes a format: `.2f` keeps two decimals, `>5` right-aligns in a field five wide, and `.0%` multiplies by 100 and adds a percent sign with no decimals.', '3.14    42 50%'),
    explain(
      'The format mini-language',
      'In an f-string, a colon after the value starts a format specification. Its parts come in this order: an optional fill and alignment (`<` left, `>` right, `^` centre), a sign, `#` for a prefix, `0` to pad with zeros, a width, `,` for thousands, `.precision`, and a type. Types: `f` fixed decimals, `%` percent, `x` hex, `b` binary, `d` integer. Text aligns left, numbers right. A width or precision can be a field of its own: with `digits = 3`, `{price:.{digits}f}` gives 4.500. Line 1 shows 4.50, then 12 right-aligned, left-aligned and centred in six columns; line 2 shows `000012|1,234,567|25.6%|0xff|11111111`. Older code writes `\'{:>5}\'.format(7)` or `\'%05.1f\' % 3.14159`; you will read both.',
      fmSpec,
      '4.50|    12|12    |  12  |\n000012|1,234,567|25.6%|0xff|11111111\n    7 003.1\n4.500',
    ),
    explain(
      '!r, = and str versus repr',
      '`str(x)` is the text meant for people; `repr(x)` is the text meant for programmers, showing quotes and escapes exactly. In an f-string, `!r` applies `repr`, and `{name=}` shows the expression, an equals sign and its `repr`, handy for quick debugging. Since Python 3.12 the quotes inside a field may be the same kind as the f-string\'s own, as in `f"{d["k"]}"`; before 3.12 that was a SyntaxError, so use different quotes if the code must run on older versions. The program shows `Ada \'Ada\' name=\'Ada\'`, then `\'a\\nb\' 3`, then `value: 1`.',
      fmRepr,
      "Ada 'Ada' name='Ada'\n'a\\nb' 3\nvalue: 1",
    ),
    explain(
      't-strings (Python 3.14 only)',
      'Python 3.14 adds t-strings: write `t` in front of the quote instead of `f`. The syntax is the same as an f-string, but the result is not text: it is a `Template` object that keeps the fixed pieces and the values apart, so a library can decide how to turn them into text, for example escaping them for HTML or SQL. `t.strings` holds the fixed pieces and `t.values` the values. Everyday formatting still uses f-strings. This lesson runs on 3.14, and t-strings do not exist on 3.13 or earlier. The program shows `Template` and then `(\'Hello \', \'\') (\'Ada\',)`.',
      fmTemplate,
      "Template\n('Hello ', '') ('Ada',)",
    ),
    explain(
      'Text and bytes',
      'A `str` is a sequence of characters; a `bytes` object is a sequence of numbers from 0 to 255. `encode` turns text into bytes and `decode` turns them back, and the encoding says how: UTF-8 uses one byte for English letters and two to four for others: `é`, `ï` and `ñ` take two bytes each, the first one always 195. (Coming from C: neither type is a `char` array.) That is why `\'café\'` has 4 characters but 5 bytes. Indexing bytes gives a whole number, but slicing gives bytes. Python never converts between the two by itself. Always name the encoding. The program shows `4 5 b\'caf\\xc3\\xa9\'`, then `99 195 b\'ca\'`, then `True`.',
      fmBytes,
      "4 5 b'caf\\xc3\\xa9'\n99 195 b'ca'\nTrue",
    ),
    explain(
      'Code points, errors and normalising',
      'Text that looks the same can be built differently: `é` can be one character, or `e` followed by a combining accent. They print alike but are not equal and have different lengths, so compare text only after `unicodedata.normalize(\'NFC\', text)` has put it in one form. `ord` gives the code point of a character (`A` is 65, `a` is 97), and `chr` the reverse. When a character cannot be encoded, `errors=` chooses what to do: `\'replace\'` puts a `?`, `\'ignore\'` drops it, and the default raises an error. The program shows `False 1 2`, `True`, then `65 97 é b\'na?ve\'`.',
      fmNorm,
      "False 1 2\nTrue\n65 97 é b'na?ve'",
    ),
    explainErr(
      'Wrong encoding, and the BOM',
      'Bytes mean something only with the right encoding. The byte 233 is `é` in Latin-1 but is not valid UTF-8, so `raw.decode(\'utf-8\')` raises a UnicodeDecodeError that names the byte; `errors=\'replace\'` would put a replacement character there instead. Some Windows tools start a UTF-8 file with an invisible byte-order mark (BOM), the bytes EF BB BF: `\'utf-8\'` keeps it as the character `\\ufeff`, and `\'utf-8-sig\'` removes it. The program shows the two reprs, then `b\'\\xe9\' é`, then stops with the error.',
      fmDecode,
      'UnicodeDecodeError',
      '0xe9',
      "'\\ufeffhi' 'hi'\nb'\\xe9' é",
    ),
    watch('Run it: the first line lines up three columns, the left-aligned name, the right-aligned quantity and the price to two decimals. The second shows `!r` and `=`. The last shows the two bytes of é in UTF-8. Change the widths and see the columns move.'),
    gotcha(
      'Bytes and text never mix: `b\'abc\' + \'d\'` stops with a TypeError. Decide which one you have: `.decode()` turns bytes into text and `.encode()` turns text into bytes. The same care applies when you count: `len(text)` counts characters but `len(text.encode(\'utf-8\'))` counts bytes, and the two differ for any text outside plain English letters.',
      fmMix,
      { error: { type: 'TypeError', contains: 'concat' } },
    ),
    recap(
      'In an f-string, `:` starts the format: fill and align, sign, `0`, width, `,`, `.precision` and a type such as `f`, `%`, `x`. `!r` and `=` show the `repr`.',
      '`str` is for people, `repr` for programmers. Nested same-kind quotes need 3.12; t-strings make a `Template` and need 3.14.',
      '`encode` and `decode` convert between text and bytes; UTF-8 uses 1 to 4 bytes per character; normalise before comparing text.',
      'Decode with the encoding the bytes were written in, or get a `UnicodeDecodeError`; `utf-8-sig` drops a leading BOM.',
    ),
  ],
};
