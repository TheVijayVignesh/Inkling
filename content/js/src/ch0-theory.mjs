// Chapter 0 theory (M10 follow-up): for learners who have never programmed, each lesson opens with an introduction
// (before the warm-up guess), gets deeper explanation parts before "Watch it run", and ends with further reading.
// Written against MDN and javascript.info (links below, checked 2026-10-14); every code sample is run by the build.
const L = (...lines) => lines.join('\n');
const mdn = (path, title) => ({ title: `MDN: ${title}`, url: `https://developer.mozilla.org/en-US/docs/${path}` });
const jsinfo = (path, title) => ({ title: `javascript.info: ${title}`, url: `https://javascript.info/${path}` });

export default {
  'js-run': {
    intro: {
      title: 'What a program is',
      text: 'A program is a list of instructions for the computer, written in a language it can follow exactly. JavaScript is the language every web browser understands, and it also runs on servers (Node.js). The computer does nothing clever on its own: it follows each instruction precisely, in order. Most of learning to program is learning to predict what those instructions will do. `console.log(...)` is your window into a running program: it prints a value so you can see it.',
      code: L("console.log('I am running');", 'console.log(1 + 1);'),
    },
    more: [
      {
        title: 'Statements and semicolons',
        text: 'Each instruction is called a statement. By convention each one sits on its own line and ends with a semicolon `;`. JavaScript can often guess where a missing semicolon belongs, but the guesses are sometimes wrong, so writing them is the safe habit. Spaces and blank lines between statements are ignored; use them to make code readable.',
        code: L("console.log('one'); console.log('two');", '', "console.log('three');"),
      },
      {
        title: 'Values have types',
        text: 'Every value has a type. The first ones you will meet are numbers (`42`, `3.5`), strings, which are text in quotes (`\'hello\'` or `"hello"`), and booleans (`true`, `false`). The type decides what you can do with a value: numbers can be multiplied, strings can be joined.',
        code: L('console.log(42, 3.5);', "console.log('hello', \"also text\");", 'console.log(true, false);'),
      },
    ],
    sources: [
      mdn('Learn_web_development/Core/Scripting/What_is_JavaScript', 'What is JavaScript?'),
      jsinfo('hello-world', 'Hello, world!'),
      jsinfo('structure', 'Code structure'),
      mdn('Web/API/console/log_static', 'console.log()'),
    ],
  },
  'js-variables': {
    intro: {
      title: 'Why programs need names',
      text: 'Programs work with values that come and go: a score, a user name, the items in a basket. A variable is a named box that holds a value, so you can store something once and use it, or change it, later by name. Without variables you would have to write every value out again wherever you need it, and you could never remember anything a program worked out.',
      code: L("const user = 'Ada';", "console.log('Hello, ' + user);", "console.log('Bye, ' + user);"),
    },
    more: [
      {
        title: 'Choosing names',
        text: 'Names may contain letters, digits, `$` and `_`, but cannot start with a digit, and some words are reserved (`let`, `if`, `return`…). Case matters: `score` and `Score` are different variables. The usual style is camelCase: `totalPrice`, `isLoggedIn`. A good name says what the value means, not what type it is.',
        code: L('const totalPrice = 12;', 'const isLoggedIn = true;', 'console.log(totalPrice, isLoggedIn);'),
      },
      {
        title: 'Declared once, used many times',
        text: 'A variable is declared once, with `let` or `const`. Declaring the same name twice in the same place is an error. After that, you just use the name. Reading a name that was never declared stops the program with a ReferenceError, which usually means a typo.',
        code: L('let lives = 3;', 'lives = lives - 1;', 'lives = lives - 1;', 'console.log(lives);'),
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
        title: 'Remainder and powers',
        text: '`a % b` gives the remainder after dividing `a` by `b`, which is handy for "every other" and "is it even?" checks (`n % 2 === 0`). `a ** b` raises `a` to the power `b`. Division `/` always gives the exact result, decimals included: there is no separate whole-number division.',
        code: L('console.log(10 % 3, 9 % 3);', 'console.log(2 ** 3);', 'console.log(7 / 2);'),
      },
      {
        title: 'Shortcuts for updating',
        text: '`x += 5` is short for `x = x + 5`, and the same works for `-=`, `*=` and `/=`. `x++` adds one and `x--` takes one away; you will see them in loops.',
        code: L('let score = 10;', 'score += 5;', 'score *= 2;', 'score++;', 'console.log(score);'),
      },
    ],
    sources: [jsinfo('operators', 'Basic operators, maths'), mdn('Web/JavaScript/Guide/Expressions_and_operators', 'Expressions and operators')],
  },
  'js-booleans': {
    intro: {
      title: 'Yes-or-no values',
      text: 'Programs constantly ask yes-or-no questions: is the user old enough, is the basket empty, did the password match? The answers are booleans, a type with exactly two values, `true` and `false`. Comparison operators produce booleans, and logical operators combine them. Booleans are what `if` statements and loops use to decide what to do next.',
      code: L('const age = 20;', 'const oldEnough = age >= 18;', 'console.log(oldEnough);'),
    },
    more: [
      {
        title: 'Strict comparisons',
        text: '`===` asks "same type and same value?" and `!==` asks the opposite. There is also a loose `==`, which converts types first, so `1 == "1"` is true. That conversion causes surprising bugs, so use `===` and `!==`. Strings compare letter by letter, so `\'apple\' < \'banana\'` is true.',
        code: L("console.log(1 === 1, 1 === '1');", "console.log('cat' !== 'dog');", "console.log('apple' < 'banana');"),
      },
      {
        title: 'Reading && and ||',
        text: 'Read `a && b` as "a and b": true only when both are. Read `a || b` as "a or b": true when at least one is. `!a` flips true and false. JavaScript stops as soon as it knows the answer: in `false && anything`, the right side is never even looked at.',
        code: L('const sunny = true;', 'const warm = false;', 'console.log(sunny && warm, sunny || warm, !warm);'),
      },
    ],
    sources: [jsinfo('comparison', 'Comparisons'), jsinfo('logical-operators', 'Logical operators'), mdn('Glossary/Truthy', 'Truthy')],
  },
  'js-conditionals': {
    intro: {
      title: 'Programs that decide',
      text: 'So far every line ran. Real programs choose: show the error message only if the password is wrong, charge shipping only for small orders. A conditional statement runs a block of code only when a condition is true. The block is the code between curly braces `{ }`; JavaScript either runs all of it or skips all of it.',
      code: L('const items = 2;', 'if (items > 0) {', "  console.log('You have items in your basket');", '}', "console.log('Done');"),
    },
    more: [
      {
        title: 'Conditions are booleans',
        text: 'The part in parentheses after `if` is any expression. JavaScript turns its value into true or false: comparisons are already booleans, and other values follow the truthy/falsy rule from the previous lesson, so `if (name)` means "if name is not empty".',
        code: L("const name = '';", 'if (name) {', "  console.log('Hi ' + name);", '} else {', "  console.log('Who are you?');", '}'),
      },
      {
        title: 'Indentation is for people',
        text: 'Lines inside a block are indented (usually two spaces) so a reader can see at a glance what belongs to which branch. JavaScript ignores the indentation: only the braces decide. Always write the braces, even for one line, so adding a second line later can\'t silently fall outside the block.',
      },
    ],
    sources: [jsinfo('ifelse', "Conditional branching: if, '?'"), jsinfo('switch', 'The "switch" statement')],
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
        text: 'Use `for (const item of list)` to visit each item of a list: it is the clearest. Use the counting `for (let i = 0; i < n; i++)` when you need the position number or a fixed number of rounds. Use `while (condition)` when you don\'t know in advance how many rounds it will take, such as "keep doubling until it passes 100".',
        code: L('let n = 1;', 'let rounds = 0;', 'while (n <= 100) {', '  n = n * 2;', '  rounds++;', '}', 'console.log(n, rounds);'),
      },
      {
        title: 'continue and break',
        text: '`continue` skips the rest of the current iteration and moves to the next one. `break` leaves the loop entirely. Use them sparingly: a loop condition that says when to stop is usually easier to read.',
        code: L('for (const n of [1, 2, 3, 4]) {', '  if (n === 2) continue;', '  if (n === 4) break;', '  console.log(n);', '}'),
      },
    ],
    sources: [jsinfo('while-for', 'Loops: while and for'), mdn('Web/JavaScript/Reference/Statements/for...of', 'for...of')],
  },
  'js-function-basics': {
    intro: {
      title: 'Naming a piece of work',
      text: 'A function is a reusable recipe: a named block of code you can run whenever you need it, with different inputs each time. Instead of copying the same five lines everywhere, you write them once inside a function and call it by name. You have already used one: `console.log` is a function someone else wrote. Functions also make code easier to read, because a good name says what a block does.',
      code: L('function greet(name) {', "  console.log('Hello, ' + name + '!');", '}', "greet('Ada');", "greet('Grace');"),
    },
    more: [
      {
        title: 'Parameters and arguments',
        text: 'The names in the function\'s parentheses are parameters: placeholders. The values you pass when calling are arguments, and they fill the parameters in order. A parameter with no argument gets `undefined`. Variables created inside a function exist only inside it.',
        code: L('function describe(item, count) {', "  console.log(count + ' x ' + item);", '}', "describe('pen', 3);", "describe('ink');"),
      },
      {
        title: 'Printing is not returning',
        text: '`console.log` inside a function only shows a value on the screen. `return` hands the value back to the code that called the function, so it can be stored or used in a calculation. Most useful functions return something.',
        code: L('function double(n) {', '  return n * 2;', '}', 'const result = double(4) + 1;', 'console.log(result);'),
      },
    ],
    sources: [jsinfo('function-basics', 'Functions'), mdn('Web/JavaScript/Guide/Functions', 'Functions')],
  },
  'js-collection-basics': {
    intro: {
      title: 'Keeping many values together',
      text: 'One variable holds one value, but programs deal with groups: the songs in a playlist, the details of a user. JavaScript has two everyday containers. An array is an ordered list, where each item has a position (its index, counting from 0). An object is a set of named properties, like a form with labelled fields. Both can hold any kind of value, including other arrays and objects.',
      code: L("const playlist = ['Intro', 'Song A', 'Song B'];", "const user = { name: 'Ada', age: 36 };", 'console.log(playlist[0], user.name);'),
    },
    more: [
      {
        title: 'Arrays: length and changes',
        text: '`list.length` tells how many items there are, so the last item is at `list.length - 1`. `push` adds an item at the end and `pop` removes the last one. Reading a position that doesn\'t exist gives `undefined`, not an error.',
        code: L("const letters = ['a', 'b'];", "letters.push('c');", 'console.log(letters.length, letters[letters.length - 1]);', 'console.log(letters[10]);'),
      },
      {
        title: 'Objects: dot or brackets',
        text: 'Read a property with a dot (`user.name`) or with brackets and a string (`user["name"]`); brackets also work when the name is in a variable. Assigning to a property that doesn\'t exist yet creates it. A property that was never set reads as `undefined`.',
        code: L("const user = { name: 'Ada' };", "const field = 'name';", 'user.city = \'London\';', 'console.log(user[field], user.city, user.email);'),
      },
    ],
    sources: [jsinfo('array', 'Arrays'), jsinfo('object', 'Objects')],
  },
};
