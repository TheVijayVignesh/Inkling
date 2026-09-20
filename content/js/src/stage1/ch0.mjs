// Chapter 0 · First steps (M10): JavaScript for someone who has never written it. Lessons are in the step format
// (guess, explain, watch, gotcha, recap); every guess, code sample and check is verified by build-stage1.mjs.
import theory from '../ch0-theory.mjs';
import rewrites from '../ch0-rewrites.mjs';
import { withTheory } from '../../../tools/theory.mjs';

const L = (...lines) => lines.join('\n');
const fence = (code) => '```js\n' + code + '\n```';
const out = (code, output) => ({ checks: [{ code, output }] });

// ---- js-run
const runSnippet = L(
  "console.log('Hello!');",
  'console.log(2 + 3);',
  "// console.log('skipped');",
  "console.log('2 + 3');",
  "console.log('Total:', 4 * 10);",
);
const runB = L("console.log('one');", "// console.log('two');", "console.log('three'); // console.log('four');");
const runC = L("console.log('Total:', 3 ___ 4);");
const runD = L("console.log('Adding two numbers');", "console.log('15 + 27');", "console.log('Done');");
const runE = L("console.log('Start');", 'console.log(10 + 5);', "consle.log('Done');");
const runF = L('console.log(typeof 9);', "console.log(typeof '9');", 'console.log(typeof true);');

// ---- js-variables
const varSnippet = L(
  "const city = 'Lima';",
  'let visits = 1;',
  'console.log(city, visits);',
  'visits = visits + 1;',
  'console.log(city, visits);',
  'visits = 10;',
  'console.log(visits);',
);
const varB = L('let total = 0;', 'const tax = 2;', 'total = total + 5;', 'tax = tax + 1;', 'console.log(total);');
const varC = L('let a = 3;', 'let b = a;', 'a = 10;', 'console.log(a, b);');
const varF = L('let score = 5;', 'let score = score + 1;', 'console.log(score);');
const varD = [
  'let x = 4; x = x * 2; console.log(x);',
  'const x = 4; console.log(x + x);',
  'let x = 8; x = 4; console.log(x);',
  'let x = 3; let y = x + 5; console.log(y);',
  'const x = 2; console.log(x * x);',
];

// ---- js-operators
const opSnippet = L(
  'const apples = 7;',
  'const people = 2;',
  'console.log(apples / people);',
  'console.log(apples % people);',
  'console.log(2 + 3 * 4);',
  'console.log((2 + 3) * 4);',
  "console.log('Hi, ' + 'Ada');",
);
const opB = L("const price = '5';", 'console.log(price + 1);', 'console.log(Number(price) + 1);');
const opD = L(
  'const minutes = 135;',
  'const rest = minutes ___ 60;',
  'const hours = (minutes - rest) / 60;',
  "console.log(hours, 'h', rest, 'min');",
);
const opE = L('let stock = 20;', 'stock -= 5;', 'stock /= 3;', 'stock++;', 'console.log(stock);');
const opG = L('let next = 7;', "const code = 'T' + next++;", 'console.log(code, next);');

// ---- js-booleans
const boolSnippet = L(
  'const age = 17;',
  'const hasTicket = true;',
  'console.log(age >= 18);',
  'console.log(age >= 18 || hasTicket);',
  'console.log(age >= 18 && hasTicket);',
  'console.log(!hasTicket);',
  "console.log(Boolean(''), Boolean('no'));",
);
const boolC = L(
  'const items = 0;',
  "const name = 'Sam';",
  "console.log(items > 0 && name !== '');",
  "console.log(items === 0 || name === '');",
  'console.log(!(items === 0));',
);

const boolE = L("console.log(0 || 'guest');", "console.log('Ada' && 'ok');", "console.log(null && 'never');", "console.log('' || null);");
const boolG = L('const left = 3;', "const label = left > 5 && 'plenty';", 'console.log(label);', 'console.log(!!label, !!left);');

// ---- js-conditionals
const ifSnippet = L(
  'const temperature = 12;',
  'if (temperature > 25) {',
  "  console.log('Shorts');",
  '} else if (temperature > 10) {',
  "  console.log('Jacket');",
  '} else {',
  "  console.log('Coat');",
  '}',
  "console.log('Ready');",
);
const ifB = L('const stock = 0;', 'if (stock) {', "  console.log('In stock');", '} else {', "  console.log('Sold out');", '}');
const ifC = L(
  'const age = 15;',
  'if (age < 13) {',
  "  console.log('Child');",
  '} else if (age > 19) {',
  "  console.log('Teen');",
  '} else {',
  "  console.log('Adult');",
  '}',
);
const ifD = L(
  "const size = 'M';",
  'switch (size) {',
  "  case 'S':",
  "    console.log('small');",
  "  case 'M':",
  "    console.log('medium');",
  "  case 'L':",
  "    console.log('large');",
  '    break;',
  '  default:',
  "    console.log('unknown');",
  '}',
);

const ifE = L('const temp = -5;', "console.log(temp ? 'warm' : 'freezing');", "console.log(temp > 0 ? 'warm' : 'freezing');");
const ifG = L(
  "const day = 'thu';",
  'switch (day) {',
  "  case 'tue':",
  '  ___:',
  "    console.log('Class');",
  '    break;',
  '  default:',
  "    console.log('Free');",
  '}',
);

// ---- js-loops
const loopSnippet = L(
  'for (let i = 0; i < 3; i++) {',
  "  console.log('round', i);",
  '}',
  "const fruits = ['fig', 'kiwi'];",
  'for (const fruit of fruits) {',
  '  console.log(fruit);',
  '}',
  'let n = 1;',
  'while (n < 20) {',
  '  n = n * 3;',
  '}',
  'console.log(n);',
);
const loopB = L('for (let i = 5; i > 0; ___) {', '  console.log(i);', '}');
const loopC = L('let count = 0;', 'for (let i = 0; i <= 10; i += 5) {', '  count = count + 1;', '}', 'console.log(count);');
const loopD = L('const nums = [3, 8, 2, 9];', 'for (const x of nums) {', '  if (x > 5) {', '    break;', '  }', '  console.log(x);', '}');

