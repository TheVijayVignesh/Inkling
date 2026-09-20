// Chapter 0 theory (M10 follow-up): for learners who have never programmed, each lesson opens with an introduction
// (before the warm-up guess), gets deeper explanation parts before "Watch it run", and ends with further reading.
// Written against MDN and javascript.info (links below, checked 2026-10-14 and again 2026-10-22); every code sample is
// run by the build. WP-JS-0 (2026-10-22): repeated "more" parts merged into the base parts; new parts for the ternary,
// the value of && and ||, NaN, loops (do...while, continue), early return, function-local names and const objects.
const L = (...lines) => lines.join('\n');
const mdn = (path, title) => ({ title: `MDN: ${title}`, url: `https://developer.mozilla.org/en-US/docs/${path}` });
const jsinfo = (path, title) => ({ title: `javascript.info: ${title}`, url: `https://javascript.info/${path}` });

export default {
  'js-run': {
    intro: {
      title: 'Running code here',
      text: "You have read the primer, so briefly: a program is a list of instructions, and `console.log(...)` prints a value so you can see it. In this app code runs in three places. In the predict-then-run check you type what you expect, press Lock in and run, and the real output appears. In Watch it run, you press Step and the program runs one line at a time. In the Experiment panel under the lesson you type your own code and press Run (or Ctrl/Cmd and Enter); each run starts fresh. Every `console.log` prints one line. If the program fails, an error line comes last, marked error, and the program stops.",
      code: L("console.log('I am running');", 'console.log(1 + 1);'),
    },
    more: [
      {
        title: 'Values have types',
        text: "Every value has a type, and the type decides what you can do with it. Numbers (`42`, `3.5`, `-7`) can be added and multiplied. Strings are text in single or double quotes (`'hello'`, `\"hello\"`); they can be joined but not multiplied. Booleans are the two values `true` and `false`, the answers to yes-or-no questions. Two special values mean \"nothing\": `undefined` (no value has been given) and `null` (deliberately empty); printing either shows its word. `typeof value` gives the type's name as text: `typeof 42` is `'number'`, `typeof 'hi'` is `'string'` and `typeof true` is `'boolean'`, which print as number, string and boolean.",
        code: L('console.log(42, 3.5);', "console.log('hello', \"also text\");", 'console.log(true, false);', "console.log(typeof 42, typeof 'hi');"),
        verify: { output: '42 3.5\nhello also text\ntrue false\nnumber string' },
      },
      {
        title: 'Reading an error',
        text: "A program that cannot continue stops with an error. The app prints it as the last line, marked error: the kind of error, a colon, then what went wrong. `ReferenceError: conzole is not defined` means the program used a name that does not exist, usually a typo (here `console` misspelled). Lines before the failing one already ran, so their output stays; lines after it never run. To fix an error, find the name in the message, find the line that uses it, and correct that line. Later lessons meet other kinds, such as `TypeError`.",
        code: L("console.log('Hello');", "conzole.log('Hi');", "console.log('Bye');"),
        verify: { output: 'Hello\nUncaught ReferenceError: conzole is not defined' },
      },
    ],
    sources: [
      jsinfo('hello-world', 'Hello, world!'),
      jsinfo('structure', 'Code structure'),
      mdn('Web/API/console/log_static', 'console.log()'),
      mdn('Web/JavaScript/Reference/Errors/Not_defined', 'ReferenceError: "x" is not defined'),
    ],
  },
  'js-variables': {
    intro: {
      title: 'Why programs need names',
      text: 'Programs work with values that come and go: a score, a user name, the items in a basket. A variable is a named box that holds a value, so you can store something once and use it, or change it, later by name. Without variables you would have to write every value out again wherever you need it, and you could never remember anything a program worked out.',
      code: L("const user = 'Ada';", "console.log('Hello,', user);", "console.log('Bye,', user);"),
    },
    more: [
      {
        title: 'Declared once, used many times',
        text: 'A variable is declared once, with `let` or `const`, then used by name as often as you like. Declaring the same name twice with `let` or `const` in the same place is a SyntaxError (the program is rejected before anything runs), which protects you from making a second variable when you meant to update the first. Using a name that was never declared stops the program with a ReferenceError ("lives is not defined"), almost always a typo. The example updates `lives` twice; each line reads the current value, subtracts one and stores the result.',
        code: L('let lives = 3;', 'lives = lives - 1;', 'lives = lives - 1;', 'console.log(lives);'),
      },
      {
        title: 'Copying a value',
        text: 'In `let backup = score;` JavaScript works out the right side, the number now in `score`, and stores a copy of it in `backup`. The two boxes are separate: changing `score` later does not change `backup`, and a variable never follows another one. In the example `backup` keeps the 7 it received even after `score` becomes 20. To bring it up to date, assign again: `backup = score;`. The last line prints 20 20. This is why a value can be saved before it is changed.',
        code: L('let score = 7;', 'let backup = score;', 'score = 20;', 'console.log(score, backup);', 'backup = score;', 'console.log(score, backup);'),
      },
    ],
    sources: [jsinfo('variables', 'Variables'), mdn('Web/JavaScript/Reference/Statements/let', 'let'), mdn('Web/JavaScript/Reference/Statements/const', 'const')],
  },
  'js-operators': {
    intro: {
      title: 'Expressions produce values',
      text: 'An expression is any piece of code that produces a value: `7`, `price`, `price * 2`. Operators such as `+`, `-`, `*`, `/` and `%` combine values into new ones, and the values they work on are called operands. JavaScript works out (evaluates) an expression step by step until one value is left, and that value is what gets printed, stored or compared.',
      code: L('const price = 4;', 'console.log(price);', 'console.log(price * 2 + 1);'),
    },
    more: [
      {
        title: 'Text to number, and NaN',
        text: "`Number('5')` turns the text `'5'` into the number 5, so `Number('5') + 1` is 6. If the text is not a number, as in `Number('abc')`, the result is `NaN`, short for \"not a number\": the value JavaScript gives when maths makes no sense. `0 / 0` is NaN too, and so is `'abc' * 2`, because `-`, `*` and `/` turn text into numbers first (only `+` joins instead): `'6' * 2` is 12. NaN spreads through any calculation it joins. And `1 / 0` is `Infinity`, the other special number.",
        code: L("console.log(Number('5') + 1);", "console.log(Number('abc'));", 'console.log(0 / 0);', "console.log('6' * 2, 'abc' * 2);", 'console.log(1 / 0);'),
      },
      {
        title: 'Shortcuts for updating',
        text: 'Changing a variable from its own value is so common that there are shortcuts. `x += 5` means `x = x + 5`; likewise `-=`, `*=`, `/=` and `%=`. `x++` adds 1 and `x--` subtracts 1, as in nearly every counting loop. Here score starts at 10, `+= 5` makes it 15, `*= 2` makes it 30 and `++` makes it 31. These need `let`, since they reassign. Inside a bigger expression, `x++` gives the value from before the add: after `const b = a++;` with `a` at 5, `b` is 5 and `a` is 6.',
        code: L('let score = 10;', 'score += 5;', 'score *= 2;', 'score++;', 'console.log(score);', 'let a = 5;', 'const b = a++;', 'console.log(a, b);'),
      },
    ],
    sources: [
      jsinfo('operators', 'Basic operators, maths'),
      mdn('Web/JavaScript/Guide/Expressions_and_operators', 'Expressions and operators'),
      mdn('Web/JavaScript/Reference/Global_Objects/NaN', 'NaN'),
      mdn('Web/JavaScript/Reference/Operators/Increment', 'Increment (++)'),
    ],
  },
  'js-booleans': {
    intro: {
      title: 'Yes-or-no values',
      text: 'Programs constantly ask yes-or-no questions: is the user old enough, is the basket empty, did the password match? The answers are booleans, a type with exactly two values, `true` and `false`. Comparison operators produce booleans, and logical operators combine them. Booleans are what `if` statements and loops use to decide what to do next.',
      code: L('const age = 20;', 'const oldEnough = age >= 18;', 'console.log(oldEnough);'),
    },
    more: [
      {
        title: 'Loose == and comparing text',
        text: "There is also a loose `==`, which converts types before comparing, so `1 == '1'` is true. That conversion causes surprising bugs, so use `===` and `!==`. Text compares character by character from the left, by each character's code, so `'apple' < 'banana'` is true; capital letters come before lowercase ones, so `'Zebra' < 'apple'` is true as well. Numbers compare by value, but text that looks like numbers compares as characters: `9 < 10` is true, `'9' < '10'` is false.",
        code: L("console.log(1 == '1', 1 === '1');", "console.log('apple' < 'banana');", "console.log('Zebra' < 'apple');", "console.log(9 < 10, '9' < '10');"),
      },
      {
        title: 'The value `&&` and `||` give back',
        text: "`&&` and `||` do not always give `true` or `false`: they give back one of their two values. `a || b` gives `a` if `a` is truthy, otherwise `b`, so `nick || 'guest'` means \"nick, or 'guest' when nick is empty\", a common way to supply a default. `a && b` gives `a` if `a` is falsy, otherwise `b`. JavaScript stops as soon as it knows: in `false && anything` the right side is never looked at. `!!x` (not, twice) turns any value into `true` or `false`, like `Boolean(x)`.",
        code: L("const nick = '';", "console.log(nick || 'guest');", "console.log('Ada' || 'guest');", "console.log(0 && 'adult');", "console.log(5 && 'adult');", "console.log(!!nick, !!'Ada');"),
      },
    ],
    sources: [jsinfo('comparison', 'Comparisons'), jsinfo('logical-operators', 'Logical operators'), mdn('Glossary/Truthy', 'Truthy'), mdn('Glossary/Falsy', 'Falsy')],
  },
  'js-conditionals': {
    intro: {
      title: 'Programs that decide',
      text: 'So far every line ran. Real programs choose: show the error message only if the password is wrong, charge shipping only for small orders. A conditional statement runs a block of code only when a condition is true. The block is the code between curly braces `{ }`; JavaScript either runs all of it or skips all of it.',
      code: L('const items = 2;', 'if (items > 0) {', "  console.log('You have items in your basket');", '}', "console.log('Done');"),
    },
    more: [
      {
        title: 'The ternary operator',
        text: "`condition ? a : b` is the conditional (ternary) operator, a short `if`/`else` that produces a value. JavaScript works out the condition: if it is truthy the result is `a`, otherwise `b`, and only that one is worked out. Because it is an expression, you can store it or print it straight away. Chains read like `else if`: `x ? a : y ? b : c`. Use it to choose a value; use `if` when you need to run several statements.",
        code: L('const seats = 3;', "const word = seats === 1 ? 'seat' : 'seats';", 'console.log(seats, word);', "console.log(seats > 0 ? 'open' : 'full');"),
      },
      {
        title: 'Indentation is for people',
        text: "Lines inside a block are indented (usually two spaces) so a reader can see at a glance what belongs to which branch. JavaScript ignores the indentation: only the braces decide. Write the braces even for one line. JavaScript allows a single statement without them, as in `if (ok) go();`, and you will see code that does, but a second line added later would silently fall outside the block.",
      },
    ],
    sources: [
      jsinfo('ifelse', "Conditional branching: if, '?'"),
      jsinfo('switch', 'The "switch" statement'),
      mdn('Web/JavaScript/Reference/Operators/Conditional_operator', 'Conditional (ternary) operator'),
    ],
  },
  'js-loops': {
    intro: {
      title: 'Doing something again and again',
      text: 'Computers are good at repetition: printing every item in a list, adding up a thousand numbers, trying again until something works. A loop runs the same block of code many times. Each run is called an iteration. Every loop needs a way to stop, usually a condition that eventually becomes false; a loop that never stops freezes the program.',
      code: L('for (let i = 1; i <= 3; i++) {', "  console.log('Iteration', i);", '}'),
    },
    more: [
      {
        title: 'Which loop when',
        text: 'Choose by the job. `for (const item of list)` visits each item of a list and is the clearest. The counting `for (let i = 0; i < n; i++)` suits a position number or a fixed number of rounds. `while (condition)` suits "keep going until", when you cannot know the number of rounds in advance. `do { ... } while (condition)` is a while that checks after each round, so its body always runs at least once. The example doubles `n` until it passes 100: 128, after 7 rounds.',
        code: L('let n = 1;', 'let rounds = 0;', 'do {', '  n = n * 2;', '  rounds++;', '} while (n <= 100);', 'console.log(n, rounds);'),
      },
      {
        title: 'Skipping with continue',
        text: '`continue` skips the rest of the current round and moves on to the next one, while `break` leaves the loop for good. Here the loop adds up only the odd numbers: for an even `n`, `continue` jumps past the `total = total + n` line, so the accumulator `total` ends as 1 + 3 + 5 = 9. Use `continue` sparingly: an `if` around the work often reads just as well.',
        code: L('let total = 0;', 'for (const n of [1, 2, 3, 4, 5, 6]) {', '  if (n % 2 === 0) {', '    continue;', '  }', '  total = total + n;', '}', 'console.log(total);'),
      },
    ],
    sources: [jsinfo('while-for', 'Loops: while and for'), mdn('Web/JavaScript/Reference/Statements/for...of', 'for...of'), mdn('Web/JavaScript/Reference/Statements/do...while', 'do...while')],
  },
  'js-function-basics': {
    intro: {
      title: 'Naming a piece of work',
      text: 'A function is a reusable recipe: a named block of code you can run whenever you need it, with different inputs each time. Instead of copying the same five lines everywhere, you write them once inside a function and call it by name. You have already used one: `console.log` is a function someone else wrote. Functions also make code easier to read, because a good name says what a block does.',
      code: L('function greet(name) {', "  console.log('Hello, ' + name + '!');", '}', "greet('Ada');", "greet('Grace');"),
    },
    more: [
      {
        title: 'Returning early',
        text: "A function can `return` from inside an `if`, which ends the call at that point. A common pattern is the guard: check for the awkward input first and return right away, so the rest of the function only handles the normal case. In the example `!name` is true for an empty string, so `greet('')` returns the stranger greeting and never reaches the last line. Without a guard you would wrap the normal case in an `else`.",
        code: L('function greet(name) {', '  if (!name) {', "    return 'Hello, stranger';", '  }', "  return 'Hello, ' + name;", '}', "console.log(greet('Ada'));", "console.log(greet(''));"),
      },
      {
        title: 'Names inside a function',
        text: "A variable created inside a function, including its parameters, exists only while that call runs and only inside the function. Code outside cannot see it: using it there is a ReferenceError. The function can read names from outside, such as `rate` here. Two functions can each have their own `total` without clashing. What a function wants to share goes out through `return`. The example prints 10, then its last line fails.",
        code: L('const rate = 2;', 'function cost(units) {', '  const total = units * rate;', '  return total;', '}', 'console.log(cost(5));', 'console.log(total);'),
        verify: { output: '10\nUncaught ReferenceError: total is not defined' },
      },
    ],
    sources: [jsinfo('function-basics', 'Functions'), mdn('Web/JavaScript/Guide/Functions', 'Functions')],
  },
  'js-collection-basics': {
    intro: {
      title: 'Keeping many values together',
      text: 'One variable holds one value, but programs deal with groups: the songs in a playlist, the details of a user. JavaScript has two everyday containers. An array is an ordered list, where each item has a position (its index, counting from 0). An object is a set of named properties, like a form with labelled fields. Both can hold any kind of value, including other arrays and objects. A dot, as in `user.name`, reads the property called `name` of `user`; the Objects part below covers it.',
      code: L("const playlist = ['Intro', 'Song A', 'Song B'];", "const user = { name: 'Ada', age: 36 };", 'console.log(playlist[0], user.name);'),
    },
    more: [
      {
        title: 'const and what it holds',
        text: "`const` stops the variable from pointing at a different value; it does not freeze what is inside. A `const` object or array can still change: `box.n = 2` and `list.push('a')` work, because they change the existing object. Assigning a brand-new object, `box = { n: 3 }`, is a reassignment and stops the program with a TypeError. Think of `const` as a label glued to one object: you can rearrange the contents, but not move the label to another object. The example prints 2 and the list, then stops at `box = { n: 3 }`.",
        code: L('const box = { n: 1 };', 'box.n = 2;', 'console.log(box.n);', 'const list = [];', "list.push('a');", 'console.log(list);', 'box = { n: 3 };', "console.log('never reached');"),
        verify: { output: "2\n[ 'a' ]\nUncaught TypeError: Assignment to constant variable." },
      },
      {
        title: 'Containers inside containers',
        text: "Arrays and objects can hold each other, and you read through them one step at a time, left to right. In `order.items.length`, `order.items` is the array, and `.length` asks that array for its size. `order.items[1]` is the second item of the same array, and `order.buyer.name` goes into the inner object. Each step gives a value, and the next step works on that value. A step that finds nothing gives `undefined`, and a further step on `undefined` stops the program with an error.",
        code: L("const order = { id: 7, items: ['pen', 'ink'], buyer: { name: 'Ada' } };", 'console.log(order.items.length);', 'console.log(order.items[1]);', 'console.log(order.buyer.name);'),
      },
    ],
    sources: [jsinfo('array', 'Arrays'), jsinfo('object', 'Objects'), mdn('Web/JavaScript/Reference/Statements/const', 'const (what it does not freeze)')],
  },
};
