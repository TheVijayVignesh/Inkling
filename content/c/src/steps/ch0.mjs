// C Chapter 0 · First steps (WP-C-01). Carries a complete beginner alone: no pointers, one idea per part, every example
// is compiled and run by build-stage1.mjs (clang to WebAssembly, -std=c17 and -std=c23, -Wall -Wextra -Wpedantic -Wshadow)
// and every output the text quotes is the run's output. Facts checked against cppreference (C), the C23 draft N3220.
import { L, P, guess, reasoned, explain, explainErr, watch, gotcha, recap, cpp } from '../lib.mjs';

export const sources = {
  'c-run': [
    cpp('language/main_function', 'main function (return value is the exit status)'),
    cpp('language/translation_phases', 'Phases of translation (compile, then link)'),
    cpp('program/EXIT_status', 'EXIT_SUCCESS and EXIT_FAILURE'),
  ],
  'c-variables': [
    cpp('language/arithmetic_types', 'Arithmetic types (int, double, char, sizes)'),
    cpp('language/initialization', 'Initialization (automatic variables hold indeterminate values)'),
    cpp('language/scope', 'Scope and shadowing'),
    cpp('language/sizeof', 'sizeof operator'),
  ],
  'c-operators': [
    cpp('language/operator_arithmetic', 'Arithmetic operators (division truncates toward zero)'),
    cpp('language/operator_precedence', 'Operator precedence'),
    cpp('language/operator_logical', 'Logical operators (short-circuit)'),
    cpp('language/operator_comparison', 'Comparison operators (result 0 or 1)'),
  ],
  'c-io-basics': [
    cpp('io/fprintf', 'printf family: format specifiers'),
    cpp('io/getchar', 'getchar'),
    cpp('io/fgets', 'fgets'),
    cpp('io/fscanf', 'scanf: return value'),
  ],
  'c-control': [
    cpp('language/if', 'if statement'),
    cpp('language/switch', 'switch statement (fall-through)'),
    cpp('language/for', 'for loop'),
    cpp('language/goto', 'goto statement'),
  ],
  'c-functions': [
    cpp('language/function_declaration', 'Function declarations and prototypes'),
    cpp('language/main_function', 'main function: argc and argv'),
    cpp('language/storage_duration', 'Storage duration (static local variables)'),
  ],
  'c-arrays': [
    cpp('language/array', 'Array declaration (indexing, size, multidimensional)'),
    cpp('language/array_initialization', 'Array initialization'),
    cpp('language/operator_member_access', 'Subscript operator'),
  ],
};

// ---------------------------------------------------------------- c-run
const runHi = P('printf("Hi ");', 'printf("there\\n");');
const runAnatomy = P('printf("Hello, C!\\n");', 'printf("2 + 3 is %d\\n", 2 + 3);');
const runSyntax = P('printf("one\\n")', 'printf("two\\n");');
const runWarn = P('int count = 4;', 'printf("done\\n");');
const runLink = L('#include <stdio.h>', '', 'int helper(void);', '', 'int main(void) {', '  printf("%d\\n", helper());', '  return 0;', '}');
const runExit = L('#include <stdio.h>', '', 'int main(void) {', '  printf("result: ok\\n");', '  fprintf(stderr, "note: be careful\\n");', '  return 3;', '}');
export const runSnippet = P('printf("Start\\n");', 'printf("10 - 4 is %d\\n", 10 - 4);', 'printf("Done\\n");');

// ---------------------------------------------------------------- c-variables
const varBox = P('int age = 30;', 'age = age + 1;', 'printf("age: %d\\n", age);');
const varTypes = P('int items = 3;', 'double price = 2.5;', "char grade = 'A';", 'printf("%d %f %c\\n", items, price, grade);');
const varSum = P('int total = 0;', 'total = total + 5;', 'total = total + 7;', 'printf("total: %d\\n", total);');
const varConst = P('const int limit = 10;', 'int used = 4;', 'printf("%d of %d used\\n", used, limit);');
const varScope = P('int x = 1;', '{', '  int y = 2;', '  printf("%d %d\\n", x, y);', '}', '{', '  int x = 5;', '  printf("inner %d\\n", x);', '}', 'printf("outer %d\\n", x);');
const varSize = P('printf("%zu\\n", sizeof(char));', 'printf("%zu\\n", sizeof(int));', 'printf("%zu\\n", sizeof(double));');
export const varSnippet = P('int apples = 4;', 'double weight = 1.5;', "char tag = 'Z';", 'printf("%d apples, %f kg, tag %c\\n", apples, weight, tag);', 'printf("an int takes %zu bytes\\n", sizeof(int));');

// ---------------------------------------------------------------- c-operators
const opDiv = P('printf("%d %d\\n", 7 / 2, 7 % 2);', 'printf("%d %d\\n", -7 / 2, -7 % 2);', 'printf("%f\\n", 7 / 2.0);');
const opPrec = P('printf("%d\\n", 2 + 3 * 4);', 'printf("%d\\n", (2 + 3) * 4);', 'printf("%d\\n", 10 - 4 - 3);', 'printf("%d\\n", 100 / 10 * 2);');
const opIncr = P('int i = 5;', 'int a = i++;', 'int b = ++i;', 'printf("%d %d %d\\n", a, b, i);', 'i += 3;', 'i *= 2;', 'printf("%d\\n", i);');
const opLogic = P('printf("%d %d\\n", 3 < 5, 3 == 4);', 'int n = 0;', 'int safe = (n != 0) && (10 / n > 1);', 'printf("%d\\n", safe);');
const opAssign = P('int x = 0;', 'if (x = 3) printf("is three\\n");', 'printf("x is %d\\n", x);');
export const opSnippet = P('int total = 17;', 'int people = 5;', 'printf("%d each, %d left over\\n", total / people, total % people);', 'printf("%d\\n", total > 10 && people < 5);', 'printf("%f\\n", (double)total / people);');

