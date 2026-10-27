// Python Chapter 0 · First steps (WP-PY-01). Carries a complete beginner alone: one idea per part, every example is run
// by build-stage1.mjs on Pyodide (CPython 3.14) and every output the text quotes is the run's output. Facts checked against
// the Python tutorial (introduction, control flow, data structures, errors, input and output), the language reference
// (lexical analysis, expressions) and the library reference (built-in functions, stdtypes).
import { L, guess, reasoned, explain, explainErr, watch, gotcha, recap, pydoc } from '../lib.mjs';

export const sources = {
  'py-run': [
    pydoc('tutorial/interpreter.html', 'Using the Python interpreter'),
    pydoc('tutorial/errors.html', 'Errors and exceptions (syntax errors, tracebacks)'),
    pydoc('library/functions.html#print', 'print(): sep, end, file'),
    pydoc('library/sys.html#sys.exit', 'sys.exit and exit status'),
  ],
  'py-variables': [
    pydoc('tutorial/introduction.html#using-python-as-a-calculator', 'Python as a calculator (numbers, /, //, %, **)'),
    pydoc('library/stdtypes.html#numeric-types-int-float-complex', 'Numeric types: int, float, complex'),
    pydoc('library/functions.html#round', 'round(): half to even'),
    pydoc('tutorial/floatingpoint.html', 'Floating-point arithmetic: issues and limitations'),
  ],
  'py-strings-intro': [
    pydoc('tutorial/introduction.html#text', 'Tutorial: text (quotes, escapes, indexing, slicing)'),
    pydoc('reference/lexical_analysis.html#string-and-bytes-literals', 'String literals, raw strings, escape sequences'),
    pydoc('library/stdtypes.html#string-methods', 'String methods'),
    pydoc('tutorial/inputoutput.html#formatted-string-literals', 'Formatted string literals (f-strings)'),
  ],
  'py-conditionals': [
    pydoc('tutorial/controlflow.html#if-statements', 'Tutorial: if statements'),
    pydoc('library/stdtypes.html#truth-value-testing', 'Truth value testing'),
    pydoc('reference/expressions.html#boolean-operations', 'Boolean operations: and, or, not'),
    pydoc('reference/expressions.html#comparisons', 'Comparisons, chaining, is'),
  ],
  'py-loops': [
    pydoc('tutorial/controlflow.html#for-statements', 'Tutorial: for statements'),
    pydoc('tutorial/controlflow.html#the-range-function', 'Tutorial: the range() function'),
    pydoc('tutorial/controlflow.html#break-and-continue-statements-and-else-clauses-on-loops', 'break, continue and else on loops'),
    pydoc('library/functions.html#enumerate', 'enumerate() and zip()'),
  ],
  'py-functions': [
    pydoc('tutorial/controlflow.html#defining-functions', 'Tutorial: defining functions'),
    pydoc('tutorial/controlflow.html#more-on-defining-functions', 'Default values and keyword arguments'),
    pydoc('reference/compound_stmts.html#function-definitions', 'Function definitions (reference)'),
    pydoc('library/__main__.html', '__main__: top-level code environment'),
  ],
  'py-lists-dicts': [
    pydoc('tutorial/introduction.html#lists', 'Tutorial: lists'),
    pydoc('tutorial/datastructures.html', 'Tutorial: lists, tuples, sets and dictionaries'),
    pydoc('library/stdtypes.html#typesmapping', 'Mapping types: dict'),
    pydoc('library/stdtypes.html#set-types-set-frozenset', 'Set types: set'),
  ],
  'py-input': [
    pydoc('library/functions.html#input', 'input(): prompt, newline, EOFError'),
    pydoc('library/sys.html#sys.stdin', 'sys.stdin'),
    pydoc('tutorial/inputoutput.html#reading-and-writing-files', 'Tutorial: reading and writing files'),
    pydoc('library/functions.html#int', 'int() and float(): converting text'),
  ],
};

// ---------------------------------------------------------------- py-run
const runHi = L("print('Hi')", "print('there')");
const runAnatomy = L("print('Hello, Python!')", "print('2 + 3 is', 2 + 3)", 'print(2 + 3 * 4)');
const runSepEnd = L("print('a', 'b', 'c')", "print('a', 'b', 'c', sep='-')", "print('no newline', end='!')", "print('next')", "print('gap', end='\\n\\n')", "print('after')");
const runSyntax = L("print('one')", "print('two'", "print('three')");
const runTrace = L("print('Start')", 'print(8 / 0)', "print('Never shown')");
const runStreams = L('import sys', "print('result: ok')", "print('note: be careful', file=sys.stderr)", 'sys.exit(3)');
const runCase = L("Print('hello')");
export const runSnippet = L("print('Start')", "print('10 - 4 is', 10 - 4)", "print('Done')");


// ---------------------------------------------------------------- py-variables
const varBox = L('age = 30', 'age = age + 1', "print('age:', age)");
const varTypes = L('items = 3', 'price = 2.5', "name = 'tea'", 'print(type(items), type(price), type(name))', 'print(isinstance(items, int), isinstance(price, int))');
const varOps = L('print(7 + 2, 7 - 2, 7 * 2)', 'print(7 / 2)', 'print(7 // 2, 7 % 2)', 'print(2 ** 10)', 'print(6 / 3)');
const varRound = L('print(-7 // 2, -7 % 2)', 'print(int(-2.7), int(2.7))', 'print(round(2.5), round(3.5), round(2.567, 2))', 'print(divmod(17, 5), abs(-3))');
const varBig = L('print(2 ** 100)', 'print(10 ** 20 + 1)', 'print(0.1 + 0.2)', 'print(0.1 + 0.2 == 0.3)', 'import math', 'print(math.isclose(0.1 + 0.2, 0.3))', "print(1e3, float('1e3'), 2.5e-3)");
const varBool = L('import math', 'print(True + True, isinstance(True, int))', 'print(math.floor(-2.5), math.ceil(2.1))', 'print(int(-2.5), -5 // 2)');
const varMix = L("count = '5'", 'print(count + 5)');
export const varSnippet = L('apples = 4', 'weight = 1.5', 'total = apples * weight', "print('total weight:', total)", 'print(type(total))');

