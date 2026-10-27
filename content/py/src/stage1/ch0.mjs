// Python Chapter 0 · First steps: the checks (WP-PY-01). predict_output keys are filled by the build from a real Pyodide run
// (src/keys.json); mcq / multi_select / short_answer keys are tied to run programs wherever the runner can show them.
import { L, po, mcq, multi, sa, fb, fix } from '../lib.mjs';
import { runSnippet, varSnippet, strSnippet, condSnippet, loopSnippet, fnSnippet, ldSnippet, inSnippet } from '../steps/ch0.mjs';

export default [
  // ------------------------------------------------------------ py-run
  {
    concept: 'py-run',
    lesson: {
      mentalModel:
        'Python reads the file from the top and carries out one line at a time; there is no build step. A SyntaxError means the file is not written correctly, so nothing runs and nothing is shown. An error found while running stops the program at that line: the lines before it have already shown their output, and the traceback names the line and ends with the kind of error. print writes to stdout, error reports go to stderr, and the exit code is 0 for success, 1 for an uncaught error, or the number given to sys.exit.',
      snippet: runSnippet,
      gotcha: 'An empty output panel can mean the file has a SyntaxError and nothing ran, not that the program showed nothing. Read the error panel first, then the output, then the exit code.',
    },
    questions: [
      po('a', 1, 'This program has four print calls. What does it show?', L("print('Red', end=' ')", "print('Green')", "print('Blue', 'Cyan', sep='+')", "print('Done', end='')"), ['Only end and sep change the spacing; a plain print ends the line.']),
      mcq(
        'b',
        1,
        'Which of these stops a Python program before it shows anything at all?',
        ['A ZeroDivisionError on line 5', 'A SyntaxError on line 5', 'A message printed to stderr on line 1', 'sys.exit(1) on the last line'],
        1,
        ['Which problem does Python find before running line 1?'],
        {
          checks: [
            { code: L("print('one')", "print('two')", 'print(1 +', "print('four')"), error: { type: 'SyntaxError' } },
            { code: L("print('one')", "print('two')", 'print(1 / 0)'), output: 'one\ntwo', error: 'ZeroDivisionError' },
          ],
        },
      ),
      fix(
        'c',
        2,
        'Python reports `SyntaxError: \'(\' was never closed` for line 2 and shows nothing. Which line must change? Repair it so the program shows `sum is`, `9` and `done`.',
        L("print('sum is')", 'print(4 + 5', "print('done')"),
        [2],
        { line: 2, text: 'print(4 + 5)' },
        'sum is\n9\ndone',
        ['The error names the line where the bracket was opened.'],
      ),
      sa(
        'd',
        2,
        'What exit code does the runner show for this program?\n```python\nimport sys\nprint(\'problems found: 2\')\nsys.exit(2)\n```',
        ['2'],
        'number',
        ['The exit code is the number given to sys.exit.'],
        { checks: [{ code: L('import sys', "print('problems found: 2')", 'sys.exit(2)'), exit: 2, output: 'problems found: 2' }] },
      ),
      mcq(
        'e',
        3,
        'A learner runs four programs. In which case did the program start running and then stop at an error?',
        ['The error panel shows a SyntaxError and the output panel is empty', 'The output panel is empty and the exit code is 0', 'The output panel shows two lines, then a traceback ending ZeroDivisionError', 'The output panel shows three lines and the exit code is 0'],
        2,
        ['A SyntaxError is found before any line runs. A traceback means some lines ran.'],
        {
          checks: [
            { code: L("print('a')", "print('b')", 'print(5 % 0)'), output: 'a\nb', error: 'ZeroDivisionError' },
            { code: L("print('a')", 'print(('), error: { type: 'SyntaxError' } },
          ],
        },
      ),
      fix(
        'f',
        3,
        'This program is written in the Python 2 style. Python 3 reports `SyntaxError: Missing parentheses in call to \'print\'` and shows nothing. Which line must change? Repair it so the program shows `Items`, `apples: 3` and `Done`.',
        L("print('Items')", "print 'apples: 3'", "print('Done')"),
        [2],
        { line: 2, text: "print('apples: 3')" },
        'Items\napples: 3\nDone',
        ['In Python 3, print is a tool that always needs brackets.'],
      ),
      po('g', 3, 'What does this program show? Count the new lines carefully, including the blank one.', L("print('Mon', 'Tue', sep=', ')", "print('x', end='\\n\\n')", "print('y', end=' ')", "print('z')", "print(1 + 2, 1 * 2, sep=' | ')"), ['\\n is one new line; a plain print adds one more.']),
    ],
  },
  // ------------------------------------------------------------ py-variables
  {
    concept: 'py-variables',
    lesson: {
      mentalModel:
        'A variable is a name attached to a value, and the right side of = is worked out before the name is attached. Every value has a type (int, float, str); the type belongs to the value, so a name can later be attached to another type. / always gives a float, // rounds down, % is the remainder that goes with //, and ** is the power. int() cuts decimals towards zero and round() goes half to even. Whole numbers have no size limit, floats are inexact.',
      snippet: varSnippet,
      gotcha: 'Text and numbers do not mix with +: \'5\' + 5 is a TypeError. Convert with int() or str() on purpose. And never compare floats with ==: 0.1 + 0.2 is not 0.3.',
    },
    questions: [
      po('a', 1, 'What does this program show?', L('a = 7', 'b = 2', 'print(a // b, a % b, a / b)', 'a = a + b', 'print(a)'), ['// keeps the whole part, % the remainder, / always gives a float.']),
      mcq(
        'b',
        1,
        'A program runs `x = 4` and then `x = \'four\'`. What happens?',
        ['A TypeError, because x was a number', 'x keeps 4 and ignores the second line', 'x now refers to the text, and the program runs', 'A SyntaxError, because the type was declared'],
        2,
        ['Does Python attach a type to the name or to the value?'],
        { checks: [{ code: L('x = 4', "x = 'four'", 'print(x, type(x))'), output: "four <class 'str'>" }] },
      ),
      fix(
        'c',
        2,
        'This program should show the average of 7 and 4, which is 5.5, but it shows 5. Which line is wrong?',
        L('a = 7', 'b = 4', 'avg = (a + b) // 2', 'print(avg)'),
        [3],
        { line: 3, text: 'avg = (a + b) / 2' },
        '5.5',
        ['One of the two division symbols keeps only the whole part.'],
      ),
      sa(
        'd',
        2,
        'What does `print(round(5 / 2))` show? Remember that round goes to the even neighbour when the value is exactly halfway.',
        ['2'],
        'number',
        ['5 / 2 is 2.5, exactly between 2 and 3.'],
        { checks: [{ code: 'print(round(5 / 2))', output: '2' }] },
      ),
      po('e', 3, 'Floats and whole numbers behave differently. What does this program show?', L('import math', 'x = 0.1 + 0.2', 'print(x == 0.3, math.isclose(x, 0.3))', 'print(2 ** 64, type(2 ** 64))'), ['Floats are stored in binary, whole numbers are exact.']),
      po('f', 3, 'What does this program show? Follow each name separately.', L('n = 10', 'm = n', 'n = n + 5', 'm = m * 2', 'print(n, m)', 'n = n / 3', 'print(n)'), ['After m = n, the two names are separate: changing one does not change the other.']),
    ],
  },
  // ------------------------------------------------------------ py-strings-intro
  {
    concept: 'py-strings-intro',
    lesson: {
      mentalModel:
        'A string is text in quotes. Characters have positions counted from 0 (negative counts from the end), a slice stops before its end, + joins, * repeats, len counts and in looks inside. A backslash starts an escape and r in front keeps backslashes. A string never changes in place: methods and slices give back new strings. An f-string fills braces with values.',
      snippet: strSnippet,
      gotcha: 'Calling a string method does not change the name: word.upper() leaves word as it was. Keep the new string with word = word.upper(). And word[0] = \'b\' is a TypeError.',
    },
    questions: [
      po('a', 1, 'Positions count from zero and a slice stops before its end. What does this program show?', L("s = 'banana'", 'print(len(s), s[1], s[-2])', 'print(s[:2] + s[4:])'), ['s[:2] is the first two characters; s[4:] is everything from position 4.']),
      mcq(
        'b',
        1,
        'Which of these lines stops with an error?',
        ["print('ab' * 3)", "print('ab' + 'cd')", "print(len('ab'))", "print('ab' + 3)"],
        3,
        ['Which line joins text with something that is not text?'],
        { checks: [{ code: "print('ab' * 3)", output: 'ababab' }, { code: "print('ab' + 3)", error: 'TypeError' }, { code: "print(len('ab'))", output: '2' }] },
      ),
      fix(
        'c',
        2,
        'This program should show `Hello, Sam!` but shows `Hello, {name}!` with the braces. Which line is wrong?',
        L("name = 'Sam'", "print('Hello, {name}!')"),
        [2],
        { line: 2, text: "print(f'Hello, {name}!')" },
        'Hello, Sam!',
        ['What must stand in front of the opening quote for braces to be filled in?'],
      ),
      sa(
        'd',
        2,
        'What does `print(len(\'Hi\\nthere\'))` show? Remember what the backslash-n stands for.',
        ['8'],
        'number',
        ['Count Hi, then the new line, then there. The escape counts as one character.'],
        { checks: [{ code: "print(len('Hi\\nthere'))", output: '8' }] },
      ),
      fb('e', 3, 'Fill the blanks so the program shows `n` on the first line and `tho` on the second.', L("word = 'Python'", 'print(word[___])', 'print(word[___:___])'), [['-1', '5'], ['2'], ['5', '-1']], 'n\ntho', ['The last character can be reached from the front or from the back.']),
      po('f', 3, 'Methods give back new strings. What does this program show?', L("text = ' Rain  '", 'clean = text.strip().lower()', 'print(len(text), len(clean))', "print(f'[{clean}] x2 = [{clean * 2}]')"), ['len(text) counts the spaces too.']),
    ],
  },
  // ------------------------------------------------------------ py-conditionals
  {
    concept: 'py-conditionals',
    lesson: {
      mentalModel:
        'A comparison answers True or False (== asks, = stores). if, elif and else end in colons and the indented lines under them are the body: indentation is the structure. Only the first branch whose test is True runs. and, or and not combine tests, and and/or give back one of their operands. 0, 0.0, empty text and None count as false; almost everything else counts as true. Test for None with is None.',
      snippet: condSnippet,
      gotcha: 'if x = 5: is a SyntaxError: use == to compare. Lines inside a block must be indented the same amount; a missing or extra indent is an IndentationError.',
    },
    questions: [
      po('a', 1, 'Only indented lines belong to the branch above them. What does this program show?', L('n = 12', 'if n > 10:', "    print('big')", 'if n > 20:', "    print('huge')", 'else:', "    print('not huge')", "print('end')"), ['There are two separate if statements.']),
      mcq(
        'b',
        1,
        'Which of these values counts as false when Python tests it in an if?',
        ['0', "'0'", "'False'", '-1'],
        0,
        ['Only a few values count as false: zero numbers, empty text and None.'],
        { checks: [{ code: "print(bool(0), bool('0'), bool('False'), bool(-1))", output: 'False True True True' }] },
      ),
      fix(
        'c',
        2,
        'The shop is open from hour 8 to hour 17, so at 22 this program should show `closed`, but it shows `open`. Which line is wrong?',
        L('hour = 22', 'if hour > 8 or hour < 18:', "    print('open')", 'else:', "    print('closed')"),
        [2],
        { line: 2, text: 'if hour > 8 and hour < 18:' },
        'closed',
        ['Both tests must be true at the same time.'],
      ),
      sa(
        'd',
        2,
        'What does `print(\'\' or 0 or \'last\')` show?',
        ['last'],
        'text',
        ['or gives back the first value that counts as true, or the last value if none does.'],
        { checks: [{ code: "print('' or 0 or 'last')", output: 'last' }] },
      ),
      mcq(
        'e',
        3,
        'The name x holds 5. Which of these conditions is True?',
        ['3 < x < 5', 'x != 5', 'not (x > 2 and x < 9)', '0 < x <= 5'],
        3,
        ['A chained comparison asks both questions at once.'],
        { checks: [{ code: L('x = 5', 'print(3 < x < 5, x != 5, not (x > 2 and x < 9), 0 < x <= 5)'), output: 'False False False True' }] },
      ),
      po('f', 3, 'and and or give back one of their values. What does this program show?', L('a = 0', "b = 'x'", 'c = None', 'print(a or b, b and a, c or b)', 'print(c is None, not c, a == c)', "print('yes' if a else 'no')"), ['x and y gives y only when x counts as true.']),
    ],
  },
  // ------------------------------------------------------------ py-loops
  {
    concept: 'py-loops',
    lesson: {
      mentalModel:
        'A for loop runs its indented body once per item and attaches the loop name to each item in turn. range(start, stop, step) counts and never includes the stop. A while loop repeats while its test is True, so its body must change something. break leaves the loop, continue skips to the next item, and a loop else runs only when there was no break. enumerate adds a counter and zip pairs two things, stopping at the shorter. The loop name keeps its last value afterwards.',
      snippet: loopSnippet,
      gotcha: 'range stops before its stop number: range(1, 5) ends at 4. Write range(1, 6) to include 5. A while loop whose test never turns False never ends.',
    },
    questions: [
      po('a', 1, 'The body runs once per number from range. What does this program show?', L('for n in range(1, 4):', '    print(n * n)', "print('done')"), ['The last line is not indented, so it runs once, after the loop.']),
      mcq(
        'b',
        1,
        'Which loop header counts 0, 2, 4?',
        ['for n in range(4):', 'for n in range(0, 5, 2):', 'for n in range(2, 5):', 'for n in range(0, 4, 2):'],
        1,
        ['The stop number is never included.'],
        { checks: [{ code: 'print(*range(0, 5, 2))', output: '0 2 4' }, { code: 'print(*range(0, 4, 2))', output: '0 2' }] },
      ),
      fix(
        'c',
        2,
        'This program should add the numbers 1 to 10 and show 55, but it shows 45. Which line is wrong?',
        L('total = 0', 'for n in range(1, 10):', '    total = total + n', 'print(total)'),
        [2],
        { line: 2, text: 'for n in range(1, 11):' },
        '55',
        ['Does range include its stop number?'],
      ),
      sa(
        'd',
        2,
        'How many lines does this program show?\n```python\nfor n in range(10):\n    if n % 3 != 0:\n        continue\n    print(n)\n```',
        ['4'],
        'number',
        ['Which values of n from 0 to 9 are multiples of 3?'],
        { checks: [{ code: L('for n in range(10):', '    if n % 3 != 0:', '        continue', '    print(n)'), output: '0\n3\n6\n9' }, { code: L('count = 0', 'for n in range(10):', '    if n % 3 == 0:', '        count = count + 1', 'print(count)'), output: '4' }] },
      ),
      po('e', 3, 'The else of a loop runs only when there was no break. What does this program show?', L('for n in range(2, 6):', '    if n * n > 10:', "        print('big at', n)", '        break', 'else:', "    print('none big')", 'for n in range(1, 3):', '    print(n)', 'else:', "    print('finished')"), ['Check each loop separately: did it reach a break?']),
      fb('f', 3, 'Fill the blanks so the program shows 10, 8, 6, 4 and 2, one number per line.', L('for n in range(___, ___, ___):', '    print(n)'), [['10'], ['0', '1'], ['-2']], '10\n8\n6\n4\n2', ['To count down, the step is negative.']),
      po('g', 4, 'A loop name keeps its last value. What does this program show?', L('total = 0', "for i, ch in enumerate('abcd'):", "    if ch == 'c':", '        break', '    total = total + i', 'print(total, i, ch)'), ['The break happens before total changes in that run.']),
    ],
  },
  // ------------------------------------------------------------ py-functions
  {
    concept: 'py-functions',
    lesson: {
      mentalModel:
        'def defines a function and does not run it; a call with brackets runs it and attaches the arguments to the parameters. return hands a value back and ends the function; without return the call gives None. Parameters may have defaults, and arguments can be given by position or by keyword. Returning a, b hands back a pair that can be unpacked. A recursive function needs a base case.',
      snippet: fnSnippet,
      gotcha: 'hello alone does not call the function: the brackets do. And print is not return: a function that only prints hands back None.',
    },
    questions: [
      po('a', 1, 'Each call runs the function again with its own input. What does this program show?', L('def triple(n):', '    return n * 3', '', 'print(triple(2), triple(triple(2)))'), ['Work out triple(2) first, then use its result.']),
      mcq(
        'b',
        1,
        'What does a function without any return statement hand back to its caller?',
        ['None', '0', 'An empty string', 'The last value it printed'],
        0,
        ['Think of "no value".'],
        { checks: [{ code: L('def f():', "    print('x')", '', 'print(f())'), output: 'x\nNone' }] },
      ),
      fix(
        'c',
        2,
        'This program should show the average, 7.0, but it shows `None`. Which line is wrong?',
        L('def average(a, b):', '    total = a + b', '    total / 2', '', 'print(average(4, 10))'),
        [3],
        { line: 3, text: '    return total / 2' },
        '7.0',
        ['The division is worked out, but what happens to the result?'],
      ),
      sa(
        'd',
        2,
        'What value does the call `f(3)` hand back?\n```python\ndef f(n):\n    if n > 5:\n        return \'big\'\n    print(\'small\')\n```',
        ['None'],
        'text',
        ['Which branch runs for 3, and does it reach a return?'],
        { checks: [{ code: L('def f(n):', '    if n > 5:', "        return 'big'", "    print('small')", '', 'print(f(3))'), output: 'small\nNone' }] },
      ),
      po('e', 3, 'Arguments can be matched by position or by name. What does this program show?', L("def pack(item, qty=1, note=''):", "    return f'{qty} x {item}{note}'", '', "print(pack('pen'))", "print(pack('pen', 3))", "print(pack('pen', note='!', qty=2))"), ['Parameters that are not given use their default.']),
      fb('f', 3, 'Fill the blanks so the function hands back the smaller number first, and the program shows `4 9`.', L('def minmax(a, b):', '    low = a if a < b else b', '    high = b if a < b else a', '    return ___, ___', '', 'lo, hi = minmax(9, 4)', 'print(lo, hi)'), [['low'], ['high']], '4 9', ['Two values returned together come back as a pair.']),
      po('g', 4, 'A function can call itself. What does this program show?', L('def total(n):', '    if n == 0:', '        return 0', '    return n + total(n - 1)', '', 'print(total(4), total(0))'), ['total(4) is 4 + total(3), and so on down to the base case.']),
    ],
  },
  // ------------------------------------------------------------ py-lists-dicts
  {
    concept: 'py-lists-dicts',
    lesson: {
      mentalModel:
        'A list is an ordered group written in square brackets; positions start at 0, it can change in place (append, assignment to a position), and len and in work on it. A tuple is a fixed group. A dictionary maps keys to values: d[key] raises KeyError when the key is missing, d.get(key) gives None, and a loop goes through the keys in the order they were added. A set keeps each value once and has no order. Assignment never copies: two names can refer to the same list.',
      snippet: ldSnippet,
      gotcha: 'b = a does not copy a list: both names refer to it, so a change through one shows through the other. Use a.copy() for a separate list.',
    },
    questions: [
      po('a', 1, 'A list can grow and in asks about its items. What does this program show?', L('nums = [4, 8, 15]', 'nums.append(16)', 'print(len(nums), nums[0], nums[-1])', 'print(8 in nums, 9 in nums)'), ['append adds at the end, so the length changes too.']),
      mcq(
        'b',
        1,
        'A dictionary holds only the key \'Ada\'. What does ages[\'Max\'] do?',
        ['It gives None', 'It raises a KeyError', 'It gives 0', 'It adds the key Max'],
        1,
        ['What is the difference between square brackets and .get?'],
        { checks: [{ code: "ages = {'Ada': 36}\nprint(ages['Max'])", error: 'KeyError' }, { code: "ages = {'Ada': 36}\nprint(ages.get('Max'))", output: 'None' }] },
      ),
      fix(
        'c',
        2,
        'This program should add \'jam\' to the cart and show all three items, but it stops with an IndexError. Which line is wrong?',
        L("cart = ['tea', 'milk']", "cart[2] = 'jam'", 'print(cart)'),
        [2],
        { line: 2, text: "cart.append('jam')" },
        "['tea', 'milk', 'jam']",
        ['A list has no position 2 yet. Which method adds at the end?'],
      ),
      sa(
        'd',
        2,
        'How many pairs does the dictionary hold? `print(len({\'a\': 1, \'b\': 2, \'a\': 3}))`',
        ['2'],
        'number',
        ['A key can appear only once. What happens to the later pair?'],
        { checks: [{ code: "print(len({'a': 1, 'b': 2, 'a': 3}))", output: '2' }] },
      ),
      mcq(
        'e',
        3,
        'A program runs `scores = [5, 6]`, then `best = scores`, then `scores.append(7)`. What does `print(best)` show?',
        ['[5, 6]', '[7]', '[5, 6, 7]', 'An error, because best was made before the append'],
        2,
        ['Did `best = scores` make a copy?'],
        { checks: [{ code: L('scores = [5, 6]', 'best = scores', 'scores.append(7)', 'print(best)'), output: '[5, 6, 7]' }] },
      ),
      po('f', 3, 'A dictionary is read in the order its keys were added. What does this program show?', L("stock = {'pen': 3, 'ink': 0}", "stock['cap'] = 5", "stock['pen'] = stock['pen'] + 2", 'for item in stock:', '    print(item, stock[item])', "print(stock.get('box', -1), len(stock))"), ['Assigning to an existing key replaces its value; a new key goes at the end.']),
      po('g', 4, 'Tuples can be taken apart in a for loop. What does this program show?', L("pairs = [(1, 'a'), (2, 'b'), (1, 'c')]", 'last = {}', 'for num, letter in pairs:', '    last[num] = letter', 'print(len(last), len(pairs))', 'first, second = pairs[0]', 'print(last[1], first, second)'), ['A key can appear once: the later letter for key 1 replaces the earlier one.']),
    ],
  },
  // ------------------------------------------------------------ py-input
  {
    concept: 'py-input',
    lesson: {
      mentalModel:
        'input(prompt) shows the prompt, waits for a line and hands back text without the final Enter; it is always text, so convert with int() or float(). Text that is not a number raises ValueError, and asking for input when none is left raises EOFError. sys.stdin is the input seen as a file: a for loop over it, or over an opened file, goes line by line, and each line still ends with a new line until it is stripped. open(name, encoding=\'utf-8\') reads a file; with closes it.',
      snippet: inSnippet,
      gotcha: 'input always gives text: "3" + "4" is "34", not 7. Convert with int() before calculating. And an empty input box gives an EOFError.',
    },
    questions: [
      po('a', 1, 'A line read from input still ends with a new line unless it is stripped. What does this program show?', L("line = '42\\n'", 'print(len(line), len(line.strip()))', 'print(int(line) + 1)', "print(line.strip() + '1')"), ['The new line counts as one character; int ignores it.']),
      mcq(
        'b',
        1,
        'The person types 7 and presses Enter. What type is x after `x = input()`?',
        ['int', 'float', 'None', 'str'],
        3,
        ['What does input always hand back?'],
        { checks: [{ code: 'x = input()\nprint(type(x))', stdin: '7\n', output: "<class 'str'>" }] },
      ),
      fix(
        'c',
        2,
        'The input is the two lines 3 and 4. This program should show `7` after the prompts, but it shows `34`. Which line is wrong?',
        L("a = input('First: ')", "b = input('Second: ')", 'print(a + b)'),
        [3],
        { line: 3, text: 'print(int(a) + int(b))' },
        { stdin: '3\n4\n', output: 'First: Second: 7' },
        ['Adding two pieces of text joins them.'],
        { stdin: '3\n4\n' },
      ),
      sa(
        'd',
        2,
        'A program runs `n = int(input())` and the person types abc. Which kind of error stops it? Give the error type.',
        ['ValueError'],
        'text',
        ['The text cannot be turned into a whole number.'],
        { checks: [{ code: 'n = int(input())', stdin: 'abc\n', error: 'ValueError' }, { code: 'print(ValueError.__name__)', output: 'ValueError' }] },
      ),
      fb('e', 3, 'The input is the two lines 5 and 7. Fill the blank so the program shows `12`.', L('import sys', 'total = 0', 'for line in sys.stdin:', '    total = total + ___(line)', 'print(total)'), [['int']], { stdin: '5\n7\n', output: '12' }, ['Each line is text. Which conversion makes a whole number?']),
      po('f', 3, 'A program can write a file and read it back. What does this program show?', L("with open('data.txt', 'w', encoding='utf-8') as f:", "    f.write('3\\n4\\n5\\n')", 'total = 0', "with open('data.txt', encoding='utf-8') as f:", '    for line in f:', '        total = total + int(line)', 'print(total)'), ['The file holds three lines.']),
    ],
  },
];
