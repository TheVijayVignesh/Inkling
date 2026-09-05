// Primer (2026-10-14): reading before lesson 1 for someone who has never programmed. Explain pages, then self-checks
// (never scored), then a recap; every code sample and self-check is run by build-stage1.mjs. Facts follow MDN and
// javascript.info (links below, checked 2026-10-14).
const L = (...lines) => lines.join('\n');
const explain = (title, text, code, verify) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(verify ? { verify } : {}) });
const check = (prompt, code, choices, correct, output, reveal) => ({ kind: 'selfcheck', prompt, code, choices, correct, reveal, verify: { checks: [{ code, output }] } });

export default {
  id: 'js-primer',
  title: 'What programming is',
  blurb: 'Before the first lesson: what a program is, how JavaScript runs it, how to read code and errors, and how the lessons in this app work. No experience needed.',
  minutes: 15,
  steps: [
    explain(
      'A program is a list of instructions',
      'A program is a list of instructions for a computer, written in a language it can follow exactly. The computer does nothing clever on its own: it carries out each instruction precisely, one after another, and does exactly what the code says, even when that is not what you meant. Programming is mostly the skill of predicting what a list of instructions will do, then writing instructions that do what you want. This course trains that skill: you read short pieces of code, predict what they do, and check your prediction by running them.',
    ),
    explain(
      'JavaScript and where it runs',
      'JavaScript is a programming language. Every web browser can run it, which is why almost every website uses it; it also runs outside the browser, on servers, through a program called Node.js. A program that runs JavaScript reads your code and carries it out; this is called running, or executing, the code. In this app, your code runs inside your browser, in a separate, sealed-off area (a sandbox), so nothing you write can harm your computer. Whatever the code prints appears under it.',
    ),
    explain(
      'Statements run top to bottom',
      'Each instruction in JavaScript is called a statement. Statements are usually written one per line and end with a semicolon `;`. When the program runs, the statements run in order, from the top of the file to the bottom, each one finishing before the next starts. That order is why the example prints first, then second, then third. Later lessons show the ways code can skip statements (`if`) or repeat them (loops), but the starting point is always top to bottom.',
      L("console.log('first');", "console.log('second');", "console.log('third');"),
      { output: 'first\nsecond\nthird' },
    ),
    explain(
      'Printing with console.log',
      '`console.log(...)` prints whatever you put between its parentheses, so you can see what the program is doing. Text must be inside quotes, such as `\'Hello\'`, so that JavaScript knows it is text and not code; the quotes themselves are not printed. Numbers are written without quotes, and JavaScript works out a sum before printing it, so `console.log(2 + 3)` prints 5. Several values separated by commas are printed on one line with spaces between them, as the last line shows.',
      L("console.log('Hello');", 'console.log(2 + 3);', "console.log('Total:', 2 + 3);"),
      { output: 'Hello\n5\nTotal: 5' },
    ),
    explain(
      'Comments are notes for people',
      'Anything after `//` on a line is a comment: JavaScript skips it completely. Comments are notes for people reading the code, explaining why it does something. Text between `/*` and `*/` is a comment too, and it may span several lines. In the example only two lines print: the first line is entirely a comment, and the comment at the end of the second line is ignored. In this course comments sometimes show what a line prints, written as `// → 5`.',
      L('// This line is only a note.', "console.log('runs'); // so is this part", '/* and this,', '   over two lines */', 'console.log(2 + 3); // → 5'),
      { output: 'runs\n5' },
    ),
    explain(
      'Errors are messages, not disasters',
      'When JavaScript reaches an instruction it can\'t carry out, it stops and reports an error. The message names the kind of problem and what it was about. If you mistype `console.log` as `consle.log`, the program prints everything before that line and then stops with ReferenceError: consle is not defined, meaning nothing called consle exists. The lines after it never run. Errors are normal, even for experienced programmers. Read the message, find the line it is about, and fix it.',
    ),
    explain(
      'How a lesson works',
      'Each lesson is a series of parts. It may open with an introduction. Then comes a warm-up guess, which is never scored: guess, and the answer explains itself. The "How it works" parts explain one idea each, with code. "Watch it run" lets you run the lesson\'s code one line at a time and see the values change. "Watch out" names the most common mistake, and the recap sums up. Then come the checks: questions that count towards mastering the topic. Every check can be answered from what the lesson taught.',
    ),
    explain(
      'Mastery, and how to study',
      'A topic counts as mastered when your recent answers on it average at least 80%, over at least 3 different questions of at least 2 kinds. Hints are allowed but lower the score of that answer. The best way to learn is to predict first: before running code, say what you expect it to print, then check. When you are wrong, find out which step you predicted differently. The Experiment console under each lesson runs your own code without counting for anything: change the example and see what happens.',
    ),
    check(
      'What does this program print?',
      L("console.log('one');", "// console.log('two');", "console.log('three');"),
      ['one, two, three', 'one, three', 'one only', 'Nothing: comments are errors'],
      1,
      'one\nthree',
      'The second line is a comment, so JavaScript skips it; the other two statements run top to bottom. (Pages: Comments; Statements run top to bottom.)',
    ),
    check(
      'What does this print?',
      'console.log(4 + 4);',
      ['4 + 4', '8', '44'],
      1,
      '8',
      'Numbers have no quotes, so JavaScript works out the sum first and prints 8. To print the characters 4 + 4 you would write them as text, in quotes. (Page: Printing with console.log.)',
    ),
    check(
      'This program has a mistyped name on line 2. What is printed before it stops?',
      L("console.log('start');", "consle.log('middle');", "console.log('end');"),
      ['start', 'start, middle, end', 'start, end', 'Nothing at all'],
      0,
      'start\nUncaught ReferenceError: consle is not defined',
      'Line 1 runs and prints start. Line 2 stops the program with ReferenceError: consle is not defined, so line 3 never runs. (Page: Errors are messages.)',
    ),
    {
      kind: 'selfcheck',
      prompt: 'Which parts of a lesson count towards mastering its topic?',
      choices: ['The warm-up guess', 'The checks at the end', 'Runs in the Experiment console', 'All of them'],
      correct: 1,
      reveal: 'Only the checks count. The warm-up guess and the Experiment console are there to explore, and never change your score. (Page: How a lesson works.)',
      verify: { reasoning: 'The app grades only checks (questions); guesses and console runs are never stored as attempts.' },
    },
    {
      kind: 'recap',
      points: [
        'A program is a list of instructions the computer follows exactly, top to bottom.',
        '`console.log(...)` prints values; text goes in quotes, numbers don\'t.',
        '`//` starts a comment, which JavaScript ignores.',
        'An error stops the program at that line; its message says what went wrong.',
        'Guesses and experiments are free; only the checks count.',
      ],
    },
  ],
  sources: [
    { title: 'MDN: What is JavaScript?', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/What_is_JavaScript' },
    { title: 'javascript.info: An introduction to JavaScript', url: 'https://javascript.info/intro' },
    { title: 'javascript.info: Code structure', url: 'https://javascript.info/structure' },
    { title: 'MDN: What went wrong? Troubleshooting JavaScript', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/What_went_wrong' },
  ],
};