// ---------------------------------------------------------------- py-strings-intro
const strQuotes = L("print('It\\'s fine')", 'print("It\'s also fine")', "print('Line one\\nLine two')", "print('Tab:\\tdone')", "print('C:\\\\temp')");
const strTriple = L('poem = """Roses are red,', 'violets are blue"""', 'print(poem)', "print(r'C:\\new\\table')");
const strOps = L("word = 'ha'", "print(word + 'ppy', word * 3)", 'print(len(word * 3))', "print('pp' in 'happy', 'z' in 'happy')");
const strIndex = L("word = 'Python'", 'print(word[0], word[5], word[-1])', 'print(word[0:2], word[2:], word[:3])', "word = 'J' + word[1:]", 'print(word)');
const strMethods = L("name = '  ada lovelace '", 'print(name.strip().title())', "print('Hello'.upper(), 'Hello'.lower())", 'age = 36', "print(f'Ada is {age} years old')", "print(f'Next year: {age + 1}')");
const strImmutable = L("word = 'cat'", 'word.upper()', 'print(word)', "word[0] = 'b'");
export const strSnippet = L("city = 'Lisbon'", 'print(city.upper())', 'print(len(city), city[0], city[-1])', "print(f'{city} has {len(city)} letters')");

// ---------------------------------------------------------------- py-conditionals
const condGuess = L('score = 45', 'if score >= 50:', "    print('pass')", 'else:', "    print('retry')", "print('done')");
const condCompare = L('print(3 < 5, 3 == 4, 3 != 4)', "print(10 >= 10, 'a' < 'b')", 'print(0 < 5 < 10)');
const condIf = L('temp = 25', 'if temp > 30:', "    print('hot')", '    print("stay inside")', 'else:', "    print('fine')", "print('done')");
const condElif = L('score = 72', 'if score >= 90:', "    print('A')", 'elif score >= 70:', "    print('B')", 'else:', "    print('C')");
const condLogic = L('age = 20', 'print(age > 18 and age < 65, not age > 18)', "print('' or 'guest', 'Ann' or 'guest')", "print(bool(0), bool(0.0), bool(''), bool(None), bool('0'))");
const condTernary = L('n = 7', "label = 'odd' if n % 2 else 'even'", 'print(label)', 'value = None', 'print(value is None, value is not None)');
const condEq = L('x = 5', 'if x = 5:', "    print('five')");
export const condSnippet = L('temp = 18', 'if temp < 0:', "    print('freezing')", 'elif temp < 15:', "    print('cold')", 'elif temp < 25:', "    print('mild')", 'else:', "    print('hot')");

// ---------------------------------------------------------------- py-loops
const loopFor = L("for letter in 'abc':", "    print('letter', letter)", "print('done')");
const loopRange = L('for n in range(4):', "    print(n, end=' ')", 'print()', 'for n in range(2, 8, 2):', "    print(n, end=' ')", 'print()', 'for n in range(10, 0, -3):', "    print(n, end=' ')");
const loopWhile = L('count = 3', 'while count > 0:', '    print(count)', '    count = count - 1', "print('liftoff')");
const loopBreak = L('for n in range(2, 7):', '    if n == 5:', '        break', '    if n % 2 == 0:', '        continue', '    print(n)', 'else:', "    print('no break')", "print('after')");
const loopPairs = L("for i, ch in enumerate('abc', start=1):", '    print(i, ch)', "for a, b in zip('abc', 'xy'):", '    print(a, b)', "for ch in reversed('abc'):", '    print(ch)');
const loopStays = L('total = 0', 'for k in range(1, 4):', '    total = total + k', 'print(total, k)');
const loopStop = L('for n in range(1, 5):', "    print(n, end=' ')");
export const loopSnippet = L('total = 0', 'for n in range(1, 6):', '    total = total + n', "    print('after', n, 'total is', total)");

// ---------------------------------------------------------------- py-functions
const fnGreet = L('def greet(name):', "    print('Hello,', name)", '', "greet('Ada')", "greet('Sam')");
const fnReturn = L('def square(n):', '    return n * n', '', 'def shout(text):', '    print(text.upper())', '', 'a = square(5)', "b = shout('hi')", 'print(a, b)');
const fnDefaults = L('def total(price, count=1, fee=0):', '    return price * count + fee', '', 'print(total(5))', 'print(total(5, 3))', 'print(total(5, fee=2))', 'print(total(fee=1, price=4, count=2))');
const fnMulti = L('def divide(a, b):', '    """Return the whole part and the remainder."""', '    return a // b, a % b', '', 'q, r = divide(17, 5)', 'print(q, r)', 'print(divide(17, 5))', 'print(divide.__doc__)');
const fnRecur = L('def countdown(n):', '    if n == 0:', "        print('go')", '    else:', '        print(n)', '        countdown(n - 1)', '', 'countdown(3)');
const fnMain = L('def main():', "    print('program runs')", '', "if __name__ == '__main__':", '    main()');
const fnForget = L('def hello():', "    print('hello')", '', 'hello', "print('end')");
export const fnSnippet = L('def area(width, height=1):', '    return width * height', '', 'print(area(3, 4))', 'print(area(5))', 'print(area(height=2, width=6))');

// ---------------------------------------------------------------- py-lists-dicts
const ldList = L('scores = [70, 85, 90]', 'print(scores[0], scores[-1], len(scores))', 'scores.append(60)', 'scores[1] = 88', 'print(scores)', 'print(85 in scores, 88 in scores)');
const ldLoop = L('scores = [70, 85, 90, 95]', 'total = 0', 'for score in scores:', '    total = total + score', 'print(total, total / len(scores))', 'print(sum(scores), max(scores), min(scores))');
const ldTuple = L('point = (3, 4)', 'x, y = point', 'print(point[0], x + y, len(point))', 'single = (5,)', 'print(single, type(single))');
const ldDict = L("ages = {'Ada': 36, 'Sam': 29}", "print(ages['Ada'])", "ages['Zoe'] = 41", 'print(ages)', "print(ages.get('Max'), ages.get('Max', 0))", "print('Sam' in ages, len(ages))", 'for name in ages:', '    print(name, ages[name])');
const ldSet = L('numbers = [3, 1, 3, 2, 1]', 'unique = set(numbers)', 'print(len(numbers), len(unique))', 'unique.add(5)', 'print(2 in unique, 9 in unique)', 'print(type({}), type(set()))');
const ldAlias = L('a = [1, 2]', 'b = a', 'b.append(3)', 'print(a, b)', 'c = a.copy()', 'c.append(4)', 'print(a, c)');
export const ldSnippet = L("cart = ['tea', 'milk']", "cart.append('jam')", "prices = {'tea': 3, 'milk': 2, 'jam': 4}", 'total = 0', 'for item in cart:', '    total = total + prices[item]', 'print(len(cart), total)');

