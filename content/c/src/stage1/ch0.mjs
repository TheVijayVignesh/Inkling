// C Chapter 0 · First steps: the checks (WP-C-01). predict_output keys are filled by the build from a real WASM run
// (src/keys.json); mcq / multi_select / short_answer keys are tied to compiled and run programs wherever the runner can show them.
import { L, P, po, mcq, sa, fix } from '../lib.mjs';
import { runSnippet, varSnippet, opSnippet, ioSnippet, ctlSnippet, fnSnippet, arrSnippet } from '../steps/ch0.mjs';

export default [
  // ------------------------------------------------------------ c-run
  {
    concept: 'c-run',
    lesson: {
      mentalModel:
        'C is compiled: a compiler turns the source text into a program before anything runs. A compile error means no program and no output at all; a warning lets the program run but flags code that is probably wrong; a link error means a piece the program needs is missing. A program writes results to stdout and messages to stderr, and main returns the exit code: 0 for success.',
      snippet: runSnippet,
      gotcha: 'An empty output panel can mean the compile failed, not that the program printed nothing. Read the compiler messages first, then the output, then the exit code.',
    },
    questions: [
      po('a', 1, 'This program has four printf calls. What does it print?', P('printf("Red ");', 'printf("Green\\n");', 'printf("Blue");', 'printf("\\n");'), ['Look for every \\n: only it ends a line.']),
      mcq('b', 1, 'Which of these stops a C program from running at all?', ['A warning about an unused variable', 'A compile error, such as a missing semicolon', 'Text written to stderr', 'main returning 0'], 1, ['Which problem means clang produces no program?'], {
        checks: [
          { code: P('int unused = 1;', 'printf("ran\\n");'), allowWarnings: true, output: 'ran' },
          { code: P('printf("never\\n")'), error: { line: 4, contains: "expected ';'" } },
        ],
      }),
      fix(
        'c',
        2,
        'The runner shows `main.c:4:31: error: expected \';\' after expression` and no output. Which line must change? Repair it so the program prints `sum is 9`.',
        P('printf("sum is %d\\n", 4 + 5)'),
        [4],
        { line: 4, text: '  printf("sum is %d\\n", 4 + 5);' },
        'sum is 9',
        ['The ; belongs at the end of the statement that the error names.'],
      ),
      sa(
        'd',
        2,
        'What exit code does the runner show for this program?\n```c\n#include <stdio.h>\n\nint main(void) {\n  printf("problems found: 2\\n");\n  return 2;\n}\n```',
        ['2'],
        'number',
        ['The exit code is the value main returns.'],
        { checks: [{ code: L('#include <stdio.h>', '', 'int main(void) {', '  printf("problems found: 2\\n");', '  return 2;', '}'), exit: 2, output: 'problems found: 2' }] },
      ),
      mcq(
        'e',
        3,
        'A learner runs four programs. In which case did the program start running and was then stopped by a fault?',
        ["main.c:4:3: error: use of undeclared identifier 'total'", 'undefined symbol: helper', "warning: unused variable 'n', then the normal output", 'Two lines of output, then a trap reported by the runner'],
        3,
        ['A compile error or link error means no program was made, so nothing started.'],
        {
          checks: [
            { code: P('printf("a\\n");', 'total = 5;'), error: { line: 5, contains: 'undeclared' } },
            { code: L('#include <stdio.h>', '', 'int helper(void);', '', 'int main(void) {', '  printf("%d\\n", helper());', '  return 0;', '}'), error: { line: 0, contains: 'undefined symbol' } },
            { code: P('int n = 1;', 'printf("fine\\n");'), allowWarnings: true, output: 'fine' },
            { code: L('#include <stdio.h>', '#include <stdlib.h>', '', 'int main(void) {', '  printf("one\\n");', '  printf("two\\n");', '  fflush(stdout);', '  abort();', '}'), trap: true, output: 'one\ntwo' },
          ],
        },
      ),
      fix(
        'f',
        3,
        'The runner compiles this program with a warning: `format specifies type \'int\' but the argument has type \'double\'`. The program should print 15. Which line has the bug? Repair it.',
        P('printf("%d\\n", 15.0);'),
        [4],
        { line: 4, text: '  printf("%d\\n", 15);' },
        '15',
        ['15.0 is a double, but %d expects an int.'],
      ),
      po('g', 4, 'The runner shows stdout and stderr in separate places. What appears in the standard output (stdout) panel?', L('#include <stdio.h>', '', 'int main(void) {', '  printf("A\\n");', '  fprintf(stderr, "B\\n");', '  printf("C");', '  fprintf(stderr, "D\\n");', '  printf("E\\n");', '  return 0;', '}'), ['Only printf writes to stdout; fprintf(stderr, ...) does not.']),
    ],
  },

  // ------------------------------------------------------------ c-variables
  {
    concept: 'c-variables',
    lesson: {
      mentalModel:
        'A variable is a named, typed box in memory. int holds whole numbers, double decimals, char one character (really a small integer) and size_t sizes. Initialise every variable when you declare it: an uninitialised local holds garbage, and reading it is undefined behaviour. A variable lives only in its block, const forbids changing it, and sizeof gives its size in bytes, which the platform decides.',
      snippet: varSnippet,
      gotcha: 'An uninitialised local is not 0, and reading it is not a compile error, so the bug hides until the garbage happens to matter. Give every variable a value where you declare it.',
    },
    questions: [
      po('a', 1, 'After the copy, a is changed. What does the program print?', P('int a = 4;', 'int b = a;', 'a = a + 10;', 'printf("%d %d\\n", a, b);'), ['b got a copy of a at that moment, so later changes to a do not reach b.']),
      po('b', 2, 'A char is printed twice, once as a letter and once as a number. What appears?', P("char c = 'A';", 'printf("%c %d\\n", c, c + 1);'), ['A char is a small integer: %c shows it as a letter, and c + 1 is an int.']),
      mcq('c', 2, 'Which declaration can hold the value 3.75 without losing the .75?', ['int ratio = 3.75;', 'char ratio = 3.75;', 'double ratio = 3.75;', 'size_t ratio = 3.75;'], 2, ['Only one of these types stores decimals.'], {
        checks: [
          { code: P('int ratio = 3.75;', 'printf("%d\\n", ratio);'), allowWarnings: true, output: '3' },
          { code: P('double ratio = 3.75;', 'printf("%f\\n", ratio);'), output: '3.750000' },
        ],
      }),
      fix(
        'd',
        3,
        'This program should print `25 24`, but it does not compile. Which line must change so that it compiles and prints `25 24`? Repair it.',
        P('int speed = 20;', 'speed = speed + 5;', 'const int limit = 25;', 'limit = limit - 1;', 'printf("%d %d\\n", speed, limit);'),
        [6, 7],
        { line: 6, text: '  int limit = 25;' },
        '25 24',
        ['The program changes limit later, so limit must not be const.'],
      ),
      sa('e', 3, 'Which type does the `sizeof` operator produce its result in? Give the type name.', ['size_t'], 'text', ['The same type that %zu prints.'], { reasoning: 'cppreference sizeof: the result is of type size_t; printf prints it with %zu (checked in the lesson example, which compiles without a format warning).' }),
      po(
        'f',
        4,
        'Two blocks each declare their own m. What is the output?',
        P('int n = 1;', '{', '  int m = n + 1;', '  n = m * 2;', '}', '{', '  int m = 10;', '  n = n + m;', '}', 'printf("%d\\n", n);'),
        ['The two blocks each declare their own m; follow n through both.'],
      ),
    ],
  },

  // ------------------------------------------------------------ c-operators
  {
    concept: 'c-operators',
    lesson: {
      mentalModel:
        'With two ints, / drops the fraction toward zero and % keeps the left number\'s sign; one decimal operand makes the result a decimal. * / % bind before + -, and equal levels run left to right. Comparisons give 1 or 0, any non-zero value is true, && and || skip their right side when the left decides, and = stores while == compares.',
      snippet: opSnippet,
      gotcha: 'An int division stored in a double has already lost its fraction. Make one operand a decimal before dividing: 7 / 2.0, not 7 / 2.',
    },
    questions: [
      po('a', 1, 'Follow the arithmetic one operator at a time. What is the output?', P('printf("%d\\n", 17 / 5 * 2 + 17 % 5);'), ['Work left to right inside * / %, then add.']),
      po('b', 2, 'What do a and n hold when the program prints them?', P('int n = 3;', 'int a = n++ + 10;', 'printf("%d %d\\n", a, n);'), ['n++ gives the old value, then n grows by one.']),
      po(
        'c',
        3,
        'Which of the two right-hand sides run? What is the output?',
        P('int hits = 0;', 'int a = (hits == 0) || (++hits > 0);', 'int b = (hits > 0) && (++hits > 0);', 'printf("%d %d %d\\n", a, b, hits);'),
        ['Ask for each line whether the right-hand side is evaluated at all.'],
      ),
      mcq('d', 3, 'What is the value of `10 / 4 * 2.0`?', ['5.0', '4.0', '5', '4'], 1, ['Work left to right: which division happens first, and are its operands ints?'], {
        checks: [
          { code: P('printf("%f\\n", 10 / 4 * 2.0);'), output: '4.000000' },
          { code: P('printf("%f\\n", 10 / (4 * 2.0));'), output: '1.250000' },
        ],
      }),
      fix(
        'e',
        3,
        'This program should print `game over` because lives is 0, but it prints nothing. Which line has the bug? Repair it.',
        P('int lives = 0;', 'if (lives = 0) {', '  printf("game over\\n");', '}'),
        [5],
        { line: 5, text: '  if (lives == 0) {' },
        'game over',
        ['One `=` stores a value; which operator compares?'],
      ),
      sa('f', 4, 'What does the expression `-9 % 4` evaluate to?', ['-1'], 'number', ['The remainder takes the sign of the left operand, and -9 / 4 truncates toward zero.'], { checks: [{ code: P('printf("%d\\n", -9 % 4);'), output: '-1' }] }),
      mcq(
        'g',
        4,
        'The int d may be 0. Which condition never divides by zero?',
        ['(d != 0) && (n / d > 2)', '(n / d > 2) && (d != 0)', '(d != 0) || (n / d > 2)', '(n / d > 2) || (d == 0)'],
        0,
        ['Short-circuit: the right side runs only when the left side did not decide the answer.'],
        {
          checks: [{ code: P('int n = 9;', 'int d = 0;', 'printf("%d\\n", (d != 0) && (n / d > 2));'), output: '0' }],
          reasoning: 'The other three evaluate n / d first, or evaluate it when d != 0 is false (the || cases). Integer division by zero is undefined behaviour (C17 6.5.5), so none of them is demonstrated by running.',
        },
      ),
    ],
  },

  // ------------------------------------------------------------ c-io-basics
  {
    concept: 'c-io-basics',
    lesson: {
      mentalModel:
        'printf fills each % placeholder with the next argument, and the specifier must match the argument\'s type (%d int, %f double, %c char, %s string, %zu size_t, %% a percent sign). Results go to stdout and messages to stderr. Input comes from stdin through getchar (ends with EOF), scanf and fgets, and each reports success through its return value, which you must check.',
      snippet: ioSnippet,
      gotcha: 'A failed scanf leaves your variables unchanged and returns fewer values than you asked for. Code that ignores the return value uses stale numbers or loops forever.',
    },
    questions: [
      po('a', 1, 'Fill each placeholder from the arguments. What is the output?', P('printf("%d items, %c grade, %s\\n", 3, \'B\', "ok");'), ['Fill each placeholder from left to right.']),
      po('b', 2, 'Read the width, alignment and zero-padding flags. What is the output?', P('printf("[%6.2f] [%-4d] [%03d]\\n", 3.14159, 7, 7);'), ['A leading 0 pads with zeros; a minus sign left-aligns.']),
      mcq('c', 2, 'Which printf specifier prints a `size_t` value without a format warning?', ['%d', '%u', '%zu', '%c'], 2, ['sizeof has this type; the lesson prints it with a z in the specifier.'], {
        checks: [{ code: P('size_t n = sizeof(char);', 'printf("%zu\\n", n);'), output: '1' }],
      }),
      fix(
        'd',
        3,
        'This program should print `12 pages cost 4.500000`. It compiles with a warning and prints the wrong price. Which line has the bug? Repair it.',
        P('int pages = 12;', 'double price = 4.5;', 'printf("%d pages cost %d\\n", pages, price);'),
        [6],
        { line: 6, text: '  printf("%d pages cost %f\\n", pages, price);' },
        '12 pages cost 4.500000',
        ['Each specifier must match the type of its own argument.'],
      ),
      sa(
        'e',
        4,
        'The program reads from this input: `4 x`. What number does `scanf("%d %d", &a, &b)` return?\n```c\n#include <stdio.h>\n\nint main(void) {\n  int a = 0, b = 0;\n  int got = scanf("%d %d", &a, &b);\n  printf("%d\\n", got);\n  return 0;\n}\n```',
        ['1'],
        'number',
        ['scanf stops at the first thing that does not match, and counts what it stored.'],
        { checks: [{ code: L('#include <stdio.h>', '', 'int main(void) {', '  int a = 0, b = 0;', '  int got = scanf("%d %d", &a, &b);', '  printf("%d\\n", got);', '  return 0;', '}'), stdin: '4 x\n', output: '1' }] },
      ),
      mcq(
        'f',
        4,
        'Why is the variable `c` declared as `int`, not `char`, in `while ((c = getchar()) != EOF)`?',
        ['getchar returns an int so that EOF can be told apart from every real character', 'int is faster than char', 'printf cannot print a char', 'A char cannot hold letters'],
        0,
        ['EOF is a special value that must differ from all character values.'],
        { reasoning: 'cppreference getchar: returns the character as unsigned char converted to int, or EOF (a negative int) on end of input or error. A char cannot represent both every character and EOF.' },
      ),
      mcq(
        'g',
        4,
        'The program reads one line with fgets. The input is `hi` followed by a line break. What does the array b hold afterwards?\n```c\n#include <stdio.h>\n\nint main(void) {\n  char b[10];\n  fgets(b, sizeof b, stdin);\n  return 0;\n}\n```',
        ['h, i, the line break, then the \\0 marker', 'h, i, then the \\0 marker: fgets drops the line break', 'h, i and the line break, with no \\0 marker', 'Nothing: fgets returns NULL for a short line'],
        0,
        ['fgets keeps the line break when it fits, and always ends the text with \\0.'],
        { checks: [{ code: L('#include <stdio.h>', '#include <string.h>', '', 'int main(void) {', '  char b[10];', '  fgets(b, sizeof b, stdin);', '  printf("%zu %d\\n", strlen(b), b[2] == 10);', '  return 0;', '}'), stdin: 'hi\n', output: '3 1' }] },
      ),
    ],
  },

  // ------------------------------------------------------------ c-control
  {
    concept: 'c-control',
    lesson: {
      mentalModel:
        'In C, 0 is false and every other value is true. An if/else-if chain runs exactly one branch. switch jumps to a case and keeps going into the next case until a break (fall-through). for repeats a counted loop, while checks first, do-while runs at least once; break leaves a loop and continue skips to the next pass. goto is for jumping forward to cleanup.',
      snippet: ctlSnippet,
      gotcha: 'A semicolon right after an if or loop condition is an empty body, and the next line then always runs. Forgetting break in a switch runs the next case as well.',
    },
    questions: [
      po(
        'a',
        1,
        'Which branch of the chain runs? What is the output?',
        P('int n = 7;', 'if (n % 2 == 0) {', '  printf("even\\n");', '} else if (n > 5) {', '  printf("big odd\\n");', '} else {', '  printf("small odd\\n");', '}'),
        ['Only the first branch whose condition is true runs.'],
      ),
      po('b', 2, 'Which passes of the loop reach the printf? What is the output?', P('for (int i = 0; i < 6; i++) {', '  if (i % 3 == 0) continue;', '  printf("%d ", i);', '}', 'printf("\\n");'), ['continue skips the printf for that pass only.']),
      po(
        'c',
        3,
        'Follow the switch from the matching case onward. What is the output?',
        P('int level = 2;', 'int pts = 0;', 'switch (level) {', '  case 1: pts += 1;', '  case 2: pts += 10;', '  case 3: pts += 100; break;', '  case 4: pts += 1000;', '}', 'printf("%d\\n", pts);'),
        ['Without break, execution continues into the next case labels.'],
      ),
      mcq(
        'd',
        3,
        'Which loop runs its body exactly once even though its condition is false from the start?',
        ['do { printf("x"); } while (0);', 'while (0) { printf("x"); }', 'for (int i = 1; i < 0; i++) { printf("x"); }', 'if (0) { printf("x"); }'],
        0,
        ['One of these checks its condition only after the body.'],
        {
          checks: [
            { code: P('do { printf("x"); } while (0);', 'printf("\\n");'), output: 'x' },
            { code: P('while (0) { printf("x"); }', 'printf("end\\n");'), output: 'end' },
            { code: P('for (int i = 1; i < 0; i++) { printf("x"); }', 'printf("end\\n");'), output: 'end' },
          ],
        },
      ),
      fix(
        'e',
        3,
        'This program should print only `start`, but it prints two lines. Which line is missing something? Repair it.',
        P('int code = 1;', 'switch (code) {', '  case 1:', '    printf("start\\n");', '  case 2:', '    printf("stop\\n");', '}'),
        [7],
        { line: 7, text: '    printf("start\\n");\n    break;' },
        'start',
        ['Execution must not continue into case 2.'],
      ),
      sa(
        'f',
        4,
        'How many numbers does this program print?\n```c\n#include <stdio.h>\n\nint main(void) {\n  for (int i = 10; i > 0; i -= 3) {\n    printf("%d ", i);\n  }\n  return 0;\n}\n```',
        ['4'],
        'number',
        ['List the values of i, and stop when the condition fails.'],
        { checks: [{ code: P('for (int i = 10; i > 0; i -= 3) {', '  printf("%d ", i);', '}', 'printf("\\n");'), output: '10 7 4 1' }] },
      ),
      po(
        'g',
        4,
        'Two nested loops and one break. What is the output?',
        P('int found = 0;', 'for (int r = 1; r <= 3; r++) {', '  for (int c = 1; c <= 3; c++) {', '    if (c == 2) continue;', '    if (r * c == 6) {', '      found = r * 10 + c;', '      break;', '    }', '  }', '}', 'printf("%d\\n", found);'),
        ['break leaves only the inner loop; check what the outer loop does next.'],
      ),
      po(
        'h',
        4,
        'A forward goto skips a printf. What is the output?',
        P('int vals[4] = {3, 8, 5, 1};', 'int found = -1;', 'for (int i = 0; i < 4; i++) {', '  if (vals[i] > 6) {', '    found = i;', '    goto report;', '  }', '}', 'printf("none above 6\\n");', 'report:', 'printf("found %d\\n", found);'),
        ['Does the jump skip the line after the loop?'],
      ),
    ],
  },

  // ------------------------------------------------------------ c-functions
  {
    concept: 'c-functions',
    lesson: {
      mentalModel:
        'A function has a return type, a name and typed parameters. The compiler must see its declaration before the first call, so put a prototype above main or define the function first. Arguments are copies, so a callee cannot change the caller\'s variable. (void) means no parameters; static keeps a function private to its file or a local variable alive between calls. A recursive function needs a base case. main may take argc and argv.',
      snippet: fnSnippet,
      gotcha: 'A non-void function that can reach its closing brace without returning a value is a bug; using the missing result is undefined behaviour. Check every path, and give every recursion a base case.',
    },
    questions: [
      po('a', 1, 'Two calls are added together. What is the output?', L('#include <stdio.h>', '', 'int cube(int n) {', '  return n * n * n;', '}', '', 'int main(void) {', '  printf("%d\\n", cube(2) + cube(3));', '  return 0;', '}'), ['Evaluate each call, then add the two results.']),
      po('b', 2, 'The function swaps its parameters. What does main print afterwards?', L('#include <stdio.h>', '', 'void swap(int a, int b) {', '  int t = a;', '  a = b;', '  b = t;', '}', '', 'int main(void) {', '  int x = 1, y = 2;', '  swap(x, y);', '  printf("%d %d\\n", x, y);', '  return 0;', '}'), ['swap receives copies of x and y.']),
      po('c', 3, 'The function calls itself on a smaller number. What is the output?', L('#include <stdio.h>', '', 'int digits(int n) {', '  if (n == 0) return 0;', '  return n % 10 + digits(n / 10);', '}', '', 'int main(void) {', '  printf("%d\\n", digits(4721));', '  return 0;', '}'), ['Peel off the last digit with % 10, and recurse on what is left.']),
      mcq(
        'd',
        3,
        'In C17 (the runner default), which prototype says that next takes no parameters rather than leaving them unspecified?',
        ['int next();', 'int next(void);', 'int next(null);', 'void next(int);'],
        1,
        ['Write the word that means "no parameters" in the parentheses.'],
        {
          checks: [{ code: L('#include <stdio.h>', '', 'int next(void);', '', 'int main(void) {', '  printf("%d\\n", next(5));', '  return 0;', '}', '', 'int next(void) {', '  return 1;', '}'), error: { line: 6, contains: 'too many arguments' } }],
          reasoning: 'C17 6.7.6.3: an empty list in a declarator that is not part of a definition specifies that no information about the parameters is supplied; (void) specifies no parameters. C23 changes () to mean (void), which is why (void) is the form that means the same in both.',
        },
      ),
      fix(
        'e',
        3,
        'This program should print `21` but it does not compile: the compiler reaches the call before it has seen the function. Which line do you change? Repair it by adding the missing piece.',
        L('#include <stdio.h>', '', 'int main(void) {', '  printf("%d\\n", triple(7));', '  return 0;', '}', '', 'int triple(int n) {', '  return n * 3;', '}'),
        [3, 4],
        { line: 3, text: 'int triple(int n);\n\nint main(void) {' },
        '21',
        ['Promise the function before main uses it.'],
      ),
      sa(
        'f',
        4,
        'How many times is `fib` called in total when main calls `fib(4)`, counting that first call?\n```c\n#include <stdio.h>\n\nint fib(int n) {\n  if (n < 2) return n;\n  return fib(n - 1) + fib(n - 2);\n}\n\nint main(void) {\n  printf("%d\\n", fib(4));\n  return 0;\n}\n```',
        ['9'],
        'number',
        ['Draw the tree of calls: fib(4) calls fib(3) and fib(2), and so on until n < 2.'],
        { checks: [{ code: L('#include <stdio.h>', '', 'static int calls = 0;', '', 'int fib(int n) {', '  calls++;', '  if (n < 2) return n;', '  return fib(n - 1) + fib(n - 2);', '}', '', 'int main(void) {', '  fib(4);', '  printf("%d\\n", calls);', '  return 0;', '}'), output: '9' }] },
      ),
      mcq(
        'g',
        4,
        'Inside a function, `static int id = 0;` is declared. What is true?',
        ['id is set to 0 on every call', 'id is initialised once and keeps its value between calls', 'id becomes visible to all other functions', 'id is a constant'],
        1,
        ['Compare it with a plain local, which is created again on every call.'],
        { checks: [{ code: L('#include <stdio.h>', '', 'int bump(void) {', '  static int id = 0;', '  return ++id;', '}', '', 'int main(void) {', '  int a = bump();', '  int b = bump();', '  printf("%d %d\\n", a, b);', '  return 0;', '}'), output: '1 2' }] },
      ),
      po('h', 4, 'The counter keeps its value between calls. What is the output?', L('#include <stdio.h>', '', 'int tally(void) {', '  static int n = 10;', '  n += 5;', '  return n;', '}', '', 'int main(void) {', '  tally();', '  tally();', '  printf("%d\\n", tally());', '  return 0;', '}'), ['The initialiser runs once; each call adds 5 to the same n.']),
    ],
  },

  // ------------------------------------------------------------ c-arrays
  {
    concept: 'c-arrays',
    lesson: {
      mentalModel:
        'An array is a fixed-size row of same-type elements; indexes run from 0 to length - 1. Braces initialise it and missing elements become 0. C does not check indexes, and an array does not carry its length: compute it with sizeof a / sizeof a[0] where the array is declared, and pass the count to any function that needs it.',
      snippet: arrSnippet,
      gotcha: 'Whole arrays cannot be assigned or compared with = or ==. Copy element by element, and remember the last valid index is the length minus one.',
    },
    questions: [
      po('a', 1, 'One element is overwritten. What is the output?', P('int a[4] = {2, 4, 6, 8};', 'a[2] = a[0] + a[3];', 'printf("%d %d\\n", a[2], a[1]);'), ['a[2] is replaced by the sum of two other elements.']),
      po('b', 2, 'A designated initialiser starts the list at index 1. What is the output?', P('int w[4] = {[1] = 9, 5};', 'for (int i = 0; i < 4; i++) printf("%d ", w[i]);', 'printf("\\n");'), ['A value after [1] = 9 goes to the next index.']),
      mcq(
        'c',
        2,
        'For `int v[6]`, which loop visits every element exactly once and stays inside the array?',
        ['for (int i = 0; i < 6; i++)', 'for (int i = 0; i <= 6; i++)', 'for (int i = 1; i <= 6; i++)', 'for (int i = 0; i < 7; i++)'],
        0,
        ['The valid indexes are 0 to 5.'],
        { checks: [{ code: P('int v[6] = {1, 2, 3, 4, 5, 6};', 'int sum = 0;', 'for (int i = 0; i < 6; i++) sum += v[i];', 'printf("%d\\n", sum);'), output: '21' }], reasoning: 'The other three read v[6] or v[-... ] out of range or skip v[0]; reading outside the array is undefined behaviour, so they are not run.' },
      ),
      fix(
        'd',
        3,
        'This program should print `5 elements`, but it prints a bigger number. Which line has the bug? Repair it.',
        P('int a[5] = {4, 8, 15, 16, 23};', 'size_t count = sizeof a;', 'printf("%zu elements\\n", count);'),
        [5],
        { line: 5, text: '  size_t count = sizeof a / sizeof a[0];' },
        '5 elements',
        ['sizeof a counts bytes of the whole array, not elements.'],
      ),
      sa(
        'e',
        3,
        'How many ints does `int grid[3][4];` hold in total? Give the number.',
        ['12'],
        'number',
        ['Three rows of four.'],
        { checks: [{ code: P('int grid[3][4];', 'printf("%zu\\n", sizeof grid / sizeof grid[0][0]);'), output: '12' }] },
      ),
      po(
        'f',
        4,
        'Rows and columns are swapped and scaled. What is the output?',
        P('int m[2][3] = {{1, 2, 3}, {4, 5, 6}};', 'int t[3][2];', 'for (int r = 0; r < 2; r++)', '  for (int c = 0; c < 3; c++) t[c][r] = m[r][c] * 10;', 'printf("%d %d %d\\n", t[0][1], t[2][0], t[1][1]);'),
        ['t[c][r] receives the value that m[r][c] held, times 10.'],
      ),
      mcq(
        'g',
        4,
        'The array has 6 elements. What does the C standard say about the last line?\n```c\n#include <stdio.h>\n\nint main(void) {\n  int a[6] = {0};\n  a[6] = 1;\n  return 0;\n}\n```',
        ['It is a compile error: the index is out of range', 'It grows the array to 7 elements', 'The behaviour is undefined: C does not check the index', 'It is defined: the assignment is ignored'],
        2,
        ['Valid indexes run from 0 to 5, and C never checks them.'],
        { reasoning: 'C17 6.5.6p8: an array subscript that points outside the array object is undefined behaviour (an access one past the end is also undefined). Clang may warn [-Warray-bounds] but the standard requires no diagnostic, so the case is not run.' },
      ),
    ],
  },
];