// ---------------------------------------------------------------- c-io-basics
const ioSpec = P('printf("%d %u %c %s\\n", -5, 7u, \'x\', "text");', 'printf("%x %zu %%\\n", 255, sizeof(char));', 'printf("[%5d] [%-5d] [%05d]\\n", 42, 42, 42);', 'printf("[%.2f] [%8.3f]\\n", 3.14159, 2.5);');
const ioMatch = P("printf(\"%c %d\\n\", 'z', 'z');", 'printf("%f\\n", 1 / 4.0);');
const ioEsc = P('printf("Name:\\tAda\\n");', 'printf("Path: C:\\\\temp\\n");', 'printf("She said \\"hi\\"\\n");', 'fprintf(stderr, "this line goes to stderr\\n");');
const ioGetchar = P('int c;', 'int count = 0;', 'while ((c = getchar()) != EOF) {', '  count++;', '}', 'printf("%d\\n", count);');
const ioScanf = P('int a = 0, b = 0;', 'int got = scanf("%d %d", &a, &b);', 'printf("read %d values\\n", got);', 'if (got == 2) {', '  printf("sum %d\\n", a + b);', '}');
const ioFgets = P('char line[40];', 'if (fgets(line, sizeof line, stdin) != NULL) {', '  printf("got: %s", line);', '} else {', '  printf("no input\\n");', '}');
export const ioSnippet = P('int n = 12;', 'double ratio = 0.75;', 'printf("n=%d ratio=%.2f\\n", n, ratio);', 'printf("[%6d]\\n", n);', 'fprintf(stderr, "(debug) n was %d\\n", n);');

// ---------------------------------------------------------------- c-control
const ctlIf = P('int score = 72;', 'if (score >= 90) {', '  printf("A\\n");', '} else if (score >= 70) {', '  printf("B\\n");', '} else {', '  printf("C\\n");', '}', 'if (5) printf("5 is true\\n");', 'if (0) printf("0 is true\\n");');
const ctlSwitch = P('int n = 2;', 'switch (n) {', '  case 1:', '    printf("one\\n");', '    break;', '  case 2:', '    printf("two\\n");', '  case 3:', '    printf("three\\n");', '    break;', '  default:', '    printf("other\\n");', '}');
const ctlFor = P('int sum = 0;', 'for (int i = 1; i <= 5; i++) {', '  sum += i;', '}', 'printf("sum %d\\n", sum);', 'for (int n = 3; n > 0; n--) {', '  printf("%d ", n);', '}', 'printf("liftoff\\n");');
const ctlWhile = P('int n = 10;', 'while (n < 5) {', '  printf("while %d\\n", n);', '  n++;', '}', 'do {', '  printf("do %d\\n", n);', '  n++;', '} while (n < 5);');
const ctlBreak = P('for (int i = 1; i <= 10; i++) {', '  if (i % 2 == 0) continue;', '  if (i > 7) break;', '  printf("%d ", i);', '}', 'printf("\\n");');
const ctlGoto = P('int age = -5;', 'int status = 0;', 'if (age < 0) {', '  printf("bad age\\n");', '  status = 1;', '  goto done;', '}', 'printf("age ok\\n");', 'done:', 'printf("status %d\\n", status);');
export const ctlSnippet = P('int total = 0;', 'for (int i = 1; i <= 4; i++) {', '  if (i == 3) continue;', '  total += i;', '  printf("i=%d total=%d\\n", i, total);', '}', 'switch (total) {', '  case 7:', '    printf("seven\\n");', '    break;', '  default:', '    printf("not seven\\n");', '}');

// ---------------------------------------------------------------- c-functions
const fnBasic = L('#include <stdio.h>', '', 'int square(int n) {', '  return n * n;', '}', '', 'int main(void) {', '  int s = square(6);', '  printf("%d %d\\n", s, square(s));', '  return 0;', '}');
const fnProto = L('#include <stdio.h>', '', 'int twice(int n);', '', 'int main(void) {', '  printf("%d\\n", twice(21));', '  return 0;', '}', '', 'int twice(int n) {', '  return n * 2;', '}');
const fnValue = L('#include <stdio.h>', '', 'void bump(int n) {', '  n = n + 100;', '  printf("inside %d\\n", n);', '}', '', 'int main(void) {', '  int x = 1;', '  bump(x);', '  printf("outside %d\\n", x);', '  return 0;', '}');
const fnStatic = L('#include <stdio.h>', '', 'static int next_id(void) {', '  static int id = 0;', '  id++;', '  return id;', '}', '', 'int main(void) {', '  int a = next_id();', '  int b = next_id();', '  int c = next_id();', '  printf("%d %d %d\\n", a, b, c);', '  return 0;', '}');
const fnRec = L('#include <stdio.h>', '', 'int fact(int n) {', '  if (n <= 1) return 1;', '  return n * fact(n - 1);', '}', '', 'int main(void) {', '  printf("%d\\n", fact(5));', '  return 0;', '}');
const fnArgs = L('#include <stdio.h>', '', 'int main(int argc, char *argv[]) {', '  (void)argv;', '  printf("argc is %d\\n", argc);', '  return 0;', '}');
export const fnSnippet = L('#include <stdio.h>', '', 'int larger(int a, int b) {', '  if (a > b) return a;', '  return b;', '}', '', 'int sum_to(int n) {', '  if (n == 0) return 0;', '  return n + sum_to(n - 1);', '}', '', 'int main(void) {', '  printf("%d %d\\n", larger(3, 9), sum_to(4));', '  return 0;', '}');

