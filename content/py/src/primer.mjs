// Python primer (WP-PY-01, 2026-10-27): reading before lesson 1 for someone who has never programmed. Explain pages, then
// self-checks (never scored), then a recap; every code sample and self-check is run by build-stage1.mjs on Pyodide (CPython 3.14).
// Facts follow the Python tutorial (introduction, errors) and the reference (lexical analysis), links below.
import { L, explain, explainErr } from './lib.mjs';

const check = (prompt, code, choices, correct, output, reveal, extra = {}) => ({ kind: 'selfcheck', prompt, code, choices, correct, reveal, verify: { checks: [{ code, ...extra, output }] } });

export default {
  id: 'py-primer',
  title: 'What programming is',
  blurb: 'Before the first lesson: what a program is, how Python runs it, how to read code aloud and a first error message, and how the lessons in this app work. No experience needed.',
  minutes: 15,
  steps: [
    explain(
      'A program is a list of instructions',
      'A program is a list of instructions for a computer, written in a language it can follow exactly. The computer does nothing clever on its own: it carries out each instruction precisely, one after another, even when that is not what you meant. Programming is mostly the skill of predicting what a list of instructions will do, then writing instructions that do what you want. This course trains that skill: you read short pieces of code, predict what they do, and check your prediction by running them.',
    ),
    explain(
      'Python, and what runs it',
      'Python is a programming language. You write instructions as plain text, and a program called the interpreter reads that text and carries it out; this is called running the code. There is nothing to build first: the interpreter starts at the top and works down. In this app the interpreter runs inside your browser, in a sealed-off area called a sandbox, so nothing you write can harm your computer. The first time you open a Python lesson the app downloads the interpreter once; after that it starts quickly.',
    ),
    explain(
      'Statements run top to bottom',
      'Each instruction is called a statement, and each usually sits on its own line. When the program runs, the statements run in order, from the first line to the last, and each one finishes before the next starts. That is why the example prints first, then second, then third. Later lessons show how code can skip statements or repeat them, but the starting point is always top to bottom.',
      L("print('first')", "print('second')", "print('third')"),
      'first\nsecond\nthird',
    ),
    explain(
      'Printing with print',
      '`print(...)` shows whatever you put between its parentheses, so you can see what the program is doing. Text goes inside quotes, such as `\'Hello\'`, so that Python knows it is text and not an instruction; the quotes themselves are not shown. Numbers go without quotes, and Python works out a sum before showing it. Several values separated by commas are shown on one line with a space between them. The example shows three lines.',
      L("print('Hello')", 'print(2 + 3)', "print('Total:', 2 + 3)"),
      'Hello\n5\nTotal: 5',
    ),
    explain(
      'Comments are notes for people',
      'Anything after a `#` on a line is a comment: Python skips it completely. Comments are notes for the people reading the code, usually saying why something is done. A comment can fill a whole line or sit at the end of a line after some code. In the example only two lines show anything: the first line is entirely a comment, and the comment at the end of the second line is ignored.',
      L('# This line is only a note.', "print('runs')  # so is this part", 'print(2 + 3)  # shows 5'),
      'runs\n5',
    ),
    explain(
      'Reading code aloud',
      'The best way to understand a line is to say it in words. A single `=` is not "equals": it means "store". Read `total = price * 3` as "total becomes price times three": the right side is worked out first, then the name on the left is attached to the result. A name is a label for a value. Read `print(total)` as "print the value of total". Read it aloud as you go; the lessons do it for you at first.',
      L('price = 4', 'total = price * 3', 'print(total)'),
      '12',
    ),
    explainErr(
      'Your first error message',
      'When Python cannot carry out an instruction it stops and reports an error. The lines before the problem have already run, so their output stays. Then the error panel shows a traceback: a few lines saying where it stopped, and a last line with the kind of error and a short reason. Read that last line first. Here Python cannot divide by zero, so the last line says `ZeroDivisionError: division by zero`, and the third line never runs. The exit code line shows 1, which means "ended with an error".',
      L("print('start')", 'print(10 / 0)', "print('end')"),
      'ZeroDivisionError',
      'division by zero',
      'start',
    ),
    explain(
      'How a lesson works',
      'Each lesson is a series of parts. It starts with a guess that is never scored: pick an answer and the answer explains itself. Then come the "How it works" parts, one idea each, with code you can run to see the output. "Watch it run" runs the lesson\'s own program for you to read. "Watch out" names the most common mistake, and the recap sums up. Then come the checks: questions that count towards mastering the topic. Every check can be answered from what the lesson taught.',
    ),
    explain(
      'Mastery, and how to study',
      'A topic counts as mastered when your recent answers on it average at least 80%, over at least 3 different questions of at least 2 kinds. Hints are allowed but lower the score of that answer. The best way to learn is to predict first: before running code, say what you expect it to show, then check. When you are wrong, find out which step you predicted differently. The Experiment console under each lesson runs your own code without counting for anything: change the example and see what happens.',
    ),
    check(
      'What does this program show?',
      L("print('one')", "# print('two')", "print('three')"),
      ['one, two, three', 'one, three', 'one only', 'Nothing: comments are errors'],
      1,
      'one\nthree',
      'The second line is a comment, so Python skips it; the other two statements run top to bottom. (Pages: Comments; Statements run top to bottom.)',
    ),
    check(
      'What does this show?',
      'print(4 + 4)',
      ['4 + 4', '8', '44'],
      1,
      '8',
      'Numbers have no quotes, so Python works out the sum first and shows 8. To show the characters 4 + 4 you would write them as text, in quotes. (Page: Printing with print.)',
    ),
    check(
      'The second line cannot run. What is shown before the program stops?',
      L("print('start')", 'print(1 / 0)', "print('end')"),
      ['start', 'start, end', 'Nothing at all', 'start, then 1'],
      0,
      'start',
      'Line 1 runs and shows start. Line 2 stops the program with ZeroDivisionError, so line 3 never runs. (Page: Your first error message.)',
      { error: 'ZeroDivisionError' },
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
        '`print(...)` shows values; text goes in quotes, numbers do not; `#` starts a comment.',
        'Read `=` as "store": the right side is worked out first, then the name on the left is attached to it.',
        'An error stops the program at that line; read the last line of the traceback first.',
        'Guesses and experiments are free; only the checks count.',
      ],
    },
  ],
  sources: [
    { title: 'Python docs: An informal introduction to Python', url: 'https://docs.python.org/3/tutorial/introduction.html' },
    { title: 'Python docs: Errors and exceptions', url: 'https://docs.python.org/3/tutorial/errors.html' },
    { title: 'Python docs: Using the Python interpreter', url: 'https://docs.python.org/3/tutorial/interpreter.html' },
  ],
};