const loopE = L(
  'const nums = [4, 12, 7, 15];',
  'let sum = 0;',
  'for (const x of nums) {',
  '  if (x <= 6) {',
  '    continue;',
  '  }',
  '  sum = sum + x;',
  '}',
  'console.log(sum);',
);
const loopF = L('let fuel = 0;', 'do {', '  fuel = fuel + 5;', "  console.log('fuel', fuel);", '} while (fuel < 0);', "console.log('done');");
const loopG = L('let a = 1;', 'let b = 1;', 'while (b < 30) {', '  const next = a + b;', '  a = b;', '  b = next;', '}', 'console.log(a, b);');

// ---- js-function-basics
const fnSnippet = L(
  'function area(width, height) {',
  '  return width * height;',
  '}',
  'function shout(word) {',
  "  console.log(word + '!');",
  '}',
  'const room = area(3, 4);',
  'console.log(room);',
  'console.log(area(2, 5) + 1);',
  "const result = shout('hey');",
  'console.log(result);',
);
const fnB = L('function tax(amount) {', '  return amount * 0.5;', '}', 'const price = 40;', 'console.log(price + tax(price));');
const fnC = L('function square(n) {', '  console.log(n * n);', '}', 'const result = square(5);', 'console.log(result);');
const fnD = L(
  'function check(n) {',
  '  if (n > 10) {',
  "    return 'big';",
  '  }',
  "  return 'small';",
  "  return 'never';",
  '}',
  'console.log(check(10), check(11));',
);

const fnE = L(
  'function label(score) {',
  '  if (!score) {',
  "    return 'none';",
  '  }',
  "  return 'score ' + score;",
  '}',
  'console.log(label(0), label(7));',
);
const fnF = L('function show(label, value) {', '  console.log(label, value);', '}', "show('size', 9);", "show('colour');");
const fnG = L(
  'function double(n) {',
  '  const result = n * 2;',
  '  return result;',
  '}',
  'const answer = double(4);',
  'console.log(answer);',
  'console.log(result);',
);

// ---- js-collection-basics
const colSnippet = L(
  "const colors = ['red', 'green'];",
  "colors.push('blue');",
  'console.log(colors[0], colors.length);',
  "const pet = { name: 'Rex', legs: 4 };",
  'pet.legs = 3;',
  "pet.owner = 'Sam';",
  "console.log(pet.name, pet['legs']);",
  'console.log(pet);',
);
const colC = L("const trip = { from: 'Porto', to: 'Lisbon' };", 'console.log(trip.___);');
const colD = L(
  'const cart = [];',
  "cart.push('pen');",
  "cart.push('ink');",
  'const order = { items: cart, paid: false };',
  'order.paid = true;',
  'console.log(order.items.length, order.paid, order.total);',
);

const colE = L('const hero = { hp: 10 };', 'hero.hp = 7;', 'hero = { hp: 99 };', 'console.log(hero.hp);');
const colF = L(
  'const crew = [',
  "  { name: 'Ann', age: 30 },",
  "  { name: 'Bo', age: 25 },",
  '];',
  'for (const person of crew) {',
  '  console.log(person.name, person.age + 1);',
  '}',
  'console.log(crew[1]);',
);
const colG = L(
  'const stock = { apples: 4, pears: 0 };',
  "const kind = 'pears';",
  'stock[kind] = stock[kind] + 6;',
  'const list = [stock.apples, stock.pears];',
  'list.pop();',
  'console.log(list, stock);',
);

