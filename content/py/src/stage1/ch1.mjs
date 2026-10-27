// Python Chapter 1 · Names, objects and data: the checks (WP-PY-01). predict_output keys are filled by the build from a real Pyodide
// run (src/keys.json); mcq / multi_select / short_answer keys are tied to run programs wherever the runner can show them.
import { L, po, mcq, multi, sa, fb, fix } from '../lib.mjs';
import * as S from '../steps/ch1.mjs';

const { namesSnippet, mutSnippet, seqSnippet, dsSnippet, compSnippet, strSnippet, fmtSnippet } = S;

export default [
  // ------------------------------------------------------------ py-names-objects
  {
    concept: 'py-names-objects',
    lesson: {
      mentalModel:
        'Picture two columns: names on the left, objects on the right, an arrow from each name to its object. Assignment draws an arrow and never copies, so b = a gives one list two names. Rebinding moves an arrow (a = a + [3]); mutating follows the arrow and changes the object (b.append(9)), which every name pointing at it sees. A function parameter is another name for the object the caller passed. == compares values and is asks for the very same object; use is only for None.',
      snippet: namesSnippet,
      gotcha: 'b += [2] changes a list in place, so every name for it sees the change, while c = c + [3] makes a new list. Ask: did an arrow move, or did the object change?',
    },
    questions: [
      po('a', 1, 'Follow the arrows: two names point at one list. What does this program show?', L('a = [1, 2]', 'b = a', 'b.append(3)', 'a.append(4)', 'print(a, b)'), ['There is only one list.']),
      mcq(
        'b',
        1,
        'A program runs `a = [1, 2]`, then `b = a`, then `a = [9]`. What is b?',
        ['[1, 2]', '[9]', '[1, 2, 9]', 'An error'],
        0,
        ['Did the last line change the list, or move the arrow of a?'],
        { checks: [{ code: L('a = [1, 2]', 'b = a', 'a = [9]', 'print(b)'), output: '[1, 2]' }] },
      ),
      fix(
        'c',
        2,
        'This program should keep `original` as it was and add the 0 only to `extended`, so it should show `[3, 1, 2] [3, 1, 2, 0]`. It shows the 0 in both lists. Which line is wrong?',
        L('original = [3, 1, 2]', 'extended = original', 'extended.append(0)', 'print(original, extended)'),
        [2],
        { line: 2, text: 'extended = original.copy()' },
        '[3, 1, 2] [3, 1, 2, 0]',
        ['Assignment gives the same list a second name. How do you get a new list?'],
      ),
      sa(
        'd',
        2,
        'Two lists are written separately: `x = [1, 2]` and `y = [1, 2]`. What does `print(x is y)` show?',
        ['False'],
        'text',
        ['Equal values do not mean the same object.'],
        { checks: [{ code: L('x = [1, 2]', 'y = [1, 2]', 'print(x is y)'), output: 'False' }] },
      ),
      mcq(
        'e',
        3,
        'A function does `items = items + [\'x\']` and the caller passed `cart`. What is `cart` after the call?',
        ["It has 'x' added", "Unchanged: the local name items now points at a new list", 'An error, because the parameter was reassigned', 'Emptied'],
        1,
        ['Rebinding a parameter moves only the arrow of the parameter.'],
        { checks: [{ code: L('def grow(items):', "    items = items + ['x']", '', "cart = ['a']", 'grow(cart)', 'print(cart)'), output: "['a']" }] },
      ),
      po('f', 3, 'A function can change an object and also rebind its own name. What does this program show?', L('def tag(names):', "    names.append('end')", "    names = names + ['extra']", '    return names', '', "data = ['a']", 'result = tag(data)', 'print(data, result)'), ['append follows the arrow; names + [...] makes a new list.']),
      po('g', 4, 'Three names, and in-place versus new lists. What does this program show?', L('a = [1]', 'b = a', 'c = a', 'b += [2]', 'c = c + [3]', 'a.append(4)', 'print(a, b, c)'), ['Which of the three statements change the list, and which build a new one?']),
    ],
  },
  // ------------------------------------------------------------ py-mutability
  {
    concept: 'py-mutability',
    lesson: {
      mentalModel:
        'Numbers, text, tuples and None are immutable; lists, dicts and sets are mutable, and a tuple can hold a mutable object. In the picture of names and objects, [[0] * 2] * 3 puts three arrows to one inner list, and a shallow copy (copy(), a slice, list()) makes a new outer object whose arrows still reach the same inner objects; copy.deepcopy copies those too. A default value is made once, when def runs, so a mutable default is shared by every call that uses it. += mutates a list in place and rebinds a tuple.',
      snippet: mutSnippet,
      gotcha: 'def f(x, bucket=[]) shares one list between calls. Use None as the default and create the list inside. And [[0] * 2] * 3 is three arrows to one row.',
    },
    questions: [
      po('a', 1, 'Some objects change in place and some do not. What does this program show?', L("word = 'hi'", 'word.upper()', "items = ['a']", "items.append('b')", 'print(word, items)'), ['A string method returns a new string.']),
      mcq(
        'b',
        1,
        'Which of these can be changed in place after it is made?',
        ["the text 'abc'", 'the tuple (1, 2)', 'the number 7', 'the list [1, 2]'],
        3,
        ['Think of which types have an append method.'],
        { checks: [{ code: L('x = [1, 2]', 'x.append(3)', 'print(x)'), output: '[1, 2, 3]' }, { code: L('t = (1, 2)', 't[0] = 9'), error: 'TypeError' }] },
      ),
      fix(
        'c',
        2,
        'This program should show a grid where only the last cell is 7: `[[0, 0, 0], [0, 0, 7]]`. It shows 7 in both rows. Which line is wrong?',
        L('rows = [[0] * 3] * 2', 'rows[1][2] = 7', 'print(rows)'),
        [1],
        { line: 1, text: 'rows = [[0] * 3, [0] * 3]' },
        '[[0, 0, 0], [0, 0, 7]]',
        ['The repeated row is one list with two names.'],
      ),
      sa(
        'd',
        2,
        'A program runs `a = [[1]] * 3` and then `a[0].append(2)`. What does `print(len(a[2]))` show?',
        ['2'],
        'number',
        ['How many different inner lists are there?'],
        { checks: [{ code: L('a = [[1]] * 3', 'a[0].append(2)', 'print(len(a[2]))'), output: '2' }] },
      ),
      fb('e', 3, 'Fill the blanks so each call gets its own list and the program shows `[\'x\'] [\'y\']`.', L('def add(item, bucket=___):', '    if bucket is ___:', '        bucket = []', '    bucket.append(item)', '    return bucket', '', "print(add('x'), add('y'))"), [['None'], ['None']], "['x'] ['y']", ['Which value means "no list was given"?']),
      po('f', 3, 'A shallow copy shares inner lists; a deep copy does not. What does this program show?', L('import copy', 'a = [[1], [2]]', 'b = a.copy()', 'c = copy.deepcopy(a)', 'b[0].append(9)', 'b.append([3])', 'c[1].append(8)', 'print(a, b, c)'), ['Which of the three lists share inner lists with a?']),
      po('g', 4, '+= mutates a list but rebinds a tuple. What does this program show?', L('nums = [1]', 'other = nums', 'nums += [2]', 'nums = nums + [3]', 'pair = (1, 2)', 'other_pair = pair', 'pair += (3,)', 'print(nums, other, pair, other_pair)'), ['Each statement either changes the object or moves an arrow.']),
      mcq(
        'h',
        4,
        'A tuple holds a list: `t = ([1], 2)`. Which one of these statements raises a TypeError?',
        ['t[0].append(3)', 'print(t[0] + [3])', 't[0] += [3]', 't[0][0] = 9'],
        2,
        ['Which statement tries to store a result back into the tuple itself?'],
        {
          checks: [
            { code: L('t = ([1], 2)', 't[0].append(3)', 'print(t)'), output: '([1, 3], 2)' },
            { code: L('t = ([1], 2)', 'print(t[0] + [3])'), output: '[1, 3]' },
            { code: L('t = ([1], 2)', 't[0][0] = 9', 'print(t)'), output: '([9], 2)' },
            { code: L('t = ([1], 2)', 't[0] += [3]'), error: 'TypeError' },
          ],
        },
      ),
    ],
  },
  // ------------------------------------------------------------ py-sequences
  {
    concept: 'py-sequences',
    lesson: {
      mentalModel:
        'Lists, tuples and text slice the same way: seq[start:stop:step], stop excluded, negatives count from the end, a negative step walks backwards, out-of-range bounds are clipped, and slicing a list gives a new list. A slice on the left of = replaces that part of a list. sorted() builds a new list; .sort() sorts in place and returns None; key= picks what to sort by and the sort is stable. Unpacking assigns several names at once (a, b = b, a; first, *rest), and * and ** spread sequences and dictionaries in literals and calls.',
      snippet: seqSnippet,
      gotcha: 'nums = nums.sort() sets nums to None, because sort() works in place and returns None. Write nums.sort() or nums = sorted(nums).',
    },
    questions: [
      po('a', 1, 'A slice stops before its stop position. What does this program show?', L("s = 'abcdef'", 'print(s[2:5], s[-2:], s[:-1], s[::3])'), ['Negative positions count from the end.']),
      mcq(
        'b',
        1,
        'Which expression gives a reversed copy of the list nums and leaves nums unchanged?',
        ['nums[::-1]', 'nums.reverse()', 'nums.sort()', 'nums[-1]'],
        0,
        ['Which one builds a new list?'],
        { checks: [{ code: L('nums = [1, 2, 3]', 'print(nums[::-1], nums)'), output: '[3, 2, 1] [1, 2, 3]' }, { code: L('nums = [1, 2, 3]', 'print(nums.reverse(), nums)'), output: 'None [3, 2, 1]' }] },
      ),
      fix(
        'c',
        2,
        'This program should remove every 2 and show `[1, 3]`, but it shows `[1, 2, 3]`: the loop skips an item each time the list shrinks. Which line is wrong?',
        L('nums = [1, 2, 2, 3]', 'for n in nums:', '    if n == 2:', '        nums.remove(n)', 'print(nums)'),
        [2],
        { line: 2, text: 'for n in list(nums):' },
        '[1, 3]',
        ['Loop over a copy while you change the original.'],
      ),
      sa(
        'd',
        3,
        'The list is `items = [1, 2, 3, 4, 5]`. The program runs `items[1:3] = [0]`, then `del items[-1:]`. What does `print(len(items[1:99]))` show? Give the number.',
        ['2'],
        'number',
        ['A slice on the left of = replaces that part; del with a slice removes it; a stop that is too large is clipped.'],
        { checks: [{ code: L('items = [1, 2, 3, 4, 5]', 'items[1:3] = [0]', 'del items[-1:]', 'print(items, len(items[1:99]))'), output: '[1, 0, 4] 2' }] },
      ),
      mcq(
        'e',
        3,
        'What does `sorted([\'bb\', \'a\', \'cc\', \'d\'], key=len)` give? Remember that equal keys keep their original order.',
        ["['bb', 'cc', 'a', 'd']", "['d', 'a', 'cc', 'bb']", "['a', 'd', 'bb', 'cc']", "['a', 'd', 'cc', 'bb']"],
        2,
        ['Sort by length; for ties, who was first in the original?'],
        { checks: [{ code: "print(sorted(['bb', 'a', 'cc', 'd'], key=len))", output: "['a', 'd', 'bb', 'cc']" }] },
      ),
      po('f', 3, 'Change a list in place, sort by length with a star, and search it. What does this program show?', L("data = ['b2', 'a10', 'c1', 'a2']", 'data.sort()', 'print(data)', 'last = data.pop()', "data.insert(1, 'z9')", "data.extend(['d4'])", 'first, *others = sorted(data, key=len, reverse=True)', 'print(first, others, last)', "print(data.index('a2'), data.count('x'))"), ['Sorting with reverse=True keeps equal keys in their original order; index is a position, count a tally.']),
      fb('g', 3, 'Fill the blanks with names so the values rotate left and the program shows `2 3 1`.', L('a, b, c = 1, 2, 3', 'a, b, c = ___, ___, ___', 'print(a, b, c)'), [['b'], ['c'], ['a']], '2 3 1', ['The right side is worked out before any name changes.']),
      po('h', 4, 'Stars in calls and in lists. What does this program show?', L('def show(a, b, c=0):', '    return a * 10 + b + c', 'args = [1, 2]', "print(show(*args), show(*args, c=5), show(**{'b': 3, 'a': 4}))", 'nums = [3, 1, 2]', 'print([*nums, *sorted(nums)])'), ['A starred list becomes separate positional arguments.']),
    ],
  },
  // ------------------------------------------------------------ py-dict-set
  {
    concept: 'py-dict-set',
    lesson: {
      mentalModel:
        'd[key] raises KeyError for a missing key; d.get(key, default) does not, and setdefault reads or fills in. Counting is d[k] = d.get(k, 0) + 1 and grouping is d.setdefault(k, []).append(x). keys(), values() and items() are live views, and a dictionary keeps insertion order. a | b merges into a new dictionary (the right side wins) and update merges in place. Keys and set members must be hashable (tuples yes, lists no), and equal numbers such as 1, 1.0 and True are one key; sets support | & - ^ and a set of text has no reliable order.',
      snippet: dsSnippet,
      gotcha: 'A list cannot be a dictionary key or a set member: TypeError, unhashable type. Use a tuple. And never depend on the order of a set of text.',
    },
    questions: [
      po('a', 1, 'Reading and changing a dictionary. What does this program show?', L("prices = {'tea': 3, 'jam': 5}", "prices['tea'] = prices['tea'] + 1", "print(prices.get('tea'), prices.get('milk', 0), 'jam' in prices)"), ['get with a default never fails.']),
      mcq(
        'b',
        1,
        'Which of these cannot be used as a dictionary key?',
        ['(1, 2)', "'name'", '[1, 2]', 'frozenset({1, 2})'],
        2,
        ['Which one can change after it is made?'],
        { checks: [{ code: L("d = {(1, 2): 'a', 'name': 'b', frozenset({1, 2}): 'c'}", 'print(len(d))'), output: '3' }, { code: "d = {[1, 2]: 'a'}", error: 'TypeError' }] },
      ),
      fix(
        'c',
        2,
        'This program should count the letters and show `{\'a\': 2, \'b\': 2}`, but it stops with a KeyError. Which line is wrong?',
        L('counts = {}', "for ch in 'abab':", '    counts[ch] = counts[ch] + 1', 'print(counts)'),
        [3],
        { line: 3, text: '    counts[ch] = counts.get(ch, 0) + 1' },
        "{'a': 2, 'b': 2}",
        ['The first time a letter appears it has no count yet.'],
      ),
      sa(
        'd',
        2,
        'How many items does `{1, 2, 3} ^ {2, 3, 4}` hold? (The `^` operator keeps items in exactly one of the two sets.)',
        ['2'],
        'number',
        ['Which numbers appear in only one set?'],
        { checks: [{ code: 'print(len({1, 2, 3} ^ {2, 3, 4}))', output: '2' }] },
      ),
      fb('e', 3, 'Fill the blank with a dictionary method so the program groups the words by length and shows `{2: [\'ox\'], 3: [\'owl\', \'cat\']}`.', L('groups = {}', "for w in ['ox', 'owl', 'cat']:", '    groups.___(len(w), []).append(w)', 'print(groups)'), [['setdefault']], "{2: ['ox'], 3: ['owl', 'cat']}", ['Which method returns the list for a key and creates it first if missing?']),
      po('f', 3, 'Merging with | makes a new dictionary; update changes one in place. What does this program show?', L("a = {'x': 1, 'y': 2}", "b = {'y': 20, 'z': 30}", 'c = a | b', "a.update({'x': 10})", 'print(c)', 'print(a)', 'print({**b, **a})'), ['Later keys win; a key keeps the position where it first appeared.']),
      po('g', 4, 'A view follows its dictionary. What does this program show?', L("d = {'a': 1}", 'keys = d.keys()', "d['b'] = 2", 'print(len(keys), list(keys))', 'for k in list(d):', '    if d[k] == 1:', '        del d[k]', 'print(d)'), ['keys was made before b was added, but it is a live view.']),
      po('h', 4, 'Building a dictionary from two lists, adding keys that are equal numbers, and comparing NaN. What does this program show?', L("keys = ['a', 'b', 'a']", 'd = dict(zip(keys, [1, 2, 3]))', "d[0] = 'zero'", "d[False] = 'false'", "d[2.0] = 'two'", "d[2] = 'int two'", 'print(d, len(d))', "nan = float('nan')", "print(nan == nan, nan in [nan], nan in [float('nan')])"), ['A key that is already there keeps its place and its first spelling; only the value changes. A NaN is found only through the very same object.']),
    ],
  },
  // ------------------------------------------------------------ py-comprehensions
  {
    concept: 'py-comprehensions',
    lesson: {
      mentalModel:
        '[expr for x in items if test] builds a list in one expression; curly brackets build a set or, with key: value, a dict. Several for clauses read like nested loops, the first being the outer one. A comprehension has a scope of its own, so its name does not leak, unlike a for statement. Round brackets make a lazy, single-use generator expression that sum, any, all, min and max accept. := assigns inside an expression and, in a comprehension, binds in the surrounding scope.',
      snippet: compSnippet,
      gotcha: 'A generator expression is used up after one pass: the second sum() over it gives 0. Build a list if you need the values twice.',
    },
    questions: [
      po('a', 1, 'Filtering then transforming. What does this program show?', L('nums = [1, 2, 3, 4, 5, 6]', 'odd = [n for n in nums if n % 2]', 'double = [n * 2 for n in odd]', 'print(odd, double)'), ['n % 2 is 1, which counts as true, for odd numbers.']),
      mcq(
        'b',
        1,
        'Which expression builds a dictionary?',
        ['[n: n * n for n in range(3)]', '{n * n for n in range(3)}', '(n * n for n in range(3))', '{n: n * n for n in range(3)}'],
        3,
        ['A dictionary needs key: value pairs in curly brackets.'],
        { checks: [{ code: 'print(type({n: n * n for n in range(3)}).__name__, type({n * n for n in range(3)}).__name__, type((n * n for n in range(3))).__name__)', output: 'dict set generator' }, { code: 'x = [n: n * n for n in range(3)]', error: 'SyntaxError' }] },
      ),
      fix(
        'c',
        2,
        'This program should flatten the grid into `[1, 2, 3, 4]`, but it stops with a NameError. Which line is wrong?',
        L('grid = [[1, 2], [3, 4]]', 'flat = [n for n in row for row in grid]', 'print(flat)'),
        [2],
        { line: 2, text: 'flat = [n for row in grid for n in row]' },
        '[1, 2, 3, 4]',
        ['The for clauses are read in the same order as nested loops: which loop comes first?'],
      ),
      sa(
        'd',
        2,
        'After the line `squares = [n * n for n in range(4)]` runs at the top of a program, `print(n)` stops with an error. Which error type?',
        ['NameError'],
        'text',
        ['Does the comprehension leave its loop name behind?'],
        { checks: [{ code: L('squares = [n * n for n in range(4)]', 'print(n)'), error: 'NameError' }] },
      ),
      fb('e', 3, 'Fill the blanks so the program shows the total length of the words, then a dictionary of lengths.', L("words = ['pear', 'fig', 'plum']", 'print(sum(___ for w in words))', 'print({w: ___ for w in words})'), [['len(w)'], ['len(w)']], "11\n{'pear': 4, 'fig': 3, 'plum': 4}", ['Each word contributes its own length.']),
      po('f', 3, 'Dictionary and set comprehensions. What does this program show?', L("names = ['ann', 'bo', 'cy', 'al']", 'by_first = {n[0]: n for n in names}', 'print(by_first)', 'print(sorted({len(n) for n in names}))'), ['A repeated key keeps the last value.']),
      po('g', 4, 'The walrus name survives, and any and all can be empty. What does this program show?', L('data = [4, 7, 10]', 'result = [y for x in data if (y := x - 5) > 0]', 'print(result, y)', 'print(any([]), all([]))', 'print(sum(i * j for i in range(3) for j in range(3) if i != j))'), ['y keeps the last value it was given, even for items that failed the test.']),
      po('h', 4, 'Comprehensions with enumerate, zip and reversed. What does this program show?', L("names = ['ann', 'bo', 'cy']", 'ranks = {n: i for i, n in enumerate(reversed(names), start=1)}', 'print(ranks, {i: n for n, i in ranks.items()})', "print([a + b for a, b in zip(names, 'xy')])", "print(max(names, key=len), min([], default='none'))", 'print(sum(1 for n in names if len(n) == 2))'), ['reversed walks the list from the end; zip stops at the shorter input.']),
    ],
  },
  // ------------------------------------------------------------ py-strings
  {
    concept: 'py-strings',
    lesson: {
      mentalModel:
        'split() with no argument ignores runs of whitespace, split(sep) keeps empty pieces, and sep.join(strings) glues strings together and fails on numbers. partition(sep) always gives three parts. strip(chars) removes any of the characters from the ends, not a prefix; removeprefix removes an exact prefix. find gives -1 where index raises ValueError. casefold is for comparing text, translate maps characters in one pass, and recipes such as snake_case and slugs are split, clean, lower, join.',
      snippet: strSnippet,
      gotcha: 'join needs strings: \', \'.join([1, 2]) is a TypeError. Convert with str(n) first. And strip(chars) treats chars as a set of characters, not a prefix.',
    },
    questions: [
      po('a', 1, 'split with and without a separator. What does this program show?', L("print('a b  c'.split())", "print('a b  c'.split(' '))", "print('x'.join(['1', '2', '3']))"), ['Two spaces in a row leave an empty piece when the separator is given.']),
      mcq(
        'b',
        1,
        'What does `\'banana\'.strip(\'ab\')` give?',
        ['nana', 'nan', 'nn', 'an'],
        1,
        ['strip removes any of the given characters from both ends, as many as match.'],
        { checks: [{ code: "print('banana'.strip('ab'))", output: 'nan' }] },
      ),
      fix(
        'c',
        2,
        'This program should show `3+5+8`, but it stops with a TypeError. Which line is wrong?',
        L('nums = [3, 5, 8]', "print('+'.join(nums))"),
        [2],
        { line: 2, text: "print('+'.join(str(n) for n in nums))" },
        '3+5+8',
        ['join glues strings. What are the items of nums?'],
      ),
      sa(
        'd',
        2,
        'What does `print(\'a-b-c\'.partition(\'-\')[2])` show? (Index 2 is the third of the three parts.)',
        ['b-c'],
        'text',
        ['partition splits only at the first separator.'],
        { checks: [{ code: "print('a-b-c'.partition('-')[2])", output: 'b-c' }] },
      ),
      fb('e', 3, 'Fill the blanks with two string methods so the program shows `cat` and then `1`.', L("name = 'img_cat'", "print(name.___('img_'))", "print('a=1'.___('=')[2])"), [['removeprefix'], ['partition', 'rpartition']], 'cat\n1', ['One removes an exact prefix; the other splits into three parts.']),
      po('f', 3, 'Counting, finding and replacing. What does this program show?', L("s = 'Hello, World'", "print(s.lower().count('o'), s.find('o'), s.rfind('o'))", "print(s.replace('l', 'L', 2))", "print(s.casefold() == 'HELLO, WORLD'.casefold())"), ['rfind searches from the right; replace takes an optional limit.']),
      po('g', 4, 'Translate, strip and join together. What does this program show?', L("table = str.maketrans('-_', '  ')", "print('a-b_c-d'.translate(table))", "print('  xx-y-xx '.strip().strip('x'))", "words = 'The quick brown fox'.split()", "print(''.join(w[0] for w in words), ' '.join(words[::-1]))"), ['maketrans pairs the characters of its two arguments by position.']),
      po('h', 4, 'Line splitting, right-hand searches and limited replacing. What does this program show?', L("text = 'a=1\\nb=2=3\\n'", 'for line in text.splitlines():', "    key, _, value = line.partition('=')", '    print(key, value)', "print('x/y/z'.rsplit('/', 1), 'x/y/z'.rfind('/'))", "print('banana'.replace('a', 'o', 2), 'banana'.count('a'))"), ['splitlines drops the empty piece after the last line break; replace stops after its limit.']),
    ],
  },
  // ------------------------------------------------------------ py-formatting
  {
    concept: 'py-formatting',
    lesson: {
      mentalModel:
        'In an f-string the part after the colon is the format: fill and alignment, sign, 0, width, a comma for thousands, .precision and a type such as f, % or x. !r applies repr and {x=} shows the expression and its repr; str is for people and repr for programmers. Nested quotes of the same kind need Python 3.12 and t-strings (a Template object, not text) need 3.14. A str is text and bytes is numbers from 0 to 255: encode and decode convert, UTF-8 uses 1 to 4 bytes per character, and text should be normalised before it is compared.',
      snippet: fmtSnippet,
      gotcha: 'Bytes and text never mix: b\'abc\' + \'d\' is a TypeError. And len(text) counts characters while len(text.encode()) counts bytes.',
    },
    questions: [
      po('a', 1, 'Width, zero padding and decimals. What does this program show?', L('n, x = 7, 3.14159', "print(f'{n:03}|{x:.2f}|{n:>4}|')", "print(f'{n=}')"), ['03 pads with zeros to width 3; >4 right-aligns in a field four wide.']),
      mcq(
        'b',
        1,
        'Which call shows the quotes around a string, exactly as you would type it in code?',
        ['repr(s)', 'str(s)', 'len(s)', 's.upper()'],
        0,
        ['One of these is meant for programmers.'],
        { checks: [{ code: "s = 'hi'\nprint(str(s), repr(s))", output: "hi 'hi'" }] },
      ),
      fix(
        'c',
        2,
        'This program should show the total as `1,234,567.89`, but it shows `1.2e+06`. Which line is wrong?',
        L('total = 1234567.891', "print(f'{total:.2}')"),
        [2],
        { line: 2, text: "print(f'{total:,.2f}')" },
        '1,234,567.89',
        ['A precision alone picks significant digits. Which type letter means fixed decimals?'],
      ),
      sa(
        'd',
        2,
        'What does `print(len(\'año\'.encode(\'utf-8\')))` show? Give the number.',
        ['4'],
        'number',
        ['English letters take one byte each; ñ is one of the letters that take two.'],
        { checks: [{ code: "print(len('año'), len('año'.encode('utf-8')))", output: '3 4' }] },
      ),
      multi(
        'e',
        3,
        'Which of these statements about text, bytes and t-strings (Python 3.14) are true?',
        ['Indexing a bytes object gives a whole number', "'é'.encode('utf-8') is two bytes long", 'Adding a str to a bytes object works and gives bytes', 'len(text) always equals len(text.encode(\'utf-8\'))', '.decode() turns bytes into text', "On Python 3.14, t'Hi {name}' makes a Template object, not a str"],
        [0, 1, 4, 5],
        ['Try each on a short example in your head: what does b\'ab\'[0] give?'],
        {
          checks: [
            { code: "print(b'ab'[0], len('é'.encode('utf-8')), len('é'), 'é'.encode('utf-8').decode('utf-8'))", output: '97 2 1 é' },
            { code: "print(b'a' + 'b')", error: 'TypeError' },
            { code: L("name = 'x'", "t = t'Hi {name}'", 'print(type(t).__name__, isinstance(t, str))'), output: 'Template False' },
          ],
        },
      ),
      po('f', 3, 'Characters versus bytes, and mixed quotes in an f-string. What does this program show?', L("s = 'naïve'", "b = s.encode('utf-8')", 'print(len(s), len(b), b[2], b[:2])', "print(b.decode('utf-8')[::-1], 'x' + repr('q'))", 'print(f"{\'ab\':*^6}{12:+}")', "print('{:>4}|'.format(7), '%05.1f' % 2.5)"), ['ï takes two bytes, the first one 195; ^ centres with the fill character; format and % use the same specifications.']),
      po('g', 4, 'Normal forms and code points. What does this program show?', L('import unicodedata', "a, b = 'ñ', 'n\\u0303'", 'print(a == b, len(a), len(b))', "print(unicodedata.normalize('NFD', a) == b, ord('a'), chr(97 + 2))", "print('Ünï'.encode('ascii', 'ignore'))"), ['NFD splits ñ into n and a combining mark; ignore drops what ASCII cannot hold.']),
      multi(
        'h',
        4,
        'Which of these statements about decoding bytes are true?',
        ["b'caf\\xe9'.decode('utf-8') raises a UnicodeDecodeError", "b'caf\\xe9'.decode('latin-1') gives 'café'", "b'caf\\xe9'.decode('utf-8', errors='replace') does not raise an error", "Plain 'utf-8' removes a leading byte-order mark", "'utf-8-sig' keeps a leading byte-order mark as the character \\ufeff"],
        [0, 1, 2],
        ['Which encoding wrote the byte E9? What does errors= change?'],
        {
          checks: [
            { code: L("raw = b'caf\\xe9'", "print(raw.decode('latin-1'))", "print(raw.decode('utf-8', errors='replace'))", "print(raw.decode('utf-8'))"), output: 'café\ncaf\ufffd', error: 'UnicodeDecodeError' },
            { code: L("bom = b'\\xef\\xbb\\xbfhi'", "print(repr(bom.decode('utf-8')), repr(bom.decode('utf-8-sig')))"), output: "'\\ufeffhi' 'hi'" },
          ],
        },
      ),
    ],
  },
];