// ---------------------------------------------------------------- py-input
const inCity = L("city = input('City: ')", "print('You live in', city)", 'print(len(city))');
const inNumbers = L("a = int(input('First: '))", "b = float(input('Second: '))", 'print(a + b)', "print(int('42') + 1, float('2.5') * 2)");
const inBad = L("age = int(input('Age: '))", 'print(age + 1)');
const inLines = L('import sys', 'total = 0', 'for line in sys.stdin:', '    total = total + int(line)', "print('total', total)");
const inFile = L("with open('notes.txt', 'w', encoding='utf-8') as f:", "    f.write('first\\nsecond\\n')", "with open('notes.txt', encoding='utf-8') as f:", '    for line in f:', '        print(line.strip())');
const inEof = L("name = input('Name? ')", "print('Hi', name)");
export const inSnippet = L("with open('scores.txt', 'w', encoding='utf-8') as f:", "    f.write('10\\n20\\n30\\n')", 'total = 0', "with open('scores.txt', encoding='utf-8') as f:", '    for line in f:', '        total = total + int(line)', "print('sum:', total)");

export default {
  'py-run': [
    guess('What does this program show? Notice that there are two print lines.', runHi, ['Hi there, on one line', 'Hi, then there on the next line', 'Nothing, it has an error'], 1, 'Each print shows its text and then moves to a new line, so the two words land on separate lines. The next lines show how to change that.', 'Hi\nthere'),
    explain(
      'The interpreter reads your file',
      'Python code is plain text in a file; in this app the file is called main.py. A program called the interpreter reads the file and carries out the instructions, starting at the first line and working down, one line at a time. There is no separate build step: you press Run and the interpreter starts. Everything the program shows appears in the output panel under the code, and the exit code line below it says how the program ended. The next parts show each possible ending.',
    ),
    explain(
      'The parts of a first program',
      'Read it line by line. `print()` is a built-in tool that shows things. The brackets after it hold what to show. `\'Hello, Python!\'` is text, so it sits in quotes, and print shows it without the quotes. Line 2 gives print two things separated by a comma: the text and a sum. Python works out `2 + 3` first, and print puts a space between the two. Line 3 shows `14`, because multiplication happens before addition, as in school maths. The output is `Hello, Python!`, `2 + 3 is 5` and `14`.',
      runAnatomy,
      'Hello, Python!\n2 + 3 is 5\n14',
    ),
    explain(
      'Changing what print does',
      'Print has two settings you can change by writing a name, an equals sign and a value inside the brackets. `sep` is what goes between the things shown; by default it is a space, and here `sep=\'-\'` makes it a dash. `end` is what goes after the last thing; by default it is a new line, and `end=\'!\'` puts an exclamation mark there instead, so the next print carries on in the same line. Line 3 and line 4 therefore end up on one line: `no newline!next`. The two characters `\\n` (a backslash and an n) are how code writes one new line, so line 5 ends with two of them: the line ends and a blank line follows, before `after`.',
      runSepEnd,
      'a b c\na-b-c\nno newline!next\ngap\n\nafter',
    ),
    explainErr(
      'A syntax error: nothing runs at all',
      'Before running anything, Python reads the whole file to check that it is written correctly. The rules of writing are called syntax. If a rule is broken, Python reports a SyntaxError and runs nothing: not even line 1, which is written correctly, shows anything. The error panel names the file and line, a `^` points near the problem, and the last line says what is wrong. Here line 2 opens a bracket and never closes it, and the last line says `SyntaxError: \'(\' was never closed`. Brackets and quotes always come in pairs.',
      runSyntax,
      'SyntaxError',
      'never closed',
    ),
    explainErr(
      'A run-time error: some lines ran first',
      'A different problem appears only while the program runs. Python cannot divide by zero, so line 2 stops the program. Line 1 already ran, so Start stays in the output panel; line 3 never runs. The error panel shows a traceback. Read its last line first: `ZeroDivisionError: division by zero` is the kind of error and the reason. The `File "main.py", line 2` line tells you where, and the marks under the code point at the part that failed. The exit code line shows 1: any uncaught error ends the program with exit code 1.',
      runTrace,
      'ZeroDivisionError',
      'division by zero',
      'Start',
    ),
    explain(
      'Two output streams and the exit code',
      'A program has two places to write. Standard output (stdout) is for results, and `print()` writes there. Standard error (stderr) is for problem reports, and `file=sys.stderr` sends a print there instead; `import sys` first makes Python\'s system tools available. The runner shows the two apart. The exit code is how the program ended: 0 means all went well, which is what you get when the last line finishes. `sys.exit(3)` ends the program early with exit code 3; an uncaught error gives 1.',
      runStreams,
      { output: 'result: ok', exit: 3, stderr: 'note: be careful' },
    ),
    watch('Run it and read the output top to bottom: one line for each print, in the order of the code, and exit code 0 because the last line finished. Then break it on purpose. Delete the last bracket of a print and run again: the SyntaxError appears and the output vanishes. Put it back and change `10 - 4` to `10 / 0` to see lines before the error stay.'),
    gotcha(
      'Python cares about capital letters: `print()` is the tool, `Print()` is a name Python has never heard of. Writing `Print(\'hello\')` stops with a NameError, which means "this name is not known". The last line even suggests the fix: `Did you mean: \'print\'?`. When the output panel is empty, look at the error panel first: a SyntaxError means nothing ran, a traceback means some lines did.',
      runCase,
      { error: { type: 'NameError', contains: "name 'Print' is not defined" } },
    ),
    recap(
      'Python reads the file from the top, one line at a time; print shows values, and sep and end change the spacing.',
      'A SyntaxError means the file is not written correctly, so nothing runs. A traceback means the program ran until that line. Read the last line of the error first.',
      'print writes to stdout and file=sys.stderr to stderr. The exit code is 0 for success, 1 for an uncaught error, or the number given to sys.exit.',
    ),
  ],
  'py-variables': [
    guess('What does this program show? Work out the right side of each equals sign first.', L('x = 5', 'x = x * 2', 'print(x)'), ['5', '10', 'x * 2'], 1, 'A single `=` stores. Python works out the right side first (5 times 2 is 10) and then attaches the name x to the result, replacing the old 5.', '10'),
    explain(
      'A name for a value',
      'A variable is a name attached to a value, so you can use the value again later. Read `age = 30` as "age becomes 30". Nothing is declared first: the first `=` creates the name. A later `age = age + 1` is read as "age becomes age plus one": the right side is worked out first (30 + 1), then the name is attached to the result, 31. Names can use letters, digits and underscores, cannot start with a digit, and capital letters matter: `age` and `Age` are two names. The program shows `age: 31`.',
      varBox,
      'age: 31',
    ),
    explain(
      'Types: what kind of value',
      'Every value has a type. `3` is an `int`, a whole number. `2.5` is a `float`, a number with a decimal point. `\'tea\'` is a `str`, text. The function `type(value)` tells you which one, and `isinstance(value, int)` answers True or False for one named type. The type belongs to the value, not to the name: the name `items` can later be attached to text and Python does not complain. The example shows `<class \'int\'> <class \'float\'> <class \'str\'>` and then `True False`.',
      varTypes,
      "<class 'int'> <class 'float'> <class 'str'>\nTrue False",
    ),
    explain(
      'Arithmetic: five operators',
      'Besides `+`, `-` and `*`, Python has three more. `/` divides and always gives a float, even when the answer is whole: `6 / 3` is `2.0`. `//` divides and keeps only the whole part, rounding down, so `7 // 2` is 3. `%` gives the remainder after that division, so `7 % 2` is 1. `**` raises to a power: `2 ** 10` is 1024. Read `7 // 2` as "seven floor-divided by two". Multiplication and powers happen before addition, as in school maths; brackets override that. (Coming from C or Java: `/` never cuts the answer down to a whole number.)',
      varOps,
      '9 5 14\n3.5\n3 1\n1024\n2.0',
    ),
    explain(
      'Rounding down, cutting off, and round',
      'With negative numbers `//` still rounds down, which means towards the smaller number: `-7 // 2` is -4, not -3. Then `%` fits: -4 times 2 plus the remainder 1 gives back -7. `int()` does something different: it cuts the decimals off, towards zero, so `int(-2.7)` is -2. `round()` picks the nearest whole number, and when the value is exactly halfway it picks the even neighbour: 2.5 becomes 2 and 3.5 becomes 4. `round(2.567, 2)` keeps two decimals and gives 2.57. `divmod(17, 5)` gives the pair 3 and 2 at once, and `abs` drops a minus sign.',
      varRound,
      '-4 1\n-2 2\n2 4 2.57\n(3, 2) 3',
    ),
    explain(
      'Big whole numbers and inexact decimals',
      'Whole numbers in Python have no size limit: `2 ** 100` is shown in full. Decimal numbers are different. A computer stores a float in binary, and most decimals such as 0.1 have no exact binary form, so tiny errors appear: `0.1 + 0.2` is `0.30000000000000004`, and comparing it with 0.3 with `==` gives False. Do not compare floats with `==`; ask `math.isclose(a, b)` instead, which allows a tiny difference. `import math` makes the maths tools available. Money is better kept as whole cents. A float can also be written with an exponent: `1e3` is 1 times 10 to the power 3, the float 1000.0, and `2.5e-3` is 0.0025. `float(\'1e3\')` reads the same kind of text.',
      varBig,
      '1267650600228229401496703205376\n100000000000000000001\n0.30000000000000004\nFalse\nTrue\n1000.0 1000.0 0.0025',
    ),
    explain(
      'True and False are numbers; floor and ceil',
      'The two truth values are numbers underneath: `bool` is a kind of `int`, with `True` counting as 1 and `False` as 0, so `True + True` is 2 and `isinstance(True, int)` is True. Two more rounding tools live in `math`: `math.floor(x)` gives the whole number at or below `x`, and `math.ceil(x)` the whole number at or above it. `math.floor(-2.5)` is -3, the same direction as `//`, while `int(-2.5)` cuts towards zero and gives -2. The program shows `2 True`, then `-3 3`, then `-2 -3`.',
      varBool,
      '2 True\n-3 3\n-2 -3',
    ),
    watch('Run it and read the output: 4 times 1.5 is 6.0, a float, because one of the two numbers was a float. Change `apples` to 5 and run again, then change `weight` to 2 and see that the answer becomes 10.0 while `5 * 2` alone would be a whole number.'),
    gotcha(
      'A value in quotes is text, even if it looks like a number. Python does not guess what you meant by `\'5\' + 5`: it stops with a TypeError, because it cannot add text and a number. Convert on purpose: `int(count) + 5` gives 10, and `count + str(5)` joins the two as text. The last line of the traceback names the problem: it says you can only join text to text. (JavaScript would quietly give `\'55\'`; Python refuses.)',
      varMix,
      { error: { type: 'TypeError', contains: 'can only concatenate str' } },
    ),
    recap(
      'A name is attached to a value by `=`; the right side is worked out first and the name can be reattached later.',
      'Types: int, float, str. `/` always gives a float, `//` rounds down, `%` is the remainder, `**` is the power; `int()` cuts decimals, `round()` goes half to even.',
      'Whole numbers never overflow, but floats are inexact: do not compare them with `==`. Text and numbers do not mix with `+`.',
      '`True` and `False` count as 1 and 0. `math.floor` rounds down and `math.ceil` rounds up, whatever the sign.',
    ),
  ],
  'py-strings-intro': [
    guess('What does this program show? Positions in text are counted from zero.', L("word = 'Python'", 'print(word[0], word[-1], len(word))'), ['P n 6', 'y n 5', 'P P 6'], 0, 'The first character is at position 0, so `word[0]` is P. A negative position counts from the end, so `word[-1]` is the last character, n. `len` counts the characters: 6.', 'P n 6'),
    explain(
      'Quotes and escapes',
      'Text, called a string, goes in single or double quotes; both mean the same. Pick the kind that is not inside the text, or put a backslash before the quote. A backslash starts an escape: `\\n` is a new line, `\\t` a tab and `\\\\` one backslash. Escapes are written as two characters but stand for one. The example shows `It\'s fine`, `It\'s also fine`, two lines for `\\n`, a tab, and `C:\\temp`. Print shows the text itself, without the quotes.',
      strQuotes,
      "It's fine\nIt's also fine\nLine one\nLine two\nTab:\tdone\nC:\\temp",
    ),
    explain(
      'Triple quotes and raw strings',
      'Text inside three quotes in a row may run over several lines, and the line breaks are kept; this is handy for longer messages. A string with an `r` in front is a raw string: backslashes are kept exactly as typed, so `\\n` stays two characters. Raw strings are useful for file paths on Windows and for patterns. The example shows the two poem lines, then `C:\\new\\table` with no new line and no tab. A raw string cannot end with a single backslash.',
      strTriple,
      'Roses are red,\nviolets are blue\nC:\\new\\table',
    ),
    explain(
      'Join, repeat, count, look inside',
      '`+` joins two strings, and `*` with a whole number repeats one. `len(text)` counts the characters. The word `in` asks whether one piece of text appears inside another and answers True or False. Read `\'pp\' in \'happy\'` as "is pp in happy". The example shows `happy hahaha`, then 6 for `len`, then `True False`. Joining only works between strings: a number must be turned into text first with `str(5)`.',
      strOps,
      'happy hahaha\n6\nTrue False',
    ),
    explain(
      'Positions, slices and rebuilding',
      'Each character has a position, starting at 0. `word[0]` is the first, `word[5]` the sixth; a negative position counts from the end, so `word[-1]` is the last. A slice `word[0:2]` takes from position 0 up to but not including 2, so it gives `Py`. Leave a side empty to go to the end: `word[2:]` is `thon`. A string cannot be changed in place, so to turn Python into Jython you build a new string, `\'J\' + word[1:]`, and attach the name `word` to it.',
      strIndex,
      'P n n\nPy thon Pyt\nJython',
    ),
    explain(
      'Methods and first f-strings',
      'A method is a tool that belongs to a value, written after a dot. `.strip()` removes spaces at both ends, `.title()` capitalises every word, `.upper()` and `.lower()` change the case. Each one gives back a new string. An f-string puts the letter `f` before the opening quote, and anything in braces is worked out and put into the text: `f\'Ada is {age} years old\'`. The braces can hold a calculation too. The example shows `Ada Lovelace`, `HELLO hello`, `Ada is 36 years old` and `Next year: 37`.',
      strMethods,
      'Ada Lovelace\nHELLO hello\nAda is 36 years old\nNext year: 37',
    ),
    watch('Run it and read the three lines: `upper()` makes LISBON, then the length, first and last character, then an f-string that fills in the city and its length. Change the city to your own town and predict the second line before you run it.'),
    gotcha(
      'A string never changes in place. `word.upper()` gives back a new string and leaves `word` as it was, so the program shows cat. Assigning to a position, as in `word[0] = \'b\'`, is a TypeError. To change text, make a new string and attach the name to it: `word = word.upper()` or `word = \'b\' + word[1:]`. A method that is called but whose result is not kept does nothing useful.',
      strImmutable,
      { output: 'cat', error: { type: 'TypeError', contains: 'does not support item assignment' } },
    ),
    recap(
      'Strings use single or double quotes; a backslash starts an escape such as \\n, and r in front keeps backslashes; triple quotes span lines.',
      '+ joins, * repeats, len counts, in looks inside; positions start at 0, negatives count from the end, and a slice stops before its end.',
      'Strings never change in place: methods and slices give new strings. An f-string fills braces with values.',
    ),
  ],
  'py-conditionals': [
    guess('What does this program show? Look at which lines are indented.', condGuess, ['pass, then done', 'retry, then done', 'retry only', 'pass only'], 1, 'The test `score >= 50` is False for 45, so the `else` branch runs and shows retry. The last line is not indented, so it does not belong to the if: it runs every time.', 'retry\ndone'),
    explain(
      'True, False and comparisons',
      'A comparison asks a question and answers with `True` or `False`: `<` less, `>` greater, `<=` and `>=` with equal allowed, `==` equal, `!=` different. Read `3 == 4` as "is three equal to four". Note the two equals signs: a single `=` stores, `==` asks. Text compares by character code, so `\'a\' < \'b\'`, and every capital letter counts as smaller than every small letter. Python also allows a chain: `0 < 5 < 10` asks whether 5 is between 0 and 10. The example shows `True False True`, then `True True`, then `True`.',
      condCompare,
      'True False True\nTrue True\nTrue',
    ),
    explain(
      'if and else: indentation is meaning',
      'An `if` line ends with a colon. The lines under it that are pushed to the right, by four spaces, are its body, and they run only when the test is True. Lines pushed back to the left end the body. This is not decoration: in Python the indentation itself says which lines belong together, and there are no curly brackets. `else` has its own colon and body and runs when the test is False. Here 25 is not above 30, so both indented lines under `if` are skipped; the program shows `fine` and `done`.',
      condIf,
      'fine\ndone',
    ),
    explain(
      'elif: more than two ways',
      'To choose between three or more ways, add `elif` ("else if") lines between `if` and `else`. Python tests from the top and runs only the first branch whose test is True; the rest are skipped, even if their tests would also be True. Here 72 is not at least 90, but it is at least 70, so the program shows `B` and never looks at `else`. Order matters: put the strictest test first.',
      condElif,
      'B',
    ),
    explain(
      'and, or, not, and what counts as false',
      '`and` needs both sides true, `or` needs one, and `not` flips an answer. They also work on any value, and they give back one of the two values, not always True or False: `x or y` gives x if x counts as true, otherwise y; `x and y` gives x if x counts as false, otherwise y. Counted as false are `0`, `0.0`, empty text `\'\'` and `None`, Python\'s value for "no value"; empty lists and dictionaries, met in a later lesson, count as false too. Nearly everything else is true, even the text `\'0\'`. `bool(value)` shows which. The output is `True False`, `guest Ann`, and `False False False False True`.',
      condLogic,
      'True False\nguest Ann\nFalse False False False True',
    ),
    explain(
      'A choice in one line, and is None',
      '`a if test else b` is a short if: it gives a when the test is true and b otherwise. Read it as "a, if test, otherwise b". Here `n % 2` is 1 for 7, which counts as true, so the label is `odd`. To ask whether something is `None`, write `value is None`, or `is not None`. `is` asks whether it is the very same thing, and there is only ever one None, so this is the standard way to test for it. A class can change what `==` means, so `value == None` can be fooled and `is None` cannot. The program shows `odd`, then `True False`.',
      condTernary,
      'odd\nTrue False',
    ),
    watch('Run it: 18 is not below 0, not below 15, but below 25, so the third branch shows mild. Change `temp` to -3, then 30, and predict which branch runs before you press Run. Then indent the last `print` differently and see the error panel.'),
    gotcha(
      'A single `=` stores a value; `==` compares. Writing `if x = 5:` is a SyntaxError, and Python even suggests the fix: `Maybe you meant \'==\'`. Nothing runs when a SyntaxError is found. A related slip is indentation: a line after a colon that is not indented gives an IndentationError, and an extra indent in the middle of a block gives "unexpected indent". Indentation has to be consistent.',
      condEq,
      { error: { type: 'SyntaxError', contains: "Maybe you meant '=='" } },
    ),
    recap(
      'Comparisons give True or False; `==` asks, `=` stores. `if`, `elif` and `else` end in colons, and the indented lines under them are the body.',
      'Only the first branch whose test is True runs. `and`, `or` and `not` combine tests, and `and`/`or` give back one of their values.',
      'False-like values: 0, 0.0, empty text, None and (later) empty collections. Test for None with `is None`, not `== None`. `a if test else b` chooses in one line.',
    ),
  ],
  'py-loops': [
    guess('What does this program show? range(3) makes three numbers.', L('for i in range(3):', '    print(i)'), ['1, 2, 3 on three lines', '0, 1, 2 on three lines', '0, 1, 2, 3 on four lines'], 1, 'The loop body runs once for each number `range(3)` hands over, and the numbers start at 0 and stop before 3: 0, 1 and 2.', '0\n1\n2'),
    explain(
      'for: repeat once per item',
      'A loop repeats lines of code. A `for` loop takes something that has several items, such as the letters of a text, and runs its body once for each item. Read `for letter in \'abc\':` as "for each letter in abc". The name `letter` is attached to the first item for the first run, then to the second item, and so on. The body is the indented lines under the colon; the first line that is not indented runs once, after the loop has finished. The example shows three `letter` lines and then `done`.',
      loopFor,
      'letter a\nletter b\nletter c\ndone',
    ),
    explain(
      'range: counting numbers',
      '`range(4)` hands over the numbers 0, 1, 2, 3: it starts at 0 and stops before 4, so the stop number is never included. `range(2, 8, 2)` gives start 2, stop 8 and step 2: 2, 4, 6. A negative step counts down, so `range(10, 0, -3)` gives 10, 7, 4, 1. In the example `end=\' \'` keeps each loop on one line, and the empty `print()` ends the line. The program shows `0 1 2 3`, then `2 4 6`, then `10 7 4 1`.',
      loopRange,
      '0 1 2 3 \n2 4 6 \n10 7 4 1 ',
    ),
    explain(
      'while: repeat as long as a test is True',
      'A `while` loop tests a condition before every run of its body and stops when the test becomes False. Read it as "while count is above zero, do this". The body must change something so that the test eventually fails; here `count = count - 1` does that. If nothing changes, the loop never ends: an infinite loop, and the runner will stop the program for you. Use `for` when you know what to go through, and `while` when you only know when to stop. The example shows 3, 2, 1 and `liftoff`.',
      loopWhile,
      '3\n2\n1\nliftoff',
    ),
    explain(
      'break, continue and the loop else',
      '`break` leaves the loop at once. `continue` skips the rest of this run and goes on with the next item. A loop may have an `else` part, which runs only when the loop finished without a `break`. In the example 2 is skipped as even, 3 is shown, 4 is skipped, and at 5 the loop breaks, so the `else` is skipped. The program shows `3` and `after`. Change the 5 to 9 and no break happens, so `5` and `no break` are shown too.',
      loopBreak,
      '3\nafter',
    ),
    explain(
      'enumerate, zip and reversed',
      '`enumerate(items, start=1)` numbers the items as it goes: each run gets a pair, a counter and an item. Two names before `in`, as in `i, ch`, take the pair apart. Use it instead of `for i in range(len(items))`. `zip(first, second)` walks two things side by side and stops when the shorter one runs out, so the `c` of `\'abc\'` has no partner and is dropped; `zip(first, second, strict=True)` (3.10 and later) raises a ValueError instead. `reversed(items)` goes from the last item to the first and leaves `items` alone. The example shows `1 a`, `2 b`, `3 c`, then `a x`, `b y`, then `c`, `b`, `a`.',
      loopPairs,
      '1 a\n2 b\n3 c\na x\nb y\nc\nb\na',
    ),
    explain(
      'The loop name stays after the loop',
      'A name made by a loop is an ordinary name, so after the loop finishes it still holds the last item. This is useful to know and sometimes a trap. The same example shows the usual way to add things up: start `total` at 0 and add to it in each run. After the loop, `total` is 6, which is 1 + 2 + 3, and `k` is still 3, the last number `range(1, 4)` handed over. The program shows `6 3`.',
      loopStays,
      '6 3',
    ),
    watch('Run it and read the five lines: each run adds the next number to `total` and shows both. Change `range(1, 6)` to `range(1, 4)` and predict how many lines appear. Then try `range(5, 0, -1)` and read what changes.'),
    gotcha(
      'The stop number of `range` is never included. `range(1, 5)` gives 1, 2, 3 and 4, so a loop meant to reach 5 must say `range(1, 6)`. This off-by-one slip is the commonest loop mistake. The other common one is a `while` loop whose test never becomes False. When a loop does the wrong number of runs, print the counter inside the loop and read the first and last values.',
      loopStop,
      '1 2 3 4 ',
    ),
    recap(
      'A `for` loop runs its indented body once per item; `range(start, stop, step)` counts and never includes the stop.',
      '`while` repeats while its test is True. `break` leaves, `continue` skips to the next item, and a loop `else` runs only if there was no `break`.',
      '`enumerate` adds a counter, `zip` pairs two things and stops at the shorter. A loop name still holds the last item afterwards.',
    ),
  ],
  'py-functions': [
    guess('What does this program show? Read the last line from the inside out.', L('def double(n):', '    return n * 2', '', 'print(double(4) + double(1))'), ['5', '10', 'double(4) + double(1)'], 1, 'Each call runs the function with its own input: `double(4)` gives back 8 and `double(1)` gives back 2. The sum of the two is 10, and that is what print shows.', '10'),
    explain(
      'def: name a recipe, then call it',
      'A function is a named set of instructions that you can run again and again. `def greet(name):` defines one: `greet` is its name, and `name` is a parameter, a name that receives whatever you hand over. The indented lines are the body. Defining does not run the body. The call `greet(\'Ada\')` does: the value in the brackets, the argument, is attached to `name` and the body runs. The example shows `Hello, Ada` and `Hello, Sam`.',
      fnGreet,
      'Hello, Ada\nHello, Sam',
    ),
    explain(
      'return hands a value back',
      '`return` ends the function and hands a value back to the place that called it, so you can store it or use it in a sum. `square(5)` becomes 25 where it stands. A function with no `return` still hands something back: the special value `None`, "no value". `shout` shows its text with print, but print is not return, so `b` is None. The program shows `HI` first, from inside `shout`, and then `25 None`.',
      fnReturn,
      'HI\n25 None',
    ),
    explain(
      'Defaults and keyword arguments',
      'A parameter can have a default value, written `count=1`; the caller may leave it out. Arguments are matched to parameters by position, or by name: `fee=2` is a keyword argument, and names can come in any order. Parameters with defaults must come after the ones without. The example shows 5 for `total(5)`, 15 for `total(5, 3)`, then 7, and finally 9, where all three arguments are named, so their order does not matter.',
      fnDefaults,
      '5\n15\n7\n9',
    ),
    explain(
      'Several results, and a docstring',
      '`return a // b, a % b` hands back two values at once, packed together as a pair shown in brackets. On the receiving side `q, r = divide(17, 5)` takes the pair apart into two names. The text in triple quotes right under the `def` line is a docstring: a short description of what the function does, and Python keeps it in `divide.__doc__`. The program shows `3 2`, then the pair `(3, 2)`, then the description.',
      fnMulti,
      '3 2\n(3, 2)\nReturn the whole part and the remainder.',
    ),
    explain(
      'A function that calls itself',
      'A function may call itself; this is recursion. It needs a base case, where it stops, and each call must get closer to it. Here `countdown(3)` shows 3 and calls `countdown(2)`, which shows 2 and calls `countdown(1)`, which shows 1 and calls `countdown(0)`. That call meets the base case and shows `go`, so nothing calls again. Without the base case the calls would never stop, and Python ends the program with a RecursionError.',
      fnRecur,
      '3\n2\n1\ngo',
    ),
    explain(
      'A common ending: the main pattern',
      'Many Python files end with the lines in the example. `__name__` is a name Python sets for every file: when the file is run directly it holds the text `\'__main__\'`, so the test is True and `main()` is called. Later you will meet files that other files import, and then the test is False, so nothing runs by accident. For now treat these two lines as the way to say "start here". The program shows `program runs`.',
      fnMain,
      'program runs',
    ),
    watch('Run it: `area(3, 4)` gives 12, `area(5)` uses the default height of 1, and the last call names both arguments in the opposite order. Change `height=1` to `height=10`, run again, and see which of the three lines change.'),
    gotcha(
      'A function runs only when it is called, and a call needs brackets. Writing `hello` alone names the function without running it, and Python raises no error, so nothing is shown and the output is only `end`. The same slip with a `return`: a function that computes a value but has no `return` hands back `None`, so `print(add(2, 3))` would show None instead of 5. If you see None where a number should be, look for the missing `return`.',
      fnForget,
      'end',
    ),
    recap(
      '`def name(parameters):` defines a function, and a call with brackets runs it, attaching the arguments to the parameters.',
      '`return` hands a value back and ends the function; without it the result is `None`. Defaults and keyword arguments let callers leave things out or name them.',
      'Return several values separated by commas and unpack them into several names. A recursive function needs a base case.',
    ),
  ],
  'py-lists-dicts': [
    guess('What does this program show? A list can grow.', L("fruits = ['apple', 'pear']", "fruits.append('fig')", 'print(len(fruits), fruits[-1])'), ['2 pear', '3 fig', '3 apple'], 1, '`append` adds an item at the end, so the list now holds three items and `len` counts 3. Position -1 is the last item, `\'fig\'`.', '3 fig'),
    explain(
      'Lists: many values in order',
      'A list holds several values in order, written in square brackets with commas between them. Positions start at 0 and a negative position counts from the end, just as with text. Unlike text, a list can be changed in place: `scores[1] = 88` replaces one item and `scores.append(60)` adds one at the end. `len` counts the items, and `in` asks whether a value is in the list. A position that does not exist, such as `scores[9]`, is an IndexError. An empty list `[]` counts as false in an `if`. The example shows `70 90 3`, then `[70, 88, 90, 60]`, then `False True`.',
      ldList,
      '70 90 3\n[70, 88, 90, 60]\nFalse True',
    ),
    explain(
      'Going through a list',
      'A `for` loop goes through a list item by item, which is the way to add things up or search. The built-in tools `sum`, `max` and `min` do common jobs in one step. Read `for score in scores:` as "for each score in scores". The example adds the four scores by hand and gets 340, divides by the count to get the average `85.0` (a division always gives a float), and then shows that `sum`, `max` and `min` give 340, 95 and 70 without a loop.',
      ldLoop,
      '340 85.0\n340 95 70',
    ),
    explain(
      'Tuples: a group that does not change',
      'A tuple is like a list but written in round brackets, and it cannot be changed after it is made. It is good for a small fixed group, such as a point with an x and a y. `x, y = point` takes it apart into two names. A tuple with one item needs a trailing comma, `(5,)`, because `(5)` is just the number 5 in brackets. This is also what `return a, b` hands back from a function. The example shows `3 7 2`, then `(5,) <class \'tuple\'>`.',
      ldTuple,
      "3 7 2\n(5,) <class 'tuple'>",
    ),
    explain(
      'Dictionaries: look up by key',
      'A dictionary stores pairs: a key and the value it stands for, in curly brackets, as `\'Ada\': 36`. Look a value up with the key in square brackets. Assigning to a new key adds a pair. A missing key with square brackets is a KeyError, but `.get(key)` gives None instead, and `.get(key, 0)` gives the default you name. `in` asks about keys, and a `for` loop goes through the keys in the order they were added. A key can appear only once: writing it twice keeps the later value. The program shows the lookup, the whole dictionary, `None 0`, `True 3`, and one line for each name.',
      ldDict,
      "36\n{'Ada': 36, 'Sam': 29, 'Zoe': 41}\nNone 0\nTrue 3\nAda 36\nSam 29\nZoe 41",
    ),
    explain(
      'Sets: each value once',
      'A set holds each value once and has no positions, so there is no first item and no `set[0]`. Turning a list into a set drops the repeats, which is a quick way to count different values. `add` puts a value in and `in` asks about it. The order of a set is not something to rely on, so lessons never depend on it. An empty set is written `set()`, because `{}` with nothing inside is an empty dictionary. Empty lists, dictionaries and sets all count as false in an `if`. The program shows `5 3`, `True False`, and the two types.',
      ldSet,
      "5 3\nTrue False\n<class 'dict'> <class 'set'>",
    ),
    watch('Run it: the cart list grows by one item, the dictionary looks up each price by its name, and the loop adds them up: 3 + 2 + 4 is 9. Change a price in the dictionary, add an item to the cart that is not in the dictionary, and read the KeyError at the bottom of the traceback.'),
    gotcha(
      'Two names can point at the same list. `b = a` does not copy the list; it attaches a second name to it, so `b.append(3)` changes what `a` shows too. The program shows `[1, 2, 3] [1, 2, 3]` first. To get a separate list, make a copy: `c = a.copy()`, and then changes to `c` leave `a` alone. The same is true of dictionaries and sets, and of anything that can be changed in place.',
      ldAlias,
      '[1, 2, 3] [1, 2, 3]\n[1, 2, 3] [1, 2, 3, 4]',
    ),
    recap(
      'A list is ordered and can change: positions from 0, `append`, `len`, `in`. A tuple is fixed. `sum`, `max` and `min` work on lists.',
      'A dictionary maps keys to values: `d[key]` raises KeyError when missing, `d.get(key)` does not, and a loop goes through keys in the order added.',
      'A set keeps each value once, with no order. `b = a` attaches a second name to the same list; use `.copy()` for a separate one.',
    ),
  ],
  'py-input': [
    guess('The person running the program types Ada and presses Enter. What does it show?', L("name = input('Name? ')", "print('Hi', name)"), ['Name? Hi Ada', 'Name? Ada', 'Hi Ada'], 0, '`input` shows its prompt without starting a new line and waits for a line of text. The typed Ada (without the Enter) becomes the value, and the next print continues on the same line.', 'Name? Hi Ada', { stdin: 'Ada\n' }),
    explain(
      'input: a line of text from the person',
      '`input(\'City: \')` shows its prompt, waits for a line, and hands back what was typed, without the final Enter. The result is always text, even when the person types digits, so `len(city)` counts characters. In this app the lines to read go in the input box under the code, one line per Enter, before you press Run; the box is filled for you here with `Oslo`. The prompt stays on the same line as the next print: the output is `City: You live in Oslo`, then `4`.',
      inCity,
      { stdin: 'Oslo\n', output: 'City: You live in Oslo\n4' },
    ),
    explain(
      'From text to numbers',
      'To calculate with typed digits, convert the text: `int(text)` makes a whole number and `float(text)` a decimal. Wrap them around `input(...)` in one step. In the example the input box holds `3` and `4.5`, so the sum is 7.5, a float. The conversions also work on plain text in the code: `int(\'42\') + 1` is 43. The prompts of the two `input` calls run together because neither ends in a new line, so the first line is `First: Second: 7.5`.',
      inNumbers,
      { stdin: '3\n4.5\n', output: 'First: Second: 7.5\n43 5.0' },
    ),
    explainErr(
      'When the text is not a number',
      'If the text cannot be converted, Python stops with a ValueError. Here the input box holds `ten`. The prompt `Age: ` was already shown, so it stays in the output panel. The last line of the traceback names the kind of error, ValueError, and quotes the text it could not read. The program does not carry on with the next line. Later lessons show how to catch the error and ask again; for now the cure is to type valid input.',
      inBad,
      'ValueError',
      "invalid literal for int()",
      'Age: ',
      { stdin: 'ten\n' },
    ),
    explain(
      'Many lines: sys.stdin',
      'To read all the lines that were given, use `sys.stdin`, which is the input seen as a file. A `for` loop over it gives one line at a time, and each line still ends with a new line character; `int` ignores that, and `.strip()` removes it from text. `sys.stdin.read()` instead gives all of the input as one text. With `5`, `10` and `20` in the input box, the program adds 35. When there are no more lines the loop simply ends.',
      inLines,
      { stdin: '5\n10\n20\n', output: 'total 35' },
    ),
    explain(
      'Reading a file',
      'A file is read the same way. `open(name)` opens a file for reading, `open(name, \'w\')` creates one for writing, and `encoding=\'utf-8\'` says how the text is stored; always name it. The `with` line closes the file at the end of its indented block. A file loops line by line, like `sys.stdin`. In this app files exist only while the program runs, so the example writes `notes.txt` first and then reads it back, showing `first` and `second`.',
      inFile,
      'first\nsecond',
    ),
    watch('Run it: the program writes three lines to a file, opens the file again and adds one number per line, so the output is `sum: 60`. Change a number that is written and predict the sum first. Then replace `int(line)` with `line` and read the error panel: it is a TypeError, because 0 and text cannot be added.'),
    gotcha(
      'If a program asks for input and none is left, `input` stops with an EOFError, which means the end of the input was reached. This happens when the input box is empty or has fewer lines than the program asks for. The prompt was already shown, so `Name? ` stays in the output panel. If you see EOFError, count how many `input` calls the program makes and give it that many lines.',
      inEof,
      { stdin: '', error: 'EOFError', output: 'Name? ' },
    ),
    recap(
      '`input(prompt)` shows the prompt, waits for a line and hands back text without the Enter. Convert with `int()` or `float()`.',
      'Text that is not a number raises ValueError; asking for input when none is left raises EOFError.',
      '`for line in sys.stdin` and `for line in open_file` go line by line; use `.strip()` to drop the new line, and `with open(name, encoding=\'utf-8\')` to read a file.',
    ),
  ],
};