const entries = [
  {
    concept: 'js-run',
    lesson: {
      mentalModel:
        "A JavaScript program is a list of statements that run from top to bottom, one at a time. `console.log(...)` prints whatever you give it on its own line, so it is the simplest way to see what your code is doing. Text goes in quotes; numbers and calculations don't. A line that starts with `//` is a comment, and JavaScript skips it.",
      snippet: runSnippet + '\n',
      gotcha:
        "Quotes change everything: `2 + 3` is a calculation that prints 5, but `'2 + 3'` is text and prints exactly as written. A statement that is commented out never runs, even though you can still read it.",
      steps: [
        {
          kind: 'guess',
          prompt: 'Before anything else: what do these two lines print?',
          code: L('console.log(10 - 4);', "console.log('10 - 4');"),
          choices: ['6, then 6', '6, then 10 - 4', '10 - 4, then 6'],
          correct: 1,
          reveal: 'The first line works the sum out. The second has quotes, so it is text and prints exactly as typed.',
          verify: out(L('console.log(10 - 4);', "console.log('10 - 4');"), '6\n10 - 4'),
        },
        {
          kind: 'explain',
          title: 'Top to bottom',
          text: 'Each line is a statement. JavaScript runs the first, then the second, and so on, so the output comes out in the same order as the lines.',
          code: L("console.log('first');", "console.log('second'); console.log('third');", '', "console.log('fourth');"),
        },
        {
          kind: 'explain',
          title: 'Text versus values',
          text: "Anything inside quotes is a string: text kept exactly as typed. Without quotes, JavaScript works the value out first, so `2 * 21` prints 42. Separate several values with commas and they print on one line with spaces between.",
          code: L("console.log('2 * 21');", 'console.log(2 * 21);', "console.log('Answer:', 2 * 21);"),
        },
        {
          kind: 'explain',
          title: 'Comments',
          text: '`//` starts a comment that lasts until the end of the line. Comments are notes for people; the computer ignores them.',
          code: L('// This line is a note for humans.', "console.log('only this prints'); // a note at the end works too"),
        },
        { kind: 'watch', text: 'Step through the lesson code. The highlighted line is the one about to run, and the output grows one line at a time. The commented line is never a step.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            'Statements run top to bottom, one at a time.',
            '`console.log` prints its values on one line; commas put spaces between them.',
            "Quotes make text: `'2 + 3'` prints as written, `2 + 3` prints 5.",
            '`//` comments never run; an error stops the program at its line.',
          ],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Type the four lines the lesson snippet prints, in order.',
        difficulty: 1,
        hints: ['Lines that begin with `//` are skipped.'],
        verify: { output: 'Hello!\n5\n2 + 3\nTotal: 40' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: 'How many lines does this program print?\n' + fence(runB),
        choices: ['1', '2', '3', '4'],
        answerKey: { correct: 1 },
        difficulty: 1,
        hints: ['A comment can also start halfway along a line.'],
        verify: out(runB, 'one\nthree'),
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: 'Fill the blank with one arithmetic symbol so the program prints `Total: 12`.\n' + fence(runC),
        answerKey: { blanks: [['*']] },
        difficulty: 2,
        hints: [],
        verify: { output: 'Total: 12' },
      },
      {
        key: 'd',
        type: 'spot_error',
        prompt: 'This program should print the sum of 15 and 27 on its middle line. Which line is wrong?\n' + fence(runD),
        answerKey: { lines: [2] },
        difficulty: 2,
        hints: ['Look at what the quotes do to a calculation.'],
        verify: { fix: { line: 2, text: 'console.log(15 + 27);' }, intended: 'Adding two numbers\n42\nDone' },
      },
      {
        key: 'e',
        type: 'spot_error',
        prompt:
          'This program should print Start, 15 and Done. It prints Start and 15, then stops with `ReferenceError: consle is not defined`. Which line causes the error?\n' +
          fence(runE),
        answerKey: { lines: [3] },
        difficulty: 2,
        hints: ['The message names the thing JavaScript could not find.'],
        verify: { fix: { line: 3, text: "console.log('Done');" }, intended: 'Start\n15\nDone' },
      },
      {
        key: 'f',
        type: 'predict_output',
        prompt: 'Types are printed as words. What do the three lines print?\n' + fence(runF),
        difficulty: 2,
        hints: ['Anything inside quotes is a string, even when it looks like a number.'],
        verify: { output: 'number\nstring\nboolean' },
      },
    ],
  },
  {
    concept: 'js-variables',
    lesson: {
      mentalModel:
        "A variable is a name for a value. `const name = value` creates a name you won't point anywhere else; `let` creates one you can reassign later with `name = newValue`. Using the name gives you its current value. Reassigning a `const`, or using a name before the line that creates it, is an error.",
      snippet: varSnippet + '\n',
      gotcha:
        '`visits = visits + 1` is not an equation. JavaScript reads the current value (1), adds 1, and stores 2 back in `visits`: the right side is worked out first, using the old value.',
      steps: [
        {
          kind: 'guess',
          prompt: 'What does this print?',
          code: L('let n = 5;', 'n = n + 1;', 'console.log(n);'),
          choices: ['5', '6', 'An error: n can’t equal n + 1'],
          correct: 1,
          reveal: '`=` means "store", not "equals". The right side (5 + 1) is worked out first, then stored in `n`.',
          verify: out(L('let n = 5;', 'n = n + 1;', 'console.log(n);'), '6'),
        },
        {
          kind: 'explain',
          title: 'Naming a value',
          text: '`const price = 4;` stores 4 under the name `price`. From then on, writing `price` is the same as writing 4. Pick names that say what the value means.',
          code: L('const price = 4;', 'const count = 3;', 'console.log(price * count);'),
        },
        {
          kind: 'explain',
          title: '`let` can change',
          text: 'With `let`, you can give the name a new value later. There is no `let` on the later line: `let` only appears where the name is created.',
          code: L("let mood = 'sleepy';", 'console.log(mood);', "mood = 'awake';", 'console.log(mood);'),
        },
        {
          kind: 'explain',
          title: "`const` can't",
          text: 'Reassigning a `const` stops the program with a TypeError. Use `const` by default and `let` only when the value has to change; then a reader knows at a glance which names move.',
          code: L('const price = 4;', 'console.log(price);', 'price = 5;', "console.log('never reached');"),
          verify: { output: '4\nUncaught TypeError: Assignment to constant variable.' },
        },
        { kind: 'watch', text: 'Watch the variables table: `city` and `visits` show "(not set yet)" until their line has run, and `visits` changes twice.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            '`const` names a value for good; `let` names one you can reassign.',
            'Reassign with `name = value`, without `let`.',
            'The right side runs first: `n = n + 1` uses the old `n`.',
            '`let b = a` copies the value: changing `a` later does not change `b`.',
          ],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Type what the lesson snippet prints: three lines, the last one after `visits` is set to 10.',
        difficulty: 1,
        hints: ['Track `visits` line by line: it starts at 1.'],
        verify: { output: 'Lima 1\nLima 2\n10' },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: 'Which line stops this program with an error?\n' + fence(varB),
        choices: ['Line 1', 'Line 3', 'Line 4', 'None: it prints 5'],
        answerKey: { correct: 2 },
        difficulty: 1,
        hints: ['Which names were created with `const`?'],
        verify: out(varB, 'Uncaught TypeError: Assignment to constant variable.'),
      },
      {
        key: 'c',
        type: 'predict_output',
        prompt: 'After `b` is set from `a`, `a` changes. What do the two names hold at the end?\n' + fence(varC),
        difficulty: 2,
        hints: ['`let b = a` copies the number 3 into `b` at that moment.'],
        verify: { output: '10 3' },
      },
      {
        key: 'd',
        type: 'multi_select',
        prompt: 'Which of these one-line programs print 8? Pick all that do.',
        choices: varD.map((c) => '`' + c + '`'),
        answerKey: { correct: [0, 1, 3] },
        difficulty: 2,
        hints: ['Work each one out in order, left to right.'],
        verify: { checks: varD.map((code, i) => ({ code, output: ['8', '8', '4', '8', '4'][i] })) },
      },
      {
        key: 'e',
        type: 'short_answer',
        prompt: 'A program assigns a new value to a `const` variable and stops with an error. What is the kind of error called? Type the one-word name.',
        answerKey: { accept: ['TypeError'], match: 'text' },
        difficulty: 2,
        hints: ['The name appears right before the colon in the error line.'],
        verify: { checks: [{ code: L('const limit = 3;', 'limit = 4;'), output: 'Uncaught TypeError: Assignment to constant variable.' }] },
      },
      {
        key: 'f',
        type: 'spot_error',
        prompt: 'This program should print 6, but it is rejected before anything runs. Which line is wrong?\n' + fence(varF),
        answerKey: { lines: [2] },
        difficulty: 3,
        hints: ['`let` is written only where a variable is first created.'],
        verify: { fix: { line: 2, text: 'score = score + 1;' }, intended: '6' },
      },
    ],
  },
  {
    concept: 'js-operators',
    lesson: {
      mentalModel:
        "An expression is anything that produces a value: `3`, `price`, `price * 2`. Operators combine values: `+ - * /` for arithmetic, `%` for the remainder after division and `**` for powers. JavaScript follows the usual maths order (`*` and `/` before `+` and `-`), and brackets go first. `+` also joins strings: `'ab' + 'c'` is `'abc'`.",
      snippet: opSnippet + '\n',
      gotcha:
        "`+` does two jobs. With two numbers it adds; if either side is a string it joins text instead, so `'5' + 1` is `'51'`, not 6. Values typed by users usually arrive as strings, so convert them with `Number(...)` before adding.",
      steps: [
        {
          kind: 'guess',
          prompt: 'What does this print?',
          code: 'console.log(10 - 2 * 3);',
          choices: ['24', '4', '14'],
          correct: 1,
          reveal: 'Multiplication goes first: 2 * 3 is 6, and 10 - 6 is 4.',
          verify: out('console.log(10 - 2 * 3);', '4'),
        },
        {
          kind: 'explain',
          title: 'Arithmetic',
          text: '`+`, `-`, `*` and `/` work like a calculator. Division never rounds: `7 / 2` is 3.5. `%` gives the remainder, so `7 % 2` is 1, which is handy for "is this number even?". `**` raises to a power.',
          code: L('console.log(7 / 2);', 'console.log(7 % 2);', 'console.log(8 % 2);', 'console.log(2 ** 3);'),
        },
        {
          kind: 'explain',
          title: 'Order of operations',
          text: 'Multiplication and division happen before addition and subtraction. When in doubt, add brackets: they make the order clear to the computer and to the next person who reads the code.',
          code: L('console.log(1 + 2 * 3);', 'console.log((1 + 2) * 3);'),
        },
        {
          kind: 'explain',
          title: 'Joining text',
          text: "With strings, `+` glues them together. It doesn't add spaces for you.",
          code: L("const first = 'Ada';", "const last = 'Lovelace';", 'console.log(first + last);', "console.log(first + ' ' + last);", "console.log('5' + 1);"),
        },
        { kind: 'watch', text: 'Each `console.log` works out one expression. Compare the two lines with brackets and without.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            'Expressions produce values; operators combine them.',
            '`*` and `/` come before `+` and `-`; brackets go first.',
            '`%` is the remainder, and `/` never rounds.',
            '`+` joins text whenever a string is involved; `Number(...)` turns text into a number.',
          ],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Type the five lines the lesson snippet prints: two from the apples, two sums, one greeting.',
        difficulty: 1,
        hints: ['7 split between 2 people is not a whole number.'],
        verify: { output: '3.5\n1\n14\n20\nHi, Ada' },
      },
      {
        key: 'b',
        type: 'predict_output',
        prompt: 'The price arrives as text. What do the two lines print?\n' + fence(opB),
        difficulty: 2,
        hints: ['A string on either side of `+` means joining, not adding.'],
        verify: { output: '51\n6' },
      },
      {
        key: 'c',
        type: 'mcq',
        prompt: 'Eight slices are shared equally by three friends, whole slices only. Which expression gives the number of slices left over?',
        choices: ['`8 / 3`', '`8 - 3`', '`8 % 3`', '`3 % 8`'],
        answerKey: { correct: 2 },
        difficulty: 2,
        hints: ['Left over after dividing is a remainder.'],
        verify: { checks: [{ code: 'console.log(8 / 3 === 2, 8 - 3, 8 % 3, 3 % 8);', output: 'false 5 2 3' }] },
      },
      {
        key: 'd',
        type: 'fill_blank',
        prompt: 'Fill the blank with one operator so the program prints `2 h 15 min`.\n' + fence(opD),
        answerKey: { blanks: [['%']] },
        difficulty: 3,
        hints: ['The minutes that do not make a whole hour.'],
        verify: { output: '2 h 15 min' },
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: 'The shortcuts update `stock` three times. What does the program print?\n' + fence(opE),
        difficulty: 3,
        hints: ['Work down the lines, using the value `stock` has at each step.'],
        verify: { output: '6' },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: 'Which of these expressions gives `NaN`?',
        choices: ["`'4' * 2`", '`1 / 0`', '`10 % 4`', '`0 / 0`'],
        answerKey: { correct: 3 },
        difficulty: 3,
        hints: ['NaN is what maths gives when the question has no sensible answer.'],
        verify: { checks: [{ code: "console.log('4' * 2, 1 / 0, 10 % 4, 0 / 0);", output: '8 Infinity 2 NaN' }] },
      },
      {
        key: 'g',
        type: 'predict_output',
        prompt: 'The `++` sits inside a larger expression. What does the program print?\n' + fence(opG),
        difficulty: 4,
        hints: ['The value of `next++` is the value from before the add.'],
        verify: { output: 'T7 8' },
      },
    ],
  },
  {
    concept: 'js-booleans',
    lesson: {
      mentalModel:
        "A boolean is `true` or `false`. Comparisons produce booleans: `===` (same value), `!==` (different), `<`, `>`, `<=`, `>=`. Combine them with `&&` (and: both must be true), `||` (or: at least one) and `!` (not). Where JavaScript expects a yes or no, other values count as truthy or falsy: `0`, `''` (empty text), `null`, `undefined` and `NaN` are falsy, and almost everything else is truthy.",
      snippet: boolSnippet + '\n',
      gotcha:
        "Use `===` to compare, never a single `=`. One `=` stores a value, and `score = 10` is itself worth 10, which is truthy: written as the condition of an `if` (next lesson) it would always pass and overwrite `score`. (The two-sign `==` also exists, but it converts types in surprising ways; Chapter 1 shows why.)",
      steps: [
        {
          kind: 'guess',
          prompt: 'True or false?',
          code: 'console.log(3 > 2 && 2 > 5);',
          choices: ['true', 'false'],
          correct: 1,
          reveal: '`&&` needs both sides to be true. 3 > 2 is true, but 2 > 5 is false, so the whole thing is false.',
          verify: out('console.log(3 > 2 && 2 > 5);', 'false'),
        },
        {
          kind: 'explain',
          title: 'Comparisons',
          text: "A comparison asks a yes-or-no question and answers `true` or `false`. `===` checks for the same value and the same type, so `5 === '5'` is false: one is a number, the other is text.",
          code: L('console.log(5 === 5);', "console.log(5 === '5');", 'console.log(4 !== 5);', 'console.log(10 <= 9);'),
        },
        {
          kind: 'explain',
          title: 'And, or, not',
          text: '`a && b` is true only when both are true. `a || b` is true when at least one is. `!a` flips true and false.',
          code: L('const sunny = true;', 'const warm = false;', 'console.log(sunny && warm);', 'console.log(sunny || warm);', 'console.log(!warm);'),
        },
        {
          kind: 'explain',
          title: 'Truthy and falsy',
          text: "Every value can act as a yes or a no. Six are falsy: `false`, `0`, `''`, `null`, `undefined` and `NaN`. Everything else is truthy, including `'0'`, `'false'` and `[]`. `Boolean(x)` shows which way a value goes.",
          code: L("console.log(Boolean(0), Boolean(''), Boolean(null));", "console.log(Boolean('0'), Boolean('false'), Boolean([]));"),
        },
        { kind: 'watch', text: 'Each line asks one question about `age` and `hasTicket`. Say the answer before you step.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            'Comparisons answer `true` or `false`; use `===` and `!==`.',
            '`&&` needs both, `||` needs one, `!` flips.',
            "Falsy: `false`, `0`, `''`, `null`, `undefined`, `NaN`. Everything else is truthy.",
            "`&&` and `||` give back one of their two values: `'' || 'guest'` is `'guest'`.",
          ],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Type the five lines the lesson snippet prints about the 17-year-old with a ticket.',
        difficulty: 1,
        hints: ['The last line prints two booleans: empty text, then the text "no".'],
        verify: { output: 'false\ntrue\nfalse\nfalse\nfalse true' },
      },
      {
        key: 'b',
        type: 'multi_select',
        prompt: 'Which of these values are falsy? Pick all of them.',
        choices: ['`0`', "`'0'`", "`''`", '`null`', '`[]`', "`'false'`"],
        answerKey: { correct: [0, 2, 3] },
        difficulty: 2,
        hints: ['Text is falsy only when it is completely empty.'],
        verify: out("console.log([0, '0', '', null, [], 'false'].map(Boolean).join(' '));", 'false true false false true true'),
      },
      {
        key: 'c',
        type: 'predict_output',
        prompt: 'An empty basket and a customer called Sam. What do the three checks print?\n' + fence(boolC),
        difficulty: 2,
        hints: ['Work out each comparison first, then combine them.'],
        verify: { output: 'false\ntrue\nfalse' },
      },
      {
        key: 'd',
        type: 'mcq',
        prompt: 'A shop gives free delivery when the order total is at least 50, or when the customer is a member. Which expression matches that rule?',
        choices: ['`total > 50 || member`', '`total >= 50 || member`', '`total >= 50 && member`', '`total >= 50 || !member`'],
        answerKey: { correct: 1 },
        difficulty: 3,
        hints: ['"At least 50" includes 50 itself.', 'Either condition on its own is enough.'],
        verify: {
          checks: [
            {
              code: L(
                'const rules = [(t, m) => t > 50 || m, (t, m) => t >= 50 || m, (t, m) => t >= 50 && m, (t, m) => t >= 50 || !m];',
                'for (const rule of rules) console.log(rule(50, false), rule(20, true), rule(20, false));',
              ),
              output: 'false true false\ntrue true false\nfalse false false\ntrue false true',
            },
          ],
          reasoning: 'Only the second rule gives free delivery at exactly 50 (true), to a member with a small order (true), and not to a non-member with a small order (false).',
        },
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: 'Each line gives back one of its two values. What do the four lines print?\n' + fence(boolE),
        difficulty: 3,
        hints: ['`||` keeps the left value if it is truthy, `&&` keeps it if it is falsy.'],
        verify: { output: 'guest\nok\nnull\nnull' },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: 'A settings screen stores `pageSize`, where 0 means "not chosen yet". Which expression gives `pageSize` when it has been chosen and 10 when it has not?',
        choices: ['`pageSize && 10`', '`pageSize === 10`', '`!pageSize`', '`pageSize || 10`'],
        answerKey: { correct: 3 },
        difficulty: 3,
        hints: ['Zero is falsy, so the expression must fall back to 10 when the left side is falsy.'],
        verify: {
          checks: [
            {
              code: L(
                'const tries = [(p) => p && 10, (p) => p === 10, (p) => !p, (p) => p || 10];',
                'for (const t of tries) console.log(t(0), t(25));',
              ),
              output: '0 10\nfalse false\ntrue false\n10 25',
            },
          ],
        },
      },
      {
        key: 'g',
        type: 'predict_output',
        prompt: 'The `&&` hands back the first falsy value it meets. What does the program print?\n' + fence(boolG),
        difficulty: 4,
        hints: ['`left > 5` is false, so `&&` never looks at `\'plenty\'`; `!!` then turns each value into a boolean.'],
        verify: { output: 'false\nfalse true' },
      },
    ],
  },
  {
    concept: 'js-conditionals',
    lesson: {
      mentalModel:
        "`if (condition) { ... }` runs the block only when the condition is truthy. `else { ... }` runs when it isn't, and `else if` checks another condition in order: the first one that is true wins and the rest are skipped. `switch (value)` compares one value against several `case`s; each case needs `break`, or it carries on into the next one.",
      snippet: ifSnippet + '\n',
      gotcha:
        "Order matters in an `else if` chain, because JavaScript stops at the first true condition. Check `temperature > 10` before `temperature > 25` and a 30-degree day prints 'Jacket': 30 > 10 is already true.",
      steps: [
        {
          kind: 'guess',
          prompt: 'The score is 75. What does this print?',
          code: L('const score = 75;', 'if (score >= 50) {', "  console.log('pass');", '} else if (score >= 70) {', "  console.log('merit');", '}'),
          choices: ['pass', 'merit', 'pass, then merit'],
          correct: 0,
          reveal: 'The first true condition wins. 75 >= 50 is true, so the `else if` is never even checked.',
          verify: out(L('const score = 75;', 'if (score >= 50) {', "  console.log('pass');", '} else if (score >= 70) {', "  console.log('merit');", '}'), 'pass'),
        },
        {
          kind: 'explain',
          title: '`if`',
          text: 'The condition goes in brackets and the code to run goes in braces. When the condition is falsy, the whole block is skipped and the program carries on after it.',
          code: L('const battery = 15;', 'if (battery < 20) {', "  console.log('Low battery');", '}', "console.log('Still running');"),
        },
        {
          kind: 'explain',
          title: '`else` and `else if`',
          text: '`else` is the fallback. `else if` adds more questions, checked top to bottom until one is true.',
          code: L('const hour = 14;', 'if (hour < 12) {', "  console.log('Good morning');", '} else if (hour < 18) {', "  console.log('Good afternoon');", '} else {', "  console.log('Good evening');", '}'),
        },
        {
          kind: 'explain',
          title: '`switch`',
          text: '`switch` compares one value against each `case` with `===`. `break` ends the switch, and `default` handles anything no case matched. Two cases in a row share the same code.',
          code: L("const day = 'sat';", 'switch (day) {', "  case 'sat':", "  case 'sun':", "    console.log('Weekend');", '    break;', '  default:', "    console.log('Weekday');", '}'),
        },
        { kind: 'watch', text: 'Watch which lines are skipped: the program jumps from the first condition to the second, runs one block and leaves the chain.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            '`if` runs its block only when the condition is truthy.',
            'In an `else if` chain the first true condition wins.',
            '`switch` matches one value against cases; end each case with `break`.',
            '`condition ? a : b` gives `a` when the condition is truthy, otherwise `b`.',
          ],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'At 12 degrees, what does the lesson snippet print?',
        difficulty: 1,
        hints: ['Check the conditions from the top: is 12 more than 25?'],
        verify: { output: 'Jacket\nReady' },
      },
      {
        key: 'b',
        type: 'predict_output',
        prompt: 'The stock count is zero. Which branch runs?\n' + fence(ifB),
        difficulty: 2,
        hints: ['A condition can be a plain value: is 0 truthy or falsy?'],
        verify: { output: 'Sold out' },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: "This should print 'Teen' for ages 13 to 19, but for 15 it prints 'Adult'. Which line has the faulty condition?\n" + fence(ifC),
        answerKey: { lines: [4] },
        difficulty: 2,
        hints: ['Which condition is meant to catch 15?'],
        verify: { fix: { line: 4, text: '} else if (age <= 19) {' }, intended: 'Teen' },
      },
      {
        key: 'd',
        type: 'predict_output',
        prompt: 'Two of the cases have no `break`. What does this print for size M?\n' + fence(ifD),
        difficulty: 3,
        hints: ['After a matching case, the code keeps running down until a `break`.'],
        verify: { output: 'medium\nlarge' },
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: 'The condition of `?` follows the same truthy rules as `if`. What do the two lines print?\n' + fence(ifE),
        difficulty: 3,
        hints: ['Any number except 0 is truthy, even a negative one.'],
        verify: { output: 'warm\nfreezing' },
      },
      {
        key: 'f',
        type: 'mcq',
        prompt: "Which expression gives 'even' for an even `n` and 'odd' for an odd one?",
        choices: ["`n % 2 ? 'even' : 'odd'`", "`n % 2 === 0 ? 'odd' : 'even'`", "`n / 2 === 0 ? 'even' : 'odd'`", "`n % 2 === 0 ? 'even' : 'odd'`"],
        answerKey: { correct: 3 },
        difficulty: 3,
        hints: ['Try n = 4 and n = 7 in each: the remainder of an odd number is 1, which is truthy.'],
        verify: {
          checks: [
            {
              code: L(
                "const f = [(n) => (n % 2 ? 'even' : 'odd'), (n) => (n % 2 === 0 ? 'odd' : 'even'), (n) => (n / 2 === 0 ? 'even' : 'odd'), (n) => (n % 2 === 0 ? 'even' : 'odd')];",
                'for (const g of f) console.log(g(4), g(7));',
              ),
              output: 'odd even\nodd even\nodd odd\neven odd',
            },
          ],
        },
      },
      {
        key: 'g',
        type: 'fill_blank',
        prompt: "Fill the blank so that both 'tue' and 'thu' print Class. The day is 'thu' now. Type the whole label, the word `case` included.\n" + fence(ifG),
        answerKey: { blanks: [["case 'thu'", 'case "thu"']] },
        difficulty: 3,
        hints: ['A `case` with no `break` runs on into the next one, so the blank is another `case` line.'],
        verify: { output: 'Class' },
      },
    ],
  },
  {
    concept: 'js-loops',
    lesson: {
      mentalModel:
        "A loop runs the same block again and again. `for (let i = 0; i < 3; i++)` has three parts: a start (`i = 0`), a condition checked before every round (`i < 3`) and a step after every round (`i++` adds 1). `while (condition)` repeats as long as the condition is true. `for (const item of list)` visits each item of an array in order. `break` leaves a loop early.",
      snippet: loopSnippet + '\n',
      gotcha:
        "A loop stops when its condition becomes false, so check where it ends: `i < 3` runs for 0, 1 and 2 (three rounds), `i <= 3` runs four. And a `while` loop whose condition never becomes false runs forever: something inside it must change the condition.",
      steps: [
        {
          kind: 'guess',
          prompt: 'How many lines does this print?',
          code: L('for (let i = 0; i < 3; i++) {', '  console.log(i);', '}'),
          choices: ['2', '3', '4'],
          correct: 1,
          reveal: 'It prints 0, 1 and 2. When `i` reaches 3, `i < 3` is false and the loop stops before printing.',
          verify: out(L('for (let i = 0; i < 3; i++) {', '  console.log(i);', '}'), '0\n1\n2'),
        },
        {
          kind: 'explain',
          title: 'The three parts of `for`',
          text: 'Start, condition, step. JavaScript runs the start once, then checks the condition. If it is true it runs the body, then the step, then checks again.',
          code: L('for (let i = 1; i <= 5; i = i + 2) {', '  console.log(i);', '}'),
        },
        {
          kind: 'explain',
          title: 'Visiting each item',
          text: "`for...of` hands you each item of an array in turn, so you don't need a counter.",
          code: L('const scores = [4, 9, 7];', 'let total = 0;', 'for (const s of scores) {', '  total = total + s;', '}', 'console.log(total);'),
        },
        {
          kind: 'explain',
          title: '`while` and `break`',
          text: "`while` suits loops where you don't know the number of rounds in advance. `break` jumps straight out of the loop.",
          code: L('let guess = 1;', 'while (true) {', '  if (guess * guess > 50) {', '    break;', '  }', '  guess = guess + 1;', '}', 'console.log(guess);'),
        },
        { kind: 'watch', text: 'Watch `i` count up each round, `fruit` take each item in turn, and `n` triple until `n < 20` is false.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            '`for` has a start, a condition and a step.',
            '`for...of` visits each item of an array; `while` repeats while its condition is true, `do...while` at least once.',
            '`break` leaves the loop; `continue` skips to the next round.',
            'Check the boundary: `<` versus `<=` changes the number of rounds.',
          ],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Type everything the lesson snippet prints: three rounds, two fruits, then the final `n`.',
        difficulty: 1,
        hints: ['`n` goes 1, 3, 9, 27: stop as soon as it is no longer below 20.'],
        verify: { output: 'round 0\nround 1\nround 2\nfig\nkiwi\n27' },
      },
      {
        key: 'b',
        type: 'fill_blank',
        prompt: 'Fill the blank so the loop counts down: 5, 4, 3, 2, 1, one per line. Any spelling that takes 1 off `i` is accepted.\n' + fence(loopB),
        answerKey: { blanks: [['i--', '--i', 'i -= 1', 'i-=1', 'i -=1', 'i-= 1', 'i = i - 1', 'i=i-1', 'i = i-1', 'i =i - 1']] },
        difficulty: 2,
        hints: ['The step has to make `i` smaller each round.'],
        verify: { output: '5\n4\n3\n2\n1' },
      },
      {
        key: 'c',
        type: 'predict_output',
        prompt: 'The loop counts in fives up to and including 10. How many rounds does it run?\n' + fence(loopC),
        difficulty: 2,
        hints: ['List the values of `i`: 0, then 5, then…'],
        verify: { output: '3' },
      },
      {
        key: 'd',
        type: 'mcq',
        prompt: 'What does this loop print before it stops?\n' + fence(loopD),
        choices: ['3', '3, then 2', '8, then 9', 'Nothing'],
        answerKey: { correct: 0 },
        difficulty: 3,
        hints: ['`break` ends the whole loop, not just the current round.'],
        verify: out(loopD, '3'),
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: 'The loop adds up only the numbers over 6, skipping the others with `continue`. What does it print?\n' + fence(loopE),
        difficulty: 3,
        hints: ['`continue` jumps to the next round before the `sum = sum + x` line runs.'],
        verify: { output: '34' },
      },
      {
        key: 'f',
        type: 'predict_output',
        prompt: 'The condition is false from the start. What does the program print?\n' + fence(loopF),
        difficulty: 3,
        hints: ['A `do...while` checks its condition after the first round, not before.'],
        verify: { output: 'fuel 5\ndone' },
      },
      {
        key: 'g',
        type: 'predict_output',
        prompt: 'Two variables change together in every round. What does the program print?\n' + fence(loopG),
        difficulty: 4,
        hints: ['Write down a and b after each round; the loop stops when b is no longer below 30.'],
        verify: { output: '21 34' },
      },
    ],
  },
  {
    concept: 'js-function-basics',
    lesson: {
      mentalModel:
        "A function is a named, reusable block of code. `function greet(name) { ... }` defines it; `greet('Ada')` calls it, and `'Ada'` becomes the value of the parameter `name` inside. `return value` hands a result back to the caller and ends the function right there. A function without `return` gives back `undefined`.",
      snippet: fnSnippet + '\n',
      gotcha:
        "Printing and returning are different things. `shout` prints, but returns nothing, so `result` is `undefined`. If you need a value back to use later, the function must `return` it.",
      steps: [
        {
          kind: 'guess',
          prompt: 'What does this print?',
          code: L('function double(x) {', '  return x * 2;', '}', 'console.log(double(5) + double(1));'),
          choices: ['12', '11', '52'],
          correct: 0,
          reveal: '`double(5)` becomes 10 and `double(1)` becomes 2: each call is replaced by what it returns. 10 + 2 is 12.',
          verify: out(L('function double(x) {', '  return x * 2;', '}', 'console.log(double(5) + double(1));'), '12'),
        },
        {
          kind: 'explain',
          title: 'Define, then call',
          text: 'Defining a function does not run it. The body runs each time you call it, by writing brackets after the name.',
          code: L('function hello() {', "  console.log('hello');", '}', 'hello();', 'hello();'),
        },
        {
          kind: 'explain',
          title: 'Parameters',
          text: 'Parameters are names for the values passed in. Each call can pass different values, and they line up by position.',
          code: L('function introduce(name, city) {', "  console.log(name + ' lives in ' + city);", '}', "introduce('Ada', 'London');", "introduce('Lin', 'Taipei');", "introduce('Ada');"),
        },
        {
          kind: 'explain',
          title: '`return`',
          text: '`return` sends a value back to where the function was called, so the call itself becomes that value. Code after `return` in the same function never runs.',
          code: L('function half(n) {', '  return n / 2;', "  console.log('never printed');", '}', 'const h = half(9);', 'console.log(h);'),
        },
        { kind: 'watch', text: 'Watch the jump into `area`, with `width` and `height` filled from the call, and the jump back once it returns.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            'Define once with `function name(params) { ... }`, call with `name(args)`.',
            'Arguments fill the parameters by position.',
            '`return` hands back a value and ends the function; no `return` means `undefined`.',
            'A guard (`if (!x) { return ...; }`) deals with bad input first; names made inside a function stay inside it.',
          ],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Type the four lines the lesson snippet prints, including what `result` holds.',
        difficulty: 1,
        hints: ['`shout` prints something itself before `result` is printed.'],
        verify: { output: '12\n11\nhey!\nundefined' },
      },
      {
        key: 'b',
        type: 'predict_output',
        prompt: 'The price plus its tax: what is printed?\n' + fence(fnB),
        difficulty: 2,
        hints: ['Work out `tax(price)` first, then add.'],
        verify: { output: '60' },
      },
      {
        key: 'c',
        type: 'spot_error',
        prompt: '`square` should hand the square back, so that the last line prints 25 once. Instead 25 is printed twice, the second time as `undefined`. Which line is the bug?\n' + fence(fnC),
        answerKey: { lines: [2] },
        difficulty: 2,
        hints: ['Does `square` give anything back to `result`?'],
        verify: { fix: { line: 2, text: '  return n * n;' }, intended: '25' },
      },
      {
        key: 'd',
        type: 'mcq',
        prompt: 'A function with three `return` lines. What does this print?\n' + fence(fnD),
        choices: ['small big', 'big big', 'small never', 'big small'],
        answerKey: { correct: 0 },
        difficulty: 3,
        hints: ['The first `return` reached ends the call.'],
        verify: out(fnD, 'small big'),
      },
      {
        key: 'e',
        type: 'predict_output',
        prompt: 'The guard uses `!score`. What does the program print?\n' + fence(fnE),
        difficulty: 3,
        hints: ['Is 0 truthy or falsy? The guard asks whether `!score` is true.'],
        verify: { output: 'none score 7' },
      },
      {
        key: 'f',
        type: 'predict_output',
        prompt: 'The second call passes only one argument. What does the program print?\n' + fence(fnF),
        difficulty: 3,
        hints: ['A parameter with no matching argument holds `undefined`.'],
        verify: { output: 'size 9\ncolour undefined' },
      },
      {
        key: 'g',
        type: 'mcq',
        prompt: 'One line of this program stops it with an error. Which line is it?\n' + fence(fnG),
        choices: ['Line 2', 'Line 5', 'Line 7', 'None: it prints 8 twice'],
        answerKey: { correct: 2 },
        difficulty: 4,
        hints: ['Where was `result` created, and where is it used?'],
        verify: out(fnG, '8\nUncaught ReferenceError: result is not defined'),
      },
    ],
  },
  {
    concept: 'js-collection-basics',
    lesson: {
      mentalModel:
        "An array is an ordered list: `['a', 'b', 'c']`. Items are numbered from 0, so `list[0]` is the first, `list.length` is how many there are, and `push` adds one to the end. An object groups named values: `{ name: 'Ada', age: 36 }`. Read a property with a dot (`person.name`) or with brackets and the name as text (`person['age']`), and assign to a property to change it or add it.",
      snippet: colSnippet + '\n',
      gotcha:
        "Counting starts at 0, so the last item is `list[list.length - 1]`, not `list[list.length]`. Reading a position or property that doesn't exist doesn't fail: it gives `undefined`, which can hide a typo like `pet.nmae`.",
      steps: [
        {
          kind: 'guess',
          prompt: 'Which letter is printed?',
          code: L("const letters = ['a', 'b', 'c'];", 'console.log(letters[1]);'),
          choices: ['a', 'b', 'c'],
          correct: 1,
          reveal: 'Positions start at 0: `letters[0]` is a, so `letters[1]` is b.',
          verify: out(L("const letters = ['a', 'b', 'c'];", 'console.log(letters[1]);'), 'b'),
        },
        {
          kind: 'explain',
          title: 'Arrays: lists in order',
          text: 'Square brackets make a list. `length` counts the items, `push` adds one at the end, and `[i]` reads the item at position `i`, counting from 0.',
          code: L("const queue = ['Ann', 'Bo'];", 'console.log(queue.length);', "queue.push('Cy');", 'console.log(queue);', 'queue.pop();', 'console.log(queue[queue.length - 1]);', 'console.log(queue[5]);'),
        },
        {
          kind: 'explain',
          title: 'Objects: named values',
          text: 'Braces make an object: pairs of a name (the key) and a value. A dot reads a key. Assigning to a key changes it, or adds it if it is new.',
          code: L("const book = { title: 'Dune', pages: 412 };", 'console.log(book.title);', 'book.pages = 400;', 'book.read = true;', 'console.log(book);', "const key = 'pages';", 'console.log(book[key], book.author);'),
        },
        {
          kind: 'explain',
          title: 'Lists and loops together',
          text: 'A `for...of` loop and an array go together: visit every item and do something with each.',
          code: L(
            'const cart = [',
            "  { item: 'pen', price: 3 },",
            "  { item: 'ink', price: 5 },",
            '];',
            'let total = 0;',
            'for (const line of cart) {',
            '  console.log(line.item, line.price);',
            '  total = total + line.price;',
            '}',
            'console.log(total);',
          ),
        },
        { kind: 'watch', text: 'Watch `colors` grow with `push`, and `pet` change as one property is updated and another is added.' },
        { kind: 'gotcha' },
        {
          kind: 'recap',
          points: [
            'Arrays are ordered and counted from 0; `length` is how many.',
            "Objects hold named values: `obj.key` or `obj['key']`.",
            'Missing items and keys read as `undefined`, not an error.',
            '`const` fixes which object the name points at, not the contents: `box.n = 2` works, `box = {}` does not.',
          ],
        },
      ],
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        prompt: 'Type the three lines the lesson snippet prints; the last one is the whole `pet` object.',
        difficulty: 1,
        hints: ['Objects print as `{ key: value, … }` with text in single quotes.'],
        verify: { output: "red 3\nRex 3\n{ name: 'Rex', legs: 3, owner: 'Sam' }" },
      },
      {
        key: 'b',
        type: 'mcq',
        prompt: 'With `const nums = [5, 6, 7];`, what is `nums[nums.length]`?',
        choices: ['7', '`undefined`', '3', 'An error'],
        answerKey: { correct: 1 },
        difficulty: 2,
        hints: ['`nums.length` is 3. Which positions exist?'],
        verify: out(L('const nums = [5, 6, 7];', 'console.log(nums[nums.length]);'), 'undefined'),
      },
      {
        key: 'c',
        type: 'fill_blank',
        prompt: 'Fill the blank so the program prints `Lisbon`.\n' + fence(colC),
        answerKey: { blanks: [['to']] },
        difficulty: 2,
        hints: [],
        verify: { output: 'Lisbon' },
      },
      {
        key: 'd',
        type: 'predict_output',
        prompt: 'An order holds the cart. What does the last line print?\n' + fence(colD),
        difficulty: 3,
        hints: ['Read `order.items` first, then take the `.length` of that list.', 'Which key was never set?'],
        verify: { output: '2 true undefined' },
      },
      {
        key: 'e',
        type: 'mcq',
        prompt: 'What happens when this program runs?\n' + fence(colE),
        choices: ['Line 3 stops the program with an error, and nothing is printed', 'Line 2 stops the program with an error', 'It prints 7', 'It prints 99'],
        answerKey: { correct: 0 },
        difficulty: 3,
        hints: ['Changing a property changes the existing object; assigning a new object to a `const` is a reassignment.'],
        verify: out(colE, 'Uncaught TypeError: Assignment to constant variable.'),
      },
      {
        key: 'f',
        type: 'predict_output',
        prompt: 'A list of objects, read in a loop. What does the program print?\n' + fence(colF),
        difficulty: 3,
        hints: ['Each round `person` is one whole object; the last line prints one whole object.'],
        verify: { output: "Ann 31\nBo 26\n{ name: 'Bo', age: 25 }" },
      },
      {
        key: 'g',
        type: 'predict_output',
        prompt: 'Brackets with a variable, `pop` and printing two containers at once. What does the program print?\n' + fence(colG),
        difficulty: 4,
        hints: ['`stock[kind]` is `stock.pears`; `list` is a separate array built from the two values.'],
        verify: { output: '[ 4 ] { apples: 4, pears: 6 }' },
      },
    ],
  },
];

export default withTheory(entries, theory, rewrites);