// ---------------------------------------------------------------- c-arrays
const arrIndex = P('int scores[4] = {90, 75, 60, 85};', 'printf("%d %d\\n", scores[0], scores[3]);', 'scores[1] = 80;', 'printf("%d\\n", scores[1]);');
const arrInit = P('int a[5] = {1, 2};', 'int zeros[3] = {0};', 'int c[5] = {[2] = 7};', 'int d[] = {4, 5, 6};', 'for (int i = 0; i < 5; i++) printf("%d ", a[i]);', 'printf("| %d | ", zeros[2]);', 'for (int i = 0; i < 5; i++) printf("%d ", c[i]);', 'printf("| %d\\n", d[2]);');
const arrSize = P('int a[6] = {3, 1, 4, 1, 5, 9};', 'size_t n = sizeof a / sizeof a[0];', 'int sum = 0;', 'for (size_t i = 0; i < n; i++) sum += a[i];', 'printf("%zu items, sum %d\\n", n, sum);');
const arr2d = P('int grid[2][3] = {{1, 2, 3}, {4, 5, 6}};', 'int sum = 0;', 'for (int r = 0; r < 2; r++)', '  for (int c = 0; c < 3; c++) sum += grid[r][c];', 'printf("%d %d %d\\n", grid[1][0], grid[0][2], sum);');
const arrFn = L('#include <stdio.h>', '', 'int total(const int a[], int n) {', '  int sum = 0;', '  for (int i = 0; i < n; i++) sum += a[i];', '  return sum;', '}', '', 'int main(void) {', '  int v[4] = {5, 10, 15, 20};', '  printf("%d\\n", total(v, 4));', '  return 0;', '}');
export const arrSnippet = P('int temps[5] = {18, 21, 19, 25, 22};', 'int hottest = temps[0];', 'for (int i = 1; i < 5; i++) {', '  if (temps[i] > hottest) hottest = temps[i];', '}', 'printf("hottest %d of %zu\\n", hottest, sizeof temps / sizeof temps[0]);');

export default {
  'c-run': [
    explain(
      'From text to a running program',
      'A program is a list of instructions for a computer. In C you write them as plain text in a file; that text is the source code. A computer cannot run text, so a tool called a compiler translates the source into machine instructions, a file called an executable. Python and JavaScript are normally run by an interpreter that reads the text as it goes; with C the translating happens first and the running second, and if the translating fails, nothing runs at all. When you press Run, Inkling compiles your code with a compiler called clang and then runs the result.',
    ),
    guess('What does this program print? Notice what is inside the quotes.', runHi, ['Hi there', 'Hi on one line and there on the next', 'Nothing, it does not compile'], 0, 'printf prints exactly the characters between the quotes. The first call ends with a space and has no line break, so there follows straight on. The \\n in the second call is the line break.', 'Hi there'),
    explain(
      'The parts of a first program',
      'Read it top to bottom. `#include <stdio.h>` pastes in a list of the standard input and output tools, which includes printf. `int main(void)` starts the function named main; every C program begins running at main. The braces `{` and `}` hold its statements, and each statement ends with `;`. `printf` prints text; `\\n` ends the line; `%d` is a placeholder that printf fills with the whole number after the string. `return 0;` ends main and reports success. The program prints `Hello, C!` and then `2 + 3 is 5`.',
      runAnatomy,
      'Hello, C!\n2 + 3 is 5',
    ),
    explainErr(
      'A compile error: no program, no output',
      'A compile error means clang cannot understand the source. The runner lists it with the file name, the line and column, the word error and a message. No program is produced, so nothing runs and there is no output, not even from the lines before the mistake. Here the `;` after the first printf is missing; clang notices it at the end of that line. Fix the first error first: later messages are often side effects of it, and one repair can clear several.',
      runSyntax,
      4,
      "expected ';'",
    ),
    explain(
      'A warning: the program still runs',
      'A warning means the code is legal but looks wrong. The program compiles and runs, and the warning appears next to the output. Here `int count = 4;` makes a named box for a whole number (a variable; the next lesson explains them), but the program never uses it, so clang warns about an unused variable. Treat every warning as a bug report. A common one is giving `%d` a decimal number such as `1.5`: clang warns about the format, and the printed number is wrong. This program prints `done`.',
      runWarn,
      { output: 'done', allowWarnings: true },
    ),
    explainErr(
      'A link error: a missing piece',
      'A third failure comes after compiling. The line `int helper(void);` only promises that a function named helper exists somewhere. The compiler accepts the promise and compiles main. Then the linker, the tool that joins the compiled pieces into one program, looks for helper, cannot find it and reports `undefined symbol: helper`. It has no line number because no single line is wrong. Linux compilers word it `undefined reference to`. The cure is to write the function, or to add the file that contains it. No program is produced.',
      runLink,
      0,
      'undefined symbol',
    ),
    explain(
      'Exit codes and the two output streams',
      'A running program has two places to write. Standard output (stdout) is for normal results: printf writes there. Standard error (stderr) is for problem reports: `fprintf(stderr, ...)` writes there. The runner shows them apart. The value main returns is the exit code: 0 means success and any other number means failure, here 3. The runner shows the exit code too. `#include <stdlib.h>` names the two standard codes `EXIT_SUCCESS` (0) and `EXIT_FAILURE`. If a fault stops the program while it runs, the runner reports the fault (a trap) instead, and there is no exit code. This program prints `result: ok` on stdout.',
      runExit,
      { output: 'result: ok', exit: 3, stderr: 'note: be careful' },
    ),
    watch('Run it and read the output top to bottom: one line per printf, in the order of the code, and exit code 0 because main returns 0. Then break it on purpose. Delete a `;` and run again: the error appears and the output vanishes. Put the `;` back and add `int unused = 1;` to see a warning with the output still there.'),
    gotcha(
      'An empty output panel does not mean the program printed nothing. If the runner shows an error, the program never started, so there is nothing to print. Always look at the compiler messages first, then the output, then the exit code. A warning is not an error, but do not ignore it: most warnings point at a real bug. In Python or JavaScript a typo can survive until that line runs; in C the compiler stops you before any line runs.',
    ),
    recap(
      'A compiler turns source code into a program; a compile error means no program and no output.',
      'A warning lets the program run, but it is a bug report. A link error means a piece the program needs is missing.',
      'printf writes to stdout, fprintf(stderr, ...) to stderr, and main returns the exit code: 0 is success.',
    ),
  ],

  'c-variables': [
    guess('What does this print?', P('int x = 5;', 'x = x * 2;', 'printf("%d\\n", x);'), ['5', '10', 'x * 2'], 1, 'A variable is a named box. `x = x * 2;` works out the right side first (5 times 2) and stores 10 in the box.', '10'),
    explain(
      'A variable is a named box',
      'A variable is a named place in memory that holds a value. `int age = 30;` declares it: `int` is the type (a whole number), `age` is the name, and `= 30` stores the first value (initialising it). A later `age = age + 1;` stores a new value; the right side is worked out first. In printf, `%d` prints an int. The program prints `age: 31`. Unlike Python, a C variable has one type for life: an int box never holds a decimal, and you must declare it before you use it.',
      varBox,
      'age: 31',
    ),
    explain(
      'The basic types',
      'C has no string or boolean you can use without extra steps; the basics are numbers. `int` holds whole numbers. `double` holds decimals; printf prints it with `%f`, which shows six decimals. `char` holds one character in single quotes, such as `\'A\'`; it is really a small integer (A is 65 in ASCII), so `%c` prints it as a letter and `%d` as a number. `size_t` holds sizes and counts and is printed with `%zu`. Text such as "hello" is not a single value; Chapter 1 builds strings out of chars. The program prints `3 2.500000 A`. C23: `bool` is a keyword; before C23 you write `#include <stdbool.h>`.',
      varTypes,
      '3 2.500000 A',
    ),
    explain(
      'Uninitialised variables hold garbage',
      'If you write `int n;` with no value, the box holds whatever bytes were there before. That is not 0. Reading it is undefined behaviour: the program may print any number, a different one each run, or seem to work. Python refuses to read a name that was never assigned, and Java refuses to compile it; C compiles it and lets you read it. The habit that avoids the bug: give every variable a value when you declare it. This program prints `total: 12`.',
      varSum,
      'total: 12',
    ),
    explain(
      'const: a box that cannot change',
      'Put `const` before the type and the variable cannot be assigned again. Writing `limit = 11;` below would be a compile error, so `const` turns a change you did not intend into a message from the compiler. Use it for values that should stay fixed, such as a limit or a rate. The program prints `4 of 10 used`. Reading a `const` variable works exactly like reading any other.',
      varConst,
      '4 of 10 used',
    ),
    explain(
      'Scope and shadowing',
      'A variable exists from its declaration to the closing brace of its block (a pair of braces on its own is a block), its scope. The first block declares `y`; after its `}` the name is gone, and using `y` there would be a compile error. The second block declares an `x` while an `x` already exists outside. The inner one hides, or shadows, the outer one until the block ends, and the outer one is untouched. That is legal but often a mistake, so clang warns [-Wshadow]. The program prints `1 2`, then `inner 5`, then `outer 1`.',
      varScope,
      { output: '1 2\ninner 5\nouter 1', allowWarnings: true },
    ),
    explain(
      'sizeof: how many bytes',
      'Every type takes some number of bytes. `sizeof(type)` gives that number as a `size_t`, so print it with `%zu`. A char is always 1 byte. An int is 4 bytes and a double 8 on this runner and on nearly every computer, but the C standard leaves those sizes to the platform; for example `long` is 4 bytes here and 8 on 64-bit Linux. Never write code that depends on a size you did not check. The program prints 1, 4 and 8, one per line.',
      varSize,
      '1\n4\n8',
    ),
    watch('Run it and match each printed value to its type: an int, a double shown with six decimals, a char printed as a letter, and the size of an int in bytes. Change `apples` to a decimal such as 4.5 and read what the runner says about the number printed.'),
    gotcha('`int n;` followed by a read of n is not a compile error, so the bug hides: the garbage may be 0 today and 21947 tomorrow. A related trap: an int cannot hold 3.75, and `int x = 3.75;` keeps 3 (clang warns). Declare variables where you can already give them a value, and prefer `const` when the value never changes.'),
    recap(
      'A variable is a named, typed box; initialise it when you declare it.',
      'Use int for whole numbers, double for decimals, char for one character, size_t for sizes; match each with the right printf specifier.',
      'const forbids changing a variable; a variable lives only inside its block; sizeof gives bytes and the platform decides most sizes.',
    ),
  ],

  'c-operators': [
    guess('What does this print?', P('printf("%d\\n", 7 / 2);'), ['3.5', '3', '4'], 1, 'Both numbers are ints, so the division is a whole-number division and the fraction is dropped: 7 / 2 is 3.', '3'),
    explain(
      'Arithmetic on whole numbers',
      'The arithmetic operators are `+ - * /` and `%`, the remainder. When both sides are ints, `/` gives a whole number and drops the fraction toward zero: 7 / 2 is 3 and -7 / 2 is -3. The remainder keeps the sign of the left number: 7 % 2 is 1 and -7 % 2 is -1. If either side is a double, the result is a double: 7 / 2.0 is 3.5, printed `3.500000`. The program prints `3 1`, then `-3 -1`, then that decimal. Python and JavaScript would give 3.5 for 7 / 2; C does not.',
      opDiv,
      '3 1\n-3 -1\n3.500000',
    ),
    explain(
      'Precedence and parentheses',
      'When an expression has several operators, `*`, `/` and `%` happen before `+` and `-`. Operators at the same level are worked left to right, so `10 - 4 - 3` is `(10 - 4) - 3`, which is 3, and `100 / 10 * 2` is `(100 / 10) * 2`, which is 20. Parentheses override the order: `(2 + 3) * 4` is 20. When in doubt, add parentheses; they cost nothing and tell the reader what you meant. The program prints 14, 20, 3 and 20, one per line.',
      opPrec,
      '14\n20\n3\n20',
    ),
    explain(
      'Increment and compound assignment',
      '`i++` adds 1 to i and gives the old value; `++i` adds 1 first and gives the new value. With i at 5, `int a = i++;` stores 5 in a and leaves i at 6; `int b = ++i;` makes i 7 and stores 7 in b. Compound assignment is a short form: `i += 3;` means `i = i + 3;`, and `*=`, `-=`, `/=` and `%=` work alike. Use `++` as a statement on its own line; combining it with other uses of the same variable in one expression is a classic source of undefined behaviour. The program prints `5 7 7`, then `20`.',
      opIncr,
      '5 7 7\n20',
    ),
    explain(
      'Comparisons, && and ||',
      'Comparisons (`<  <=  >  >=  ==  !=`) give the int 1 for true and 0 for false; C has no separate true and false results. Any non-zero value counts as true when tested. `&&` means and, `||` means or, `!` means not. `c ? a : b` is an expression: it is a when c is not 0, else b. `&&` and `||` stop as soon as the answer is known and never run the right side then (short-circuit). That makes `(n != 0) && (10 / n > 1)` safe when n is 0: the division is skipped. The program prints `1 0`, then `0`.',
      opLogic,
      '1 0\n0',
    ),
    explain(
      '= is not ==',
      '`=` stores a value; `==` compares. An assignment is also an expression whose value is the stored value, so `x = 3` has the value 3. An `if (condition) statement` runs the statement when the condition is not 0 (the control lesson covers it fully). Writing `if (x = 3)` therefore stores 3 in x and is always true. It compiles, but clang warns [-Wparentheses]: read that warning. The program prints `is three` and then `x is 3`, although x started at 0. Compare with `if (x == 3)`.',
      opAssign,
      { output: 'is three\nx is 3', allowWarnings: true },
    ),
    watch('Run it and check each printed line against the rules (`(double)total` is a cast: it converts total to a double before the division): 17 divided by 5 is 3 with 2 left over, the comparison prints 1 or 0, and dividing by the decimal 5.0 keeps the fraction. Change `total / people` to `total / 5.0` in the first printf and notice that printf now needs `%f`, not `%d`.'),
    gotcha(
      'Storing an int division in a double does not rescue the fraction: the division happens first, on ints, and the already-truncated 3 is then converted. Make one operand a decimal before the division happens, with a literal such as 2.0 or a cast, as in `(double)total / people`. In the program, `avg` holds 3.0 and `right` holds 3.5.',
      P('double avg = 7 / 2;', 'double right = 7 / 2.0;', 'printf("%f %f\\n", avg, right);'),
      '3.000000 3.500000',
    ),
    recap(
      'Whole-number `/` drops the fraction toward zero, `%` is the remainder with the left number\'s sign; one decimal operand makes the result a decimal.',
      '`*` `/` `%` come before `+` `-`; use parentheses; `i++` and `++i` differ in the value they give.',
      'Comparisons give 1 or 0; `&&` and `||` skip the right side when the left decides; `=` stores, `==` compares.',
    ),
  ],

  'c-io-basics': [
    guess('What does this print?', P('printf("%d%%\\n", 50);'), ['50%', '50', '50%%'], 0, 'printf reads `%d` as "put the next number here" and `%%` as "print one percent sign". To print a literal percent sign you write two.', '50%'),
    explain(
      'Format specifiers, width and precision',
      'The text given to printf is a format; each `%` placeholder is filled by the next argument. `%d` is an int, `%u` an unsigned int, `%c` a char, `%s` a string, `%x` hexadecimal, `%zu` a size_t, `%ld` a long, `%f` a double and `%%` a percent sign. `7u` is an unsigned constant. A number after the `%` sets the minimum width, `-` left-aligns, `0` pads with zeros, and `.2` sets two decimals. The program prints `-5 7 x text`, then `ff 1 %`, then `[   42] [42   ] [00042]` and `[3.14] [   2.500]`.',
      ioSpec,
      '-5 7 x text\nff 1 %\n[ 42] [42 ] [00042]\n[3.14] [ 2.500]',
    ),
    explain(
      'The format must match the argument',
      'A specifier tells printf how to read the bytes of the next argument. If the type does not match, the result is nonsense, and the C standard calls it undefined behaviour: `%d` given a double prints a wrong number, and a `%s` given a number can crash. Giving fewer arguments than placeholders is also undefined. clang warns about most mismatches [-Wformat], so read the warning. A char is a small integer, so one value prints both ways. The program prints `z 122` and then `0.250000`.',
      ioMatch,
      'z 122\n0.250000',
    ),
    explain(
      'Escapes, and the stderr stream',
      'Inside a string, a backslash starts an escape: `\\n` is a line break, `\\t` a tab, `\\\\` one backslash and `\\"` a double quote. `fprintf(stderr, ...)` works like printf but writes to standard error, which the runner shows apart from the normal output. Use it for error and debug messages so they never mix with the results. The program prints `Name:` and `Ada` separated by a tab, then `Path: C:\\temp`, then `She said "hi"`, and sends one line to stderr.',
      ioEsc,
      { output: 'Name:\tAda\nPath: C:\\temp\nShe said "hi"', stderr: 'this line goes to stderr' },
    ),
    explain(
      'Reading input with getchar',
      'Read this part and the next two as recipes: each piece is explained in the lessons that follow. A program reads standard input (stdin) as a stream of characters. `getchar()` returns the next one, or the special value EOF when the input has ended. A `while (condition) { ... }` loop repeats its block while the condition is not 0 (the control lesson covers loops). Here the loop counts characters until EOF. Store the result in an int, not a char: EOF is a negative number outside the char range. With the input `hello` and its line break, the program prints `6`; with no input it prints 0.',
      ioGetchar,
      { stdin: 'hello\n', output: '6' },
    ),
    explain(
      'scanf and its return value',
      '`scanf` reads values that match a pattern. The `&` before each variable tells scanf where to store the value (Chapter 1 explains `&`; for now, always write it for numbers). scanf returns how many values it stored, or EOF if the input ended first. Always compare that count with what you expected: if the input is `3 x`, scanf stores 3, stops at the x and returns 1, and b keeps its old value. With the input `3 4` the program prints `read 2 values` and then `sum 7`.',
      ioScanf,
      { stdin: '3 4\n', output: 'read 2 values\nsum 7' },
    ),
    explain(
      'Reading a line with fgets',
      '`char line[40]` is an array: a row of 40 char boxes (a later lesson covers arrays). `fgets(line, sizeof line, stdin)` reads one line into it, at most 39 characters, keeps the line break if it fits, and ends the text with a `\\0` marker. It returns NULL, a special "nothing" value that Chapter 1 explains, when no more input exists, so compare with NULL. With the input `hello` and a line break, the program prints `got: hello`; with no input, `no input`.',
      ioFgets,
      { stdin: 'hello\n', output: 'got: hello' },
    ),
    watch('Run it and match each line to its printf. The `%.2f` prints two decimals, `%6d` pads the number to six columns, and the debug line goes to stderr, so it appears in the error output, not in the normal output.'),
    gotcha('Check the return value of every read. When scanf fails, the variables keep their old values, so code that ignores the count may use stale numbers or loop forever. Another trap: `scanf("%d", ...)` leaves the line break after the number in the input, so an `fgets` that follows reads an empty line first.'),
    recap(
      'A format string uses `%d %u %c %s %x %f %zu %%`, with width and precision such as `%5d` and `%.2f`; the argument must match its specifier.',
      'stdout holds results and stderr holds messages about problems; `\\n`, `\\t`, `\\\\` and `\\"` are escapes.',
      'getchar returns an int and ends with EOF; scanf and fgets report success through their return value, and you must check it.',
    ),
  ],

  'c-control': [
    guess('What does this print?', P('int n = 0;', 'if (n) printf("yes\\n");', 'else printf("no\\n");'), ['yes', 'no', 'nothing'], 1, 'The condition of an if is true when it is not 0. n is 0, so the if is skipped and the else runs.', 'no'),
    explain(
      'if, else if and else',
      'An `if` runs its block when its condition is true, which in C means not 0. An `else if` is tried only when everything before it failed, and `else` catches the rest, so exactly one branch of a chain runs. Braces are optional for a single statement, but keep them: they stop a later edit from breaking the logic. The program prints `B`, because 72 is below 90 but at least 70, then `5 is true`; the `if (0)` line prints nothing.',
      ctlIf,
      'B\n5 is true',
    ),
    explain(
      'switch and fall-through',
      '`switch` compares one integer value with each `case` label and jumps to the match, or to `default`. It does not stop at the end of a case: without `break`, execution falls through into the next case. Here n is 2, so the program prints `two` and, because the case has no break, `three` as well, and then the break leaves the switch. Fall-through is sometimes wanted (two labels sharing one block) but usually a bug, so add a comment when you mean it.',
      ctlSwitch,
      'two\nthree',
    ),
    explain(
      'for loops',
      'A `for` loop has three parts: `for (start; keep going while; after each pass)`. In `for (int i = 1; i <= 5; i++)`, i starts at 1, the body runs while `i <= 5` is true, and `i++` runs after each pass. Declare the counter inside the for so that it does not outlive the loop. Counting down works the same way. The first loop adds 1 to 5 and the program prints `sum 15`; the second prints `3 2 1 liftoff`.',
      ctlFor,
      'sum 15\n3 2 1 liftoff',
    ),
    explain(
      'while and do-while',
      '`while (condition) { ... }` checks the condition before each pass, so it may run zero times. `do { ... } while (condition);` runs the body first and checks afterwards, so it always runs at least once. Both are right when you do not know in advance how many passes you need, such as reading input until EOF. In the program n starts at 10, the while loop is skipped, and the do-while body runs once and prints `do 10`.',
      ctlWhile,
      'do 10',
    ),
    explain(
      'break and continue',
      '`break` leaves the nearest loop (or switch) at once. `continue` skips the rest of this pass and moves on to the next one; in a for loop the `i++` part still runs. Here the loop skips even numbers with continue, and stops with break when i passes 7. The program prints `1 3 5 7`. In a loop inside a loop, break only leaves the inner loop.',
      ctlBreak,
      '1 3 5 7',
    ),
    explain(
      'goto, forward only',
      '`goto label;` jumps to a name written as `label:` in the same function. Real C code uses it for one job: leaving a function early and running shared cleanup, always jumping forward. Never jump backwards or into the middle of a block; use a loop instead. In the program the bad age sets status to 1 and jumps over the rest, so it prints `bad age` and then `status 1`. You will meet this pattern again with memory cleanup in Chapter 2.',
      ctlGoto,
      'bad age\nstatus 1',
    ),
    watch('Run it and follow the loop pass by pass: i goes 1, 2, 3, 4. The `continue` skips the whole body when i is 3, so there is no line for it, and the switch at the end decides on the final total.'),
    gotcha(
      'A `;` right after the condition is an empty body: the if does nothing, and the next line always runs. The indentation lies; clang warns [-Wempty-body], and this program prints `big` although n is 3. Similarly, forgetting `break` in a switch runs the next case.',
      P('int n = 3;', 'if (n > 5);', '  printf("big\\n");'),
      { output: 'big', allowWarnings: true },
    ),
    recap(
      'Any non-zero value is true; an if/else chain runs exactly one branch; switch needs break or it falls through.',
      'for repeats a counted number of times, while may run zero times, do-while runs at least once.',
      'break leaves a loop, continue skips to the next pass, and goto is for jumping forward to cleanup.',
    ),
  ],

  'c-functions': [
    guess('What does this print?', L('#include <stdio.h>', '', 'int add(int a, int b) {', '  return a + b;', '}', '', 'int main(void) {', '  printf("%d\\n", add(add(1, 2), 4));', '  return 0;', '}'), ['7', '3', '124'], 0, 'The inner call add(1, 2) returns 3. That value becomes the first argument of the outer call, add(3, 4), which returns 7.', '7'),
    explain(
      'Define, call and return',
      'A function is a named, reusable piece of code. `int square(int n)` says it returns an int and takes one int parameter named n. The body does its work and `return` sends a value back to the caller. A call such as `square(6)` is an expression, so you can store it or pass it on. Functions need a definition before any code uses them. This program prints `36 1296`: 36 is square(6), and 1296 is square(36).',
      fnBasic,
      '36 1296',
    ),
    explain(
      'Prototypes: declare before use',
      'The compiler reads a file from top to bottom and must know a function before a call to it. If main comes first, put a prototype above it: the function header followed by `;`, which promises the definition comes later. The names in a prototype are optional documentation. Calling a function the compiler has not seen is an error in modern C. Header files, which you will meet later, are mostly lists of prototypes. This program prints `42`.',
      fnProto,
      '42',
    ),
    explain(
      'Arguments are copies',
      'C passes arguments by value: the function receives a copy, and changing the parameter never changes the caller\'s variable. `void` as a return type means the function returns nothing. In the program, bump adds 100 to its own copy and prints `inside 101`; back in main, x is still 1 and the program prints `outside 1`. Python and Java treat objects differently, but for a plain int, C and those languages agree: the callee changes a copy.',
      fnValue,
      'inside 101\noutside 1',
    ),
    explain(
      'void, (void) and static',
      'Write `(void)` for a function with no parameters: in C17, empty parentheses `()` mean "parameters unspecified", which hides mistakes. C23: `()` also means no parameters. `static` on a function makes it private to its file. `static` on a local variable makes it live for the whole program and keep its value between calls, and its initialiser runs once. Calling next_id three times prints `1 2 3`. The three calls sit on separate lines on purpose, because the order of evaluation inside one printf is not defined.',
      fnStatic,
      '1 2 3',
    ),
    explain(
      'Recursion needs a base case',
      'A function may call itself. Every call gets its own parameters and variables, and the calls wait in a stack until the innermost one returns. A recursive function needs a base case that returns without calling itself; without one it never stops and runs out of stack. fact(5) is 5 times fact(4), and so on down to fact(1), which returns 1, so the program prints `120`. Each call hands a smaller problem to the next.',
      fnRec,
      '120',
    ),
    explain(
      'main with argc and argv',
      'A program can receive arguments from the command line. The full signature is `int main(int argc, char *argv[])`: argc counts the arguments, and argv is the list of them as text. The first one, argv[0], is the program\'s own name, so argc is normally at least 1. The runner passes no extra arguments here, so the program prints `argc is 1`. The line `(void)argv;` tells the compiler that ignoring argv is intended, which silences the unused-parameter warning. Strings and arrays are explained properly in Chapter 1.',
      fnArgs,
      'argc is 1',
    ),
    watch('Run it and trace the calls by hand: larger(3, 9) returns 9, and sum_to(4) is 4 + sum_to(3), which unfolds down to sum_to(0), the base case. Change sum_to(4) to sum_to(10) and predict the result before you run it.'),
    gotcha('Falling off the end of a function that should return a value is a bug: clang warns [-Wreturn-type], and using the result is undefined behaviour. Only main may skip the return, where it means `return 0;`. Make sure every path through a non-void function ends in a return, and give every recursion a base case.'),
    recap(
      'A function has a return type, a name and typed parameters; declare it, with a prototype, before anything calls it.',
      'Arguments are copied, so the callee cannot change the caller\'s variable; write (void) for no parameters.',
      'static hides a function in its file or keeps a local alive between calls; recursion needs a base case; main may take argc and argv.',
    ),
  ],

  'c-arrays': [
    guess('What does this print?', P('int a[3] = {10, 20, 30};', 'printf("%d\\n", a[1]);'), ['10', '20', '30'], 1, 'Indexes count from 0, so a[0] is 10 and a[1] is the second element, 20.', '20'),
    explain(
      'Indexing from zero',
      'An array is a row of boxes of the same type, side by side in memory. `int scores[4]` makes four ints; its elements are `scores[0]` to `scores[3]`, so the valid indexes run from 0 to the length minus one. Each element is an ordinary variable: read it, or assign to it. The length is part of the type and fixed. The program prints `90 85` and then `80`.',
      arrIndex,
      '90 85\n80',
    ),
    explain(
      'Initialisers',
      'Braces give starting values. If you list fewer than the length, the rest become 0, so `{1, 2}` in an array of 5 gives `1 2 0 0 0`, and `{0}` zeroes everything. `[2] = 7` sets only element 2 (a designated initialiser), and a value after it goes to element 3. With empty brackets the compiler counts the values for you: `d[] = {4, 5, 6}` has 3 elements. Without an initialiser a local array holds garbage. C23 also allows `{}`; `{0}` works in every version. The program prints `1 2 0 0 0 | 0 | 0 0 7 0 0 | 6`.',
      arrInit,
      '1 2 0 0 0 | 0 | 0 0 7 0 0 | 6',
    ),
    explain(
      'Finding the length',
      'An array does not store its own length. Inside the function that declares it, you can compute the count: `sizeof a` is the whole array in bytes and `sizeof a[0]` is one element, so `sizeof a / sizeof a[0]` is the number of elements. The result is a `size_t`, an unsigned type, so the loop counter is a size_t too. Do not write the number 6 in the loop: if the array grows, the loop follows. The program prints `6 items, sum 23`.',
      arrSize,
      '6 items, sum 23',
    ),
    explain(
      'No bounds checking',
      'C never checks an index. Writing `a[6]` on a 6-element array compiles, and at run time the program touches memory that is not part of the array: it may crash, print garbage, change an unrelated variable, or appear to work. The C standard calls this undefined behaviour. Python raises IndexError and Java throws an exception; C trusts you. So keep every index in `0` to `length - 1`: write `i < n`, never `i <= n`. Off-by-one loops are among the most common C bugs.',
    ),
    explain(
      'Two dimensions',
      'An array of arrays is a grid: `int grid[2][3]` has 2 rows of 3 ints, and `grid[1][0]` means row 1, column 0. The inner braces fill one row each. Memory holds the rows one after the other. A nested for loop visits every cell: the outer counter picks the row and the inner one the column. The program prints `4 3 21`: the first number of row 1, the last of row 0, and the sum of all six.',
      arr2d,
      '4 3 21',
    ),
    explain(
      'Arrays and functions',
      'An array does not know its length, and neither does a function that receives it. So a function that takes an array also takes the count as another parameter, and `const` promises the function will not change the elements. The parameter `const int a[]` is explained fully in Chapter 1. The caller passes the array name `v`. The program prints `50`. Never compute the length inside the function from `sizeof`; that gives a wrong answer, as Chapter 1 shows.',
      arrFn,
      '50',
    ),
    watch('Run it and follow the loop: it starts with the first temperature as the best so far and replaces it whenever a later one is higher. The length is computed with sizeof, not typed in. Change the array to hold 7 values and run it again: nothing else needs to change.'),
    gotcha('Whole arrays cannot be assigned or compared: after `int b[3];`, the line `b = a;` is a compile error, and `a == b` does not compare contents. Copy element by element with a loop. And remember the index limit: for 5 elements, the last valid index is 4.'),
    recap(
      'An array is a fixed-size row of same-type elements; indexes run from 0 to length - 1.',
      'Braces initialise: missing values become 0, `[2] = 7` picks an element, `sizeof a / sizeof a[0]` counts them.',
      'C does not check indexes, and an array does not carry its length: pass the count to functions yourself.',
    ),
  ],
};
