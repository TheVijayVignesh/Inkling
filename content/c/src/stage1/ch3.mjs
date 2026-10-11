// C Chapter 3 · Numbers, undefined behaviour and storage (WP-C-23). Lessons (steps and sources) live in each entry's `lesson`.
// predict_output keys are filled by the build from a real WASM run (src/keys.json). Undefined behaviour is never run: it is taught
// as prose, compile verdicts and "the standard says" (verify.reasoning); fix-the-bug checks are verified by the corrected program.
// Sizes quoted are the runner's (wasm32, ILP32: int 4, long 4, pointer 4, long long 8) and labelled as such.
import { po, mcq, multi, sa, fix, guess, reasoned, explain, explainErr, watch, gotcha, recap, cpp, ref } from '../lib.mjs';

// R`...` keeps backslashes (C escapes such as \n) and drops the first and last newline: C source without JS escaping.
const R = (s, ...v) => String.raw(s, ...v).replace(/^\n|\n$/g, '');
const E = [];
export default E;

// ------------------------------------------------------------ c-integers
E.push({
  concept: 'c-integers',
  lesson: {
    mentalModel:
      'Integer types have implementation-defined sizes (char is 1 byte, int is 4 here, long is 4 here and 8 on 64-bit Linux), so use <stdint.h> types when the width matters. In arithmetic, anything narrower than int is first promoted to int, then both operands are converted to a common type; when signed meets unsigned of the same rank the signed value becomes unsigned. Converting to an unsigned type wraps modulo 2 to the width; unsigned arithmetic wraps; signed overflow is undefined, so check before you add.',
    snippet: R`
#include <stdint.h>
#include <stdio.h>

int main(void) {
  uint8_t small = 250;
  small = small + 10;
  uint32_t big = 0;
  big = big - 1;
  printf("%d %u\n", small, (unsigned)big);
  return 0;
}`,
    gotcha: 'Unsigned arithmetic wraps by definition and signed arithmetic does not: a signed overflow is undefined behaviour, not a wrap. Neither warns. Comparisons and subtractions that mix signed and unsigned values are where wrong answers come from.',
    sources: [
      cpp('language/conversion', 'Implicit conversions: promotions and usual arithmetic conversions'),
      cpp('language/arithmetic_types', 'Arithmetic types and data models'),
      cpp('language/operator_arithmetic', 'Arithmetic operators: overflow'),
      ref('SEI CERT INT32-C: ensure signed integer operations do not overflow', 'https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/rules/integers-int/int32-c'),
    ],
    steps: [
      guess(
        'Two small unsigned numbers are added and printed as an int. What does this print?',
        R`
#include <stdint.h>
#include <stdio.h>

int main(void) {
  uint8_t a = 200, b = 100;
  printf("%d\n", a + b);
  return 0;
}`,
        ['44', '300', '200'],
        1,
        'Before the addition both operands are promoted to int, because anything narrower than int always is. 200 + 100 is computed in int and is 300. It would only become 44 if you stored it back into a uint8_t, which keeps just the low 8 bits.',
        '300',
      ),
      explain(
        'Sizes, limits and fixed-width types',
        'The standard only fixes minimums: char is 1 byte, short at least 16 bits, int at least 16, long at least 32, long long at least 64. Real sizes vary, so <limits.h> gives the actual limits (INT_MAX, CHAR_BIT) and <stdint.h> gives exact-width types such as int8_t, uint32_t and int64_t. Use those when a format or a calculation needs a certain width. On this runner int is 32 bits. The program prints `2147483647 4294967295`, then `-128 255`, then `4 8`.',
        R`
#include <limits.h>
#include <stdint.h>
#include <stdio.h>

int main(void) {
  printf("%d %u\n", INT_MAX, UINT_MAX);
  printf("%d %d\n", INT8_MIN, (int)UINT8_MAX);
  printf("%zu %zu\n", sizeof(int32_t), sizeof(int64_t));
  return 0;
}`,
        '2147483647 4294967295\n-128 255\n4 8',
      ),
      explain(
        'Integer promotion',
        'C does no arithmetic on types narrower than int. In any expression, a char, short, uint8_t or bool operand is first promoted to int (to unsigned int only if int cannot hold every value). So a + b with two uint8_t is computed as int, and 250 + 10 is 260, not a wrapped byte. Only when the result is stored back into a narrower unsigned variable is it reduced modulo 256. The same holds for short * short: an int result. Python and Java have a similar widening, but a byte there does not silently wrap. The program prints `260 4`.',
        R`
#include <stdint.h>
#include <stdio.h>

int main(void) {
  uint8_t a = 250, b = 10;
  int wide = a + b;
  uint8_t narrow = a + b;
  printf("%d %d\n", wide, narrow);
  return 0;
}`,
        '260 4',
      ),
      explain(
        'The usual arithmetic conversions',
        'When two operands of different types meet, they are converted to a common type: any floating type wins; otherwise both are promoted, and if one is unsigned and has at least the rank of the other, the signed one becomes unsigned. So -1 < 1u converts -1 to a huge unsigned number, and the answer is 0 (false). The same trap is strlen(s) - strlen(t): unsigned, so never negative. And `for (size_t i = n - 1; i >= 0; i--)` never ends, because i is never below 0; count down with `for (size_t i = n; i-- > 0; )`. clang warns with -Wsign-compare, as it does here. The program prints `0 1`, then `4294967295`.',
        R`
#include <stdio.h>

int main(void) {
  int neg = -1;
  unsigned one = 1;
  printf("%d %d\n", neg < one, neg < 1);
  printf("%u\n", neg + 0u);
  return 0;
}`,
        { output: '0 1\n4294967295', allowWarnings: true },
      ),
      explain(
        'Conversions and narrowing',
        'Converting to an unsigned type is always defined: the value is reduced modulo 2 to the width, so (unsigned char)300 is 44 and (unsigned)-1 is the largest unsigned. Converting an out-of-range value to a signed type is implementation-defined, so avoid it. Converting a floating value to an integer drops the fraction toward zero, and is undefined if the result does not fit. abs(INT_MIN) is undefined too, because +2147483648 does not fit. Use an explicit cast and a wide enough type to show intent. The program prints `4294967295 44 3 -3`.',
        R`
#include <stdio.h>

int main(void) {
  int big = 300;
  unsigned char low = (unsigned char)big;
  double up = 3.99, down = -3.99;
  printf("%u %d %d %d\n", (unsigned)-1, low, (int)up, (int)down);
  return 0;
}`,
        '4294967295 44 3 -3',
      ),
      explain(
        'Overflow-safe arithmetic, and data models',
        'Check before you compute: for ints with b >= 0, a + b overflows exactly when a > INT_MAX - b, and a size computation n * size is safe only if n <= SIZE_MAX / size. Unsigned wrap is defined, so those tests are reliable. C23 adds <stdckdint.h>, where ckd_add(&r, a, b) does it for you. Sizes also depend on the data model: ILP32 (this runner, wasm32) has 4-byte int, long and pointers; LP64 (64-bit Linux, macOS) has an 8-byte long and pointers; LLP64 (64-bit Windows) keeps long at 4 but pointers at 8. The program prints `5 0`.',
        R`
#include <limits.h>
#include <stdio.h>

int add_checked(int a, int b, int *out) {
  if (b > 0 && a > INT_MAX - b) return 0;
  *out = a + b;
  return 1;
}

int main(void) {
  int r = 0;
  int ok = add_checked(2, 3, &r);
  printf("%d ", r);
  printf("%d\n", add_checked(INT_MAX, 1, &r) && ok);
  return 0;
}`,
        '5 0',
      ),
      watch('Run it. small starts at 250, and small + 10 is computed as an int, 260, then stored back into one byte, which keeps 260 modulo 256, 4. The unsigned big goes from 0 to the largest value, and no error is reported for either.'),
      gotcha('Do not assume sizes: long is 4 bytes on this runner and Windows, 8 on 64-bit Linux and macOS. Use int32_t, int64_t and size_t when the width matters. If you know Java: its int is always 32 bits and it has no unsigned int or long; here both facts are untrue.'),
      recap(
        'Types narrower than int are promoted to int before arithmetic. Mixed signed and unsigned operands become unsigned, so -1 < 1u is false.',
        'Conversion to an unsigned type wraps (defined); an out-of-range conversion to signed is implementation-defined; signed overflow is undefined. Test a > INT_MAX - b before adding, and n <= SIZE_MAX / size before multiplying.',
        'ILP32, LP64 and LLP64 differ in the sizes of long and pointers. Use <stdint.h> types when width matters.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'Two bytes are added, once into an int and once back into a byte. What does this program print?', R`
#include <stdint.h>
#include <stdio.h>

int main(void) {
  uint8_t x = 250, y = 30;
  int s = x + y;
  uint8_t t = x + y;
  printf("%d %d\n", s, t);
  return 0;
}`, ['The sum is computed in int; only the store into t narrows it.']),
    po('b', 2, 'A signed number is added to an unsigned one of the same width. What does this program print?', R`
#include <stdint.h>
#include <stdio.h>

int main(void) {
  uint32_t u = 3;
  int32_t i = -5;
  printf("%u\n", (unsigned)(u + i));
  return 0;
}`, ['The int operand is converted to the unsigned type before adding.']),
    po('c', 3, 'Values are converted in three different ways. What does this program print?', R`
#include <stdint.h>
#include <stdio.h>

int main(void) {
  double d = -2.9;
  int a = (int)d;
  unsigned char b = (unsigned char)-1;
  uint8_t c = 255;
  c++;
  printf("%d %d %d\n", a, b, c);
  return 0;
}`, ['Truncation drops the fraction toward zero; unsigned conversion wraps modulo 256.']),
    mcq('d', 3, 'This loop should print the items of a 3-element array from the last to the first, but it never ends. Why?\n```c\nfor (size_t i = n - 1; i >= 0; i--) {\n  printf("%d ", a[i]);\n}\n```', ['i is unsigned, so i >= 0 is always true: after 0 it wraps to the largest size_t', 'n - 1 is negative, so the loop never starts', 'printf resets the counter', 'size_t cannot be decremented'], 0, ['What is the smallest value an unsigned type can hold, and what does i-- do at that value?'], {
      checks: [
        { code: R`
#include <stdio.h>

int main(void) {
  size_t i = 0;
  i--;
  printf("%d %d\n", i >= 0, i == (size_t)-1);
  return 0;
}`, allowWarnings: true, output: '1 1' },
        { code: R`
#include <stdio.h>

int main(void) {
  int a[3] = {5, 6, 7};
  size_t n = 3;
  for (size_t i = n; i-- > 0; ) printf("%d ", a[i]);
  printf("\n");
  return 0;
}`, output: '7 6 5 ' },
      ],
    }),
    mcq('e', 3, 'Which statement about the sizes of integer types holds in all three common data models, ILP32, LP64 and LLP64?', ['long is 8 bytes', 'Pointers are 8 bytes', 'int is 4 bytes', 'long long is 4 bytes'], 2, ['int is 4 bytes in ILP32, LP64 and LLP64; see the part on data models.'], {
      reasoning: 'cppreference arithmetic types, data models table: ILP32 is 4/4/4, LP64 is 4/8/8, LLP64 is 4/4/8 for int/long/pointer, and long long is 8 bytes in all three. Only the int size is the same in each.',
    }),
    fix('f', 3, 'The program should say that "tea" is not longer than "coffee", but it says it is longer. Which line has the bug? Repair it.', R`
#include <stdio.h>
#include <string.h>

int main(void) {
  const char *a = "tea", *b = "coffee";
  if (strlen(a) - strlen(b) > 0) printf("longer\n");
  else printf("not longer\n");
  return 0;
}`, [6], { line: 6, text: '  if (strlen(a) > strlen(b)) printf("longer\\n");' }, 'not longer', ['strlen returns an unsigned type. What is 3 minus 6 in unsigned arithmetic?']),
    sa('g', 4, 'What is the type of `a * b` when a and b are both `short`? Answer with the type name.', ['int'], 'text', ['Integer promotion applies to both operands before the multiplication.'], {
      checks: [{ code: R`
#include <stdio.h>

int main(void) {
  short a = 3, b = 4;
  puts(_Generic(a * b, int: "int", short: "short", default: "other"));
  return 0;
}`, output: 'int' }],
    }),
    mcq('h', 4, 'Both a and b are non-negative ints. Which test detects that `a + b` would overflow, without overflowing itself?', ['a + b < a', 'a + b > INT_MAX', 'a > INT_MAX - b', '(a + b) / 2 < 0'], 2, ['The test itself must be computed with values that cannot overflow.'], {
      checks: [{ code: R`
#include <limits.h>
#include <stdio.h>

int main(void) {
  int a = INT_MAX, b = 1;
  printf("%d %d\n", a > INT_MAX - b, 5 > INT_MAX - b);
  return 0;
}`, output: '1 0' }],
      reasoning: 'The other three tests compute a + b first, which is already the signed overflow, undefined behaviour (cppreference operator_arithmetic, SEI CERT INT32-C). INT_MAX - b cannot overflow when b is non-negative.',
    }),
  ],
});

// ------------------------------------------------------------ c-floats
E.push({
  concept: 'c-floats',
  lesson: {
    mentalModel:
      'float and double store binary fractions with a fixed number of significant bits (about 7 and 15 decimal digits), so most decimal fractions such as 0.1 are stored approximately and results differ from the decimal you expect. Compare with a tolerance, not ==. NaN is unequal to everything, itself included; division by zero in floating point gives infinity or NaN, not a crash. Converting to int truncates toward zero. In integer division the fraction is gone before any floating conversion.',
    snippet: R`
#include <math.h>
#include <stdio.h>

int main(void) {
  double total = 0.0;
  for (int i = 0; i < 3; i++) total += 0.1;
  printf("%d %d\n", total == 0.3, fabs(total - 0.3) < 1e-9);
  return 0;
}`,
    gotcha: 'Exact equality on floating-point results is almost always a bug. The values look equal when printed with %f because it rounds to six decimals, but their bits differ.',
    sources: [
      cpp('language/arithmetic_types', 'Floating-point types'),
      cpp('numeric/math/fabs', 'fabs'),
      cpp('numeric/math/isnan', 'isnan'),
      cpp('io/fprintf', 'printf: %f, %e, %g'),
    ],
    steps: [
      guess(
        'The division happens before the assignment. What does this print?',
        R`
#include <stdio.h>

int main(void) {
  double x = 9 / 2;
  double y = 9 / 2.0;
  printf("%.1f %.1f\n", x, y);
  return 0;
}`,
        ['4.5 4.5', '4.0 4.5', '4.5 4.0'],
        1,
        'Both 9 and 2 are ints in the first line, so the division is an integer division and gives 4; only then is 4 converted to the double 4.0. In the second line 2.0 is a double, so 9 is converted and the division is 4.5.',
        '4.0 4.5',
      ),
      explain(
        'Binary fractions are approximate',
        'A double stores a number as a sign, an exponent and 53 significant bits, in the IEEE 754 format. Fractions such as one half or one quarter are exact in binary, but 0.1 is a repeating binary fraction, rounded when stored. So 0.1 + 0.2 is the double nearest to 0.30000000000000004, which is not the double that 0.3 is. Printing with %.17g shows enough digits to see it. Python and JavaScript doubles behave the same. The program prints `0.30000000000000004 0`.',
        R`
#include <stdio.h>

int main(void) {
  double a = 0.1 + 0.2;
  printf("%.17g %d\n", a, a == 0.3);
  return 0;
}`,
        '0.30000000000000004 0',
      ),
      explain(
        'Compare with a tolerance',
        'Because results carry tiny rounding errors, test whether two values are close: fabs(a - b) < eps, where eps fits the size of the numbers (1e-9 for values near 1; for large values scale it, or compare relative to their size). fabs and the other maths functions live in <math.h>; on many systems you also link the maths library with -lm. Adding 0.1 ten times gives a value just below 1. The program prints `0 1`.',
        R`
#include <math.h>
#include <stdio.h>

int main(void) {
  double s = 0.0;
  for (int i = 0; i < 10; i++) s += 0.1;
  printf("%d %d\n", s == 1.0, fabs(s - 1.0) < 1e-9);
  return 0;
}`,
        '0 1',
      ),
      explain(
        'Infinity and NaN',
        'Floating-point division by zero does not crash: a nonzero value divided by 0.0 is infinity, and 0.0 / 0.0 is NaN, "not a number". NaN is unequal to everything, itself included, so x == x is false for a NaN. Test it with isnan and infinity with isinf, from <math.h>; both return a nonzero value, not necessarily 1. Integer division by zero is different: it is undefined behaviour. The zero below comes from a variable. The program prints `0 1 1`.',
        R`
#include <math.h>
#include <stdio.h>

int main(void) {
  double zero = 0.0;
  double nan_value = zero / zero;
  double inf_value = 1.0 / zero;
  printf("%d %d ", nan_value == nan_value, isnan(nan_value) != 0);
  printf("%d\n", isinf(inf_value) != 0);
  return 0;
}`,
        '0 1 1',
      ),
      explain(
        'Printing, float to int, and float versus double',
        '%f prints six decimals by default, %.2f two, %e uses an exponent, and %g picks the shorter form and drops trailing zeros, using an exponent when the exponent is below -4 or at least 6. A conversion to int drops the fraction toward zero. A float has 24 significant bits, so above 16777216 not every integer exists. When you pass a float to printf it is promoted to double, so %f suits both. The first program line prints `3.500000 3.14 0.0001 1.234568e+04`; the second prints `-2 4 8`.',
        R`
#include <stdio.h>

int main(void) {
  printf("%f %.2f %g %e\n", 3.5, 3.14159, 0.0001, 12345.678);
  printf("%d %zu %zu\n", (int)-2.7, sizeof(float), sizeof(double));
  return 0;
}`,
        '3.500000 3.14 0.0001 1.234568e+04\n-2 4 8',
      ),
      watch('Run it. The first number is 0 because the sum is not bit-for-bit 0.3; the second is 1 because the difference is far below the tolerance. Change 1e-9 to 1e-20 and see the answer flip.'),
      gotcha('Do not use floating-point for money or counters you compare for equality. If you know Python, its float is the same IEEE double.'),
      recap(
        'Doubles are binary fractions with about 15 significant digits: 0.1 is not exact, so 0.1 + 0.2 != 0.3. Compare with fabs(a - b) < eps.',
        'Float division by zero gives inf or NaN; NaN is unequal to itself; use isnan and isinf. Integer division by zero is undefined.',
        'int / int divides as integers before any conversion. (int)x truncates toward zero. printf promotes float to double.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'Integer and floating division are mixed. What does this program print?', R`
#include <stdio.h>

int main(void) {
  printf("%d %.2f %.2f\n", 11 / 4, 11 / 4.0, (double)11 / 4);
  return 0;
}`, ['A double operand makes the whole division floating.']),
    po('b', 2, 'Two sums are compared with ==. What does this program print?', R`
#include <stdio.h>

int main(void) {
  double a = 0.5 + 0.25;
  double b = 0.1 * 3;
  printf("%d %d\n", a == 0.75, b == 0.3);
  return 0;
}`, ['One half and one quarter are exact in binary; 0.1 is not.']),
    po('c', 3, 'A NaN is compared in four ways. What does this program print?', R`
#include <stdio.h>

int main(void) {
  double z = 0.0;
  double n = z / z;
  printf("%d %d %d %d\n", n == n, n != n, n < 1, n > 1);
  return 0;
}`, ['Every ordered comparison with a NaN is false; only != is true.']),
    mcq('d', 3, 'Why should you compare doubles with a small tolerance instead of ==?', ['Results of decimal arithmetic are rounded in binary, so values that should be equal can differ by tiny amounts', 'Doubles cannot be compared at all', 'The == operator on doubles is undefined behaviour', 'Doubles are stored in decimal with a limited number of digits'], 0, ['Think of 0.1 + 0.2.'], {
      checks: [{ code: R`
#include <math.h>
#include <stdio.h>

int main(void) {
  double d = 0.1 * 3 - 0.3;
  printf("%d %d\n", d != 0.0, fabs(d) < 1e-12);
  return 0;
}`, output: '1 1' }],
    }),
    fix('e', 3, 'Ten tenths should make exactly one, so the program should print `equal`, but it prints `different`. Which line has the bug? Repair it.', R`
#include <math.h>
#include <stdio.h>

int main(void) {
  double s = 0.0;
  for (int i = 0; i < 10; i++) s += 0.1;
  if (s == 1.0) printf("equal\n");
  else printf("different\n");
  return 0;
}`, [7], { line: 7, text: '  if (fabs(s - 1.0) < 1e-9) printf("equal\\n");' }, 'equal', ['Test whether the sum is close to 1, not whether it is identical.']),
    sa('f', 4, 'A float f holds 16777216.0f (2 to the 24th power). What does `f + 1.0f == f` evaluate to, 1 or 0?', ['1'], 'number', ['A float has 24 significant bits; is 16777217 one of the values it can store?'], {
      checks: [{ code: R`
#include <stdio.h>

int main(void) {
  float f = 16777216.0f;
  printf("%d\n", f + 1.0f == f);
  return 0;
}`, output: '1' }],
    }),
    po('g', 4, 'Three printf conversions and a cast to int. What does this program print?', R`
#include <stdio.h>

int main(void) {
  printf("%g %g %e %d\n", 1500000.0, 0.5, 0.00123, (int)-7.9);
  return 0;
}`, ['%g picks the shorter form, switching to an exponent for large values; (int) drops the fraction toward zero.']),
  ],
});

// ------------------------------------------------------------ c-ub
E.push({
  concept: 'c-ub',
  lesson: {
    mentalModel:
      'The standard describes the program’s behaviour in four ways. Implementation-defined: the compiler documents a choice (the size of int, whether plain char is signed). Unspecified: several results are allowed and nothing is documented (the order in which function arguments are evaluated). Undefined: the standard puts no requirement on the program at all, and the compiler may assume it never happens. Undefined behaviour is not a crash; it may crash, appear to work, or be optimised into something else. So the question "what does this print?" only has an answer for defined behaviour.',
    snippet: R`
#include <limits.h>
#include <stdio.h>

int main(void) {
  printf("%d %d\n", CHAR_BIT, -8 >> 1);
  return 0;
}`,
    gotcha: 'Undefined behaviour is not "a crash I will notice". The same program can print the right answer today and something else after a compiler update, an optimisation flag, or a change of data. If you know Java or Python: there is no exception for it; the language simply stops promising anything.',
    sources: [
      cpp('language/behavior', 'Undefined, unspecified and implementation-defined behavior'),
      cpp('language/operator_arithmetic', 'Arithmetic operators: overflow, division, shifts'),
      ref('ISO C draft N3220 (C23 working draft): Annex J, portability issues', 'https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf'),
    ],
    steps: [
      guess(
        'The && operator decides whether to run its right side. What does this print?',
        R`
#include <stdio.h>

int f(void) { puts("f"); return 0; }
int g(void) { puts("g"); return 1; }

int main(void) {
  if (f() && g()) puts("both");
  else puts("no");
  return 0;
}`,
        ['f, g, no', 'f, no', 'g, f, no'],
        1,
        '&& evaluates its left operand first and stops if it is false, so g is never called. This order is one of the few the language guarantees. Most others, such as the order of the arguments in a call, are not guaranteed, and this lesson is about telling the two kinds apart.',
        'f\nno',
      ),
      explain(
        'Four kinds of "not fixed"',
        'Implementation-defined: the compiler must document its choice, for example how many bits are in a byte or whether right-shifting a negative number keeps the sign. Unspecified: the standard allows two or more results and nothing says which; the evaluation order of function arguments is the classic one. Undefined behaviour (UB): no requirement at all. Locale-specific is implementation-defined that depends on the locale. The program prints `8 -4` on this runner, but both numbers are choices the implementation makes.',
        R`
#include <limits.h>
#include <stdio.h>

int main(void) {
  printf("%d %d\n", CHAR_BIT, -8 >> 1);
  return 0;
}`,
        '8 -4',
      ),
      explain(
        'A catalogue of undefined behaviour',
        'Annex J of the C standard lists the cases. The ones you meet daily: signed integer overflow, integer division by zero, shifting by a negative amount or by the width of the type or more, reading or writing outside an object, dereferencing NULL or a dangling pointer, reading an uninitialised local, modifying a string literal or a const object, two unsequenced writes to one variable (i = i++), a data race, and passing free a pointer it did not allocate. Compilers often warn but must still compile. The function below is never called; clang warns `division by zero is undefined` and main prints `not called`.',
        R`
#include <stdio.h>

int never_called(void) {
  return 1 / 0;
}

int main(void) {
  puts("not called");
  return 0;
}`,
        { output: 'not called', exit: 0, allowWarnings: true },
      ),
      explain(
        'UB is not a crash',
        'When the standard imposes no requirements, anything is allowed: a crash, garbage, the "expected" result, or a different result next week. Optimisers go further: since correct programs never overflow a signed int, the compiler may treat x + 1 > x as always true, and delete a later check such as `if (a + b < a)` meant to catch overflow. At -O0, as here, you might see the "expected" wraparound, which proves nothing. The function below is defined for small values; the program prints `1`. Calling it with INT_MAX would be undefined behaviour.',
        R`
#include <stdio.h>

int bigger(int x) {
  return x + 1 > x;
}

int main(void) {
  printf("%d\n", bigger(5));
  return 0;
}`,
        '1',
      ),
      explain(
        'Unspecified order, and what is guaranteed',
        'In f() + g() the standard does not say which call happens first, and in printf("%d %d", a(), b()) the arguments may be evaluated in either order: that is unspecified. Writing a variable twice without a sequence point between, as in i = i++ + 1, is undefined. Only a few operators fix an order: && || ?: and the comma operator, and the end of a full statement. The safe fix is to separate the steps into statements. The program prints `1 2`. Because UB and unspecified results have no single answer, this course never asks you to predict their output.',
        R`
#include <stdio.h>

int n = 0;
int next(void) { return ++n; }

int main(void) {
  int a = next();
  int b = next();
  printf("%d %d\n", a, b);
  return 0;
}`,
        '1 2',
      ),
      explain(
        'Plain char: an implementation choice',
        'Whether a plain char is signed is implementation-defined. On this runner (clang for wasm32) it is signed, on many ARM Linux systems it is unsigned. So (char)200 is -56 here and 200 there. Anything that depends on it should say what it means: use unsigned char for bytes, as the string functions and <ctype.h> expect, and int for the result of getchar. The program prints `-56` on this runner and a different number elsewhere, which is why you never rely on it.',
        R`
#include <stdio.h>

int main(void) {
  char c = (char)200;
  unsigned char u = 200;
  printf("%d %d\n", c, u);
  return 0;
}`,
        '-56 200',
      ),
      watch('Run it. The two numbers come from choices the implementation made and documented: the width of a byte, and what a right shift of a negative number does. Neither is undefined, and neither is the same on every compiler.'),
      gotcha('You cannot test your way out of undefined behaviour. A program that passed every test may still contain it, and it can break when the compiler, the flags or the platform change. Avoid it by knowing the list.'),
      recap(
        'Implementation-defined results are documented choices; unspecified ones are not documented and may vary; undefined behaviour has no requirements at all.',
        'Common UB: signed overflow, division by zero, bad shifts, out-of-bounds, NULL or dangling dereference, uninitialised reads, unsequenced double writes. It is not necessarily a crash.',
        'Only && || ?: , and full-statement ends fix an evaluation order. Predicting output is only valid for defined behaviour.',
      ),
    ],
  },
  questions: [
    mcq('a', 1, 'The number of bits in an int is which kind of behaviour?', ['Undefined behaviour', 'Unspecified behaviour', 'Implementation-defined behaviour', 'Locale-specific behaviour'], 2, ['The compiler documents the answer, and the answer is the same on every run.'], {
      reasoning: 'cppreference behavior: implementation-defined behaviour is unspecified behaviour where each implementation documents how the choice is made (for example the number of bits in a byte); sizeof(int) and the range of int are documented in the compiler’s limits.h.',
    }),
    mcq('b', 2, 'What does clang do with `int f(void) { return 1 / 0; }`?', ['Refuses to compile it, since the division is obviously invalid', 'Compiles it, with a warning that the division by zero is undefined', 'Compiles it silently', 'Compiles it and always returns 0'], 1, ['The standard does not require a compiler to reject undefined behaviour.'], {
      checks: [{ code: R`
#include <stdio.h>

int f(void) {
  return 1 / 0;
}

int main(void) {
  puts("f is never called");
  return 0;
}`, allowWarnings: true, output: 'f is never called' }],
      reasoning: 'cppreference behavior: compilers must diagnose syntax errors and constraint violations, but diagnostics for undefined behaviour are not otherwise required; clang reports division by zero is undefined as a warning (shown by the lesson example).',
    }),
    po('c', 2, 'The operators && and || fix their order of evaluation. What does this program print?', R`
#include <stdio.h>

int t(const char *name, int v) {
  printf("%s", name);
  return v;
}

int main(void) {
  int r = (t("A", 0) && t("B", 1)) || t("C", 1);
  printf(" %d\n", r);
  return 0;
}`, ['The parenthesised && runs first, and each operator stops as soon as its result is known.']),
    mcq('d', 3, 'Which statement is true about a program that executes undefined behaviour?', ['It always crashes with a message', 'The standard places no requirement on what it does', 'It always produces the same wrong result', 'It is rejected by the compiler'], 1, ['Think about what "undefined" means for the people who write compilers.'], {
      reasoning: 'cppreference behavior and the C standard definition of undefined behaviour: no requirements are imposed; the result can be a crash, garbage, the expected result, or removal of code by the optimiser.',
    }),
    fix('e', 3, 'The program should print the byte value 200 on every compiler, but on this runner it prints -56. Which line has the bug? Repair it.', R`
#include <stdio.h>

int main(void) {
  char byte = (char)200;
  printf("%d\n", byte);
  return 0;
}`, [4], { line: 4, text: '  unsigned char byte = 200;' }, '200', ['Is plain char signed? That is the compiler’s choice.']),
    sa('f', 4, 'The order in which the arguments of a function call are evaluated is undefined, unspecified or implementation-defined? Answer with one word.', ['unspecified', 'Unspecified'], 'text', ['The standard allows several orders and does not require the compiler to say which.'], {
      reasoning: 'C17 6.5.2.2p10: there is a sequence point before the actual call, but the order of evaluation of the function designator, the arguments and the subexpressions within them is unspecified; cppreference behavior gives the order of evaluation as the example of unspecified behaviour.',
    }),
    mcq('g', 4, 'Why does this course never ask "what does this program print?" for code with signed integer overflow?', ['Because the output is always zero', 'Because the compiler refuses to run it', 'Because it prints different digits on each run', 'Because the standard allows any behaviour, so there is no single correct answer'], 3, ['A question about output needs the language to promise an output.'], {
      reasoning: 'Signed overflow is undefined behaviour (cppreference operator_arithmetic); with no requirements, every output (or none) is conforming, so a predict-the-output question has no right answer.',
    }),
    mcq('h', 4, 'Which of these expressions, on a 32-bit int, is undefined behaviour?', ['UINT_MAX + 1', 'INT_MAX + 1', '(char)200', '-8 >> 1'], 1, ['Three of them have a defined or documented result; one overflows a signed type.'], {
      checks: [{ code: R`
#include <limits.h>
#include <stdio.h>

int main(void) {
  printf("%u %d %d\n", UINT_MAX + 1, (char)200, -8 >> 1);
  return 0;
}`, allowWarnings: true, output: '0 -56 -4' }],
      reasoning: 'C17 6.5p5: signed integer overflow is undefined; unsigned arithmetic wraps (6.2.5p9); converting to a signed type that cannot hold the value is implementation-defined (6.3.1.3p3), as is right-shifting a negative value (6.5.7p5). The check runs the three defined or implementation-defined ones.',
    }),
  ],
});

// ------------------------------------------------------------ c-bits
E.push({
  concept: 'c-bits',
  lesson: {
    mentalModel:
      'The bit operators & | ^ ~ work on every bit of their operands separately. A mask is a number with the bits you care about set: set with |= mask, clear with &= ~mask, toggle with ^= mask, test with (x & mask) != 0, and 1u << n builds the mask for bit n. Do bit work on unsigned types: a shift by a negative amount, or by the width or more, is undefined, and so is shifting a 1 into the sign bit of an int. Shifts and masks read and write bytes the same way on every machine, unlike pointer casts.',
    snippet: R`
#include <stdio.h>

int main(void) {
  unsigned flags = 0;
  flags |= 1u << 3;
  flags |= 1u << 0;
  flags &= ~(1u << 0);
  printf("%u %d\n", flags, (flags & (1u << 3)) != 0);
  return 0;
}`,
    gotcha: 'Precedence bites: == binds tighter than &, so x & m == 0 means x & (m == 0). Always parenthesise a masked test as (x & m) == 0.',
    sources: [
      cpp('language/operator_arithmetic', 'Arithmetic operators: bitwise and shift operators'),
      ref('SEI CERT INT34-C: do not shift by a negative or too large amount', 'https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/rules/integers-int/int34-c'),
      ref('ISO C draft N3220 (C23 working draft), 6.5.8 Bitwise shift operators (6.5.7 in C17)', 'https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf'),
    ],
    steps: [
      guess(
        'Each bit of the two numbers is combined on its own. What does this print, in hexadecimal?',
        R`
#include <stdio.h>

int main(void) {
  printf("%x %x %x\n", 0xF0 & 0x3C, 0xF0 | 0x3C, 0xF0 ^ 0x3C);
  return 0;
}`,
        ['30 fc cc', 'f0 3c cc', '30 ff 3c'],
        0,
        'In binary 0xF0 is 11110000 and 0x3C is 00111100. AND keeps bits set in both (00110000 = 0x30), OR keeps bits set in either (11111100 = 0xFC), XOR keeps bits set in exactly one (11001100 = 0xCC).',
        '30 fc cc',
      ),
      explain(
        'The operators, on unsigned numbers',
        'Hexadecimal is the natural way to write bit patterns, since one digit is four bits. The operators: & (both), | (either), ^ (exactly one), ~ (flip every bit), << and >> (move bits left or right). A ~ flips all the bits of the type, so mask the result when you want fewer: ~a & 0xFF keeps one byte. Use unsigned operands, because right-shifting a negative number is implementation-defined. The program prints `30 fc cc f`.',
        R`
#include <stdio.h>

int main(void) {
  unsigned a = 0xF0, b = 0x3C;
  printf("%x %x %x ", a & b, a | b, a ^ b);
  printf("%x\n", ~a & 0xFFu);
  return 0;
}`,
        '30 fc cc f',
      ),
      explain(
        'Masks: set, clear, toggle, test',
        'To work on one bit, build a mask: bit n is 1u << n. Set it with flags |= mask; clear it with flags &= ~mask; toggle it with flags ^= mask; test it with (flags & mask) != 0 (== and != bind tighter than & ^ |, so keep the brackets). A flag set is a group of such bits in one integer, as in the flag enums from earlier. Start with 0x0A (binary 1010). Setting bit 2 gives 1110, clearing bit 1 gives 1100, toggling bit 0 gives 1101, which is 0xD. The program prints `d 1`: bit 3 is still set.',
        R`
#include <stdio.h>

int main(void) {
  unsigned flags = 0x0A;
  flags |= 1u << 2;
  flags &= ~(1u << 1);
  flags ^= 1u << 0;
  printf("%x %d\n", flags, (flags >> 3) & 1);
  return 0;
}`,
        'd 1',
      ),
      explain(
        'Shifts: what is allowed',
        'In E1 << E2 and E1 >> E2 the right operand must be at least 0 and less than the width of the promoted left operand, or the behaviour is undefined. Left-shifting a signed value into the sign bit is also undefined, so 1 << 31 is undefined for a 32-bit int while 1u << 31 is fine. Operands narrower than int are promoted first, so write (uint32_t)b << 24 for a byte. A rotate must avoid shifting by the full width: mask the counts. The program prints `1 1 12`.',
        R`
#include <stdint.h>
#include <stdio.h>

uint32_t rotl(uint32_t x, unsigned n) {
  n &= 31;
  return (x << n) | (x >> ((32 - n) & 31));
}

int main(void) {
  uint32_t hi = (uint32_t)1 << 31;
  printf("%u %x %x\n", (unsigned)(hi >> 31), (unsigned)rotl(hi, 1), (unsigned)rotl(0x12u, 0));
  return 0;
}`,
        '1 1 12',
      ),
      explain(
        'Idioms: counting bits and powers of two',
        'x & (x - 1) clears the lowest set bit of x, and x & -x (negating an unsigned value wraps) keeps only that bit, so a loop that repeats it until x is zero counts the set bits (popcount). It also tests for a power of two: such a number has one set bit, so x != 0 && (x & (x - 1)) == 0. Clang and gcc offer __builtin_popcount, __builtin_clz and __builtin_ctz as extensions; C23 adds <stdbit.h>, which this runner does not have. The program prints `5 1 0 1`: 0xB5 has five bits set, 64 is a power of two and 96 is not.',
        R`
#include <stdint.h>
#include <stdio.h>

int popcount(uint32_t x) {
  int n = 0;
  for (; x != 0; x &= x - 1) n++;
  return n;
}

int main(void) {
  uint32_t a = 64, b = 96;
  int p2a = a != 0 && (a & (a - 1)) == 0;
  int p2b = b != 0 && (b & (b - 1)) == 0;
  printf("%d %d %d ", popcount(0xB5), p2a, p2b);
  printf("%d\n", __builtin_popcount(0xB5) == popcount(0xB5));
  return 0;
}`,
        '5 1 0 1',
      ),
      explain(
        'Packing bytes, and why shifts beat casts',
        'To split a 32-bit number into bytes, shift it down and keep the low byte: (uint8_t)(v >> 24) is the top byte. To rebuild it, shift the result left by 8 and OR in the next byte. This gives the same answer on every machine, because shifts work on values. Reading the same bytes by casting a buffer to a uint32_t pointer depends on the machine’s byte order and on alignment, so avoid it. Bit-fields in structs have an implementation-defined layout. The program prints `12 34 56 78 12345678`.',
        R`
#include <stdint.h>
#include <stdio.h>

int main(void) {
  uint32_t v = 0x12345678;
  uint8_t b[4];
  for (int i = 0; i < 4; i++) b[i] = (uint8_t)(v >> (24 - 8 * i));
  uint32_t back = 0;
  for (int i = 0; i < 4; i++) back = (back << 8) | b[i];
  printf("%02x %02x %02x %02x %x\n", b[0], b[1], b[2], b[3], (unsigned)back);
  return 0;
}`,
        '12 34 56 78 12345678',
      ),
      watch('Run it. Bit 3 and bit 0 are set, then bit 0 is cleared, leaving only bit 3, which is the value 8. The test (flags & (1u << 3)) != 0 reports 1.'),
      gotcha('1 << 31 on an int is undefined and shifting by 32 is undefined, whatever the hardware does. In Java the shift count is reduced and >>> exists; in C neither is true. Use unsigned types and mask the count.'),
      recap(
        'Set with |=, clear with &= ~, toggle with ^=, test with (x & mask) != 0, using 1u << n for the mask.',
        'A shift by a negative count or by the width or more is undefined; so is shifting a 1 into the sign bit of an int. Use unsigned types.',
        'x & (x - 1) clears the lowest set bit (popcount, power-of-two test). Build and split multi-byte values with shifts, not pointer casts.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'A byte value is split and combined with masks. What does this program print, in hexadecimal?', R`
#include <stdio.h>

int main(void) {
  unsigned v = 0xAB;
  printf("%x %x %x\n", v & 0x0F, v >> 4, v | 0x100);
  return 0;
}`, ['Hexadecimal digits are four bits each.']),
    po('b', 2, 'Bits are set, toggled and cleared one after another. What does this program print?', R`
#include <stdio.h>

int main(void) {
  unsigned f = 0;
  f |= 1u << 1;
  f |= 1u << 3;
  f |= 1u << 4;
  f ^= 1u << 3;
  f ^= 1u << 6;
  f &= ~(1u << 1);
  printf("%u %x\n", f, f);
  return 0;
}`, ['Track which bits are set after each line: 2, 8 and 16 are the first three values.']),
    po('c', 3, 'The lowest set bit of an unsigned number is isolated and then cleared. What does this program print?', R`
#include <stdio.h>

int main(void) {
  unsigned x = 104;
  unsigned low = x & -x;
  unsigned rest = x & (x - 1);
  printf("%u %u\n", low, rest);
  return 0;
}`, ['104 is 1101000 in binary.']),
    mcq('d', 3, 'With a 32-bit int, which of these expressions has undefined behaviour?', ['1u << 31', '1 << 31', '0x80000000u >> 31', '(uint32_t)1 << 31'], 1, ['Where does the 1 end up in a signed int?'], {
      reasoning: 'C23 draft 6.5.8p4 (C17 6.5.7p4): for a signed E1 the result of E1 << E2 is defined only if E1 × 2^E2 is representable in the result type; 2^31 does not fit in a 32-bit int, so 1 << 31 is undefined. The unsigned forms wrap by definition. int is 32 bits on this runner and the other data models.',
    }),
    fix('e', 3, 'The function should report that 8 is a power of two and 6 is not, so the program should print `1 0`, but it prints `0 0`. Which line has the bug? Repair it.', R`
#include <stdio.h>

int is_pow2(unsigned x) {
  return x != 0 && x & (x - 1) == 0;
}

int main(void) {
  printf("%d %d\n", is_pow2(8), is_pow2(6));
  return 0;
}`, [4], { line: 4, text: '  return x != 0 && (x & (x - 1)) == 0;' }, '1 0', ['Which binds tighter, == or &?']),
    sa('f', 4, 'What does `(0x1234ABCD >> 8) & 0xFF` evaluate to? Answer in decimal.', ['171'], 'number', ['Shift the second byte down, then mask one byte. 0xAB is 10 × 16 + 11.'], {
      checks: [{ code: R`
#include <stdio.h>

int main(void) {
  printf("%d\n", (0x1234ABCD >> 8) & 0xFF);
  return 0;
}`, output: '171' }],
    }),
    mcq('g', 4, 'Which expression reads a 32-bit big-endian number from the bytes b[0] to b[3] (an array of uint8_t) the same way on every machine?', ['((uint32_t)b[0] << 24) | ((uint32_t)b[1] << 16) | ((uint32_t)b[2] << 8) | b[3]', '*(uint32_t *)b', 'A union of uint32_t and uint8_t[4], read through the uint32_t member', 'b[0] + b[1] + b[2] + b[3]'], 0, ['One option works on values; the others reinterpret memory.'], {
      checks: [{ code: R`
#include <stdint.h>
#include <stdio.h>

int main(void) {
  uint8_t b[4] = {0x12, 0x34, 0x56, 0x78};
  uint32_t v = ((uint32_t)b[0] << 24) | ((uint32_t)b[1] << 16) | ((uint32_t)b[2] << 8) | b[3];
  printf("%x\n", (unsigned)v);
  return 0;
}`, output: '12345678' }],
      reasoning: 'Shifts operate on values, so the result does not depend on the machine’s byte order; the pointer cast and the union read memory in the machine’s own order (and the cast may also be misaligned or violate aliasing rules). The (uint32_t) casts keep b[0] << 24 from overflowing an int.',
    }),
  ],
});

// ------------------------------------------------------------ c-storage
E.push({
  concept: 'c-storage',
  lesson: {
    mentalModel:
      'const promises not to write through a name; writing to an object defined const is undefined even through a cast. volatile says every access must really happen as written (hardware, signal flags), and gives no atomicity. restrict promises that a pointer is the only route to its object, so the compiler may optimise. Every object has a storage duration (automatic, static, allocated) and file-scope names have a linkage (static means private to the file). Static objects start at zero, automatic ones indeterminate. Struct layout has padding, so compare fields, not bytes.',
    snippet: R`
#include <stdio.h>

static int hits;
int total = 5;

int main(void) {
  int local;
  local = 1;
  hits += local;
  total += hits;
  printf("%d %d\n", hits, total);
  return 0;
}`,
    gotcha: 'A name having a qualifier or linkage is a rule about names, not a guarantee about bytes. Writing through a const pointer to an object that was not const is fine; writing to an object that was defined const is undefined, whichever pointer you use.',
    sources: [
      cpp('language/const', 'const qualifier'),
      cpp('language/restrict', 'restrict qualifier'),
      cpp('language/storage_duration', 'Storage duration and linkage'),
      cpp('language/initialization', 'Initialization'),
    ],
    steps: [
      guess(
        'Three objects of different storage kinds are printed before any assignment. What does this print?',
        R`
#include <stdio.h>

static int s;

int main(void) {
  int a[4] = {5};
  printf("%d %d %d\n", s, a[0], a[3]);
  return 0;
}`,
        ['0 5 0', '0 5 garbage', '5 5 5'],
        0,
        'A static object (s) is set to zero before main starts. An array with an initialiser that lists fewer values than it has elements fills the rest with zero, so a[0] is 5 and a[3] is 0. Only an automatic object with no initialiser at all would hold garbage.',
        '0 5 0',
      ),
      explain(
        'const: a promise about a name',
        'const int *view means "I will not write through view". It does not stop the object changing by another name: here n changes and view shows it. An object defined as const (const int limit = 10) may live in read-only memory, so writing to it, even through a cast, is undefined. Casting const away is only safe when the object was not defined const. A string literal behaves like a const object. If you know Java: final fixes a variable; const here constrains one access path. The program prints `10 4`.',
        R`
#include <stdio.h>

int main(void) {
  const int limit = 10;
  int n = 3;
  const int *view = &n;
  n = 4;
  printf("%d %d\n", limit, *view);
  return 0;
}`,
        '10 4',
      ),
      explain(
        'volatile: every access happens',
        'The compiler may remove, merge or reorder reads and writes it can prove unnecessary. volatile forbids that: each read or write of a volatile object must happen as the program wrote it. It is for memory-mapped hardware registers, flags changed by a signal handler (volatile sig_atomic_t), and locals that survive longjmp. It does not make an access atomic and is not a lock: using it to share data between threads is a data race, which is undefined. At -O0, as here, nothing changes visibly. The program prints `5 5`.',
        R`
#include <stdio.h>

int main(void) {
  volatile int sensor = 5;
  int a = sensor;
  int b = sensor;
  printf("%d %d\n", a, b);
  return 0;
}`,
        '5 5',
      ),
      explain(
        'restrict, and arrays that promise a size',
        'A pointer declared restrict promises that, within its scope, the object it points to is reached only through it. The compiler then keeps values in registers and vectorises. If you break the promise the behaviour is undefined: memcpy has restrict parameters, so overlapping ranges are not allowed there, while memmove accepts them. An array parameter written `const int a[static 3]` promises at least three valid elements. The program passes separate arrays and prints `11 22 33 66`.',
        R`
#include <stdio.h>

void add(int n, int *restrict dst, const int *restrict src) {
  for (int i = 0; i < n; i++) dst[i] += src[i];
}
int sum3(const int a[static 3]) { return a[0] + a[1] + a[2]; }

int main(void) {
  int x[3] = {1, 2, 3}, y[3] = {10, 20, 30};
  add(3, x, y);
  printf("%d %d %d %d\n", x[0], x[1], x[2], sum3(x));
  return 0;
}`,
        '11 22 33 66',
      ),
      explain(
        'Storage duration and linkage',
        'Storage duration is how long an object lives: automatic (locals and parameters, on the stack), static (the whole program: file-scope objects and static locals), allocated (malloc to free). Linkage is who can see a file-scope name: static gives internal linkage (private to this file); no static gives external linkage (other files declare it with extern, as in `extern int shared;`); locals have none. The stack is small (512 KiB here), so a large array belongs in static storage or malloc. A variable-length array, int vla[n], is automatic with a size set at run time; since C11 it is optional. The program prints `1 7 1000000 12`.',
        R`
#include <stdio.h>

static int calls;
int shared = 7;
static char big[1000000];

int main(void) {
  int n = 3;
  int vla[n];
  for (int i = 0; i < n; i++) vla[i] = i * i;
  big[0] = 1;
  calls++;
  printf("%d %d %zu %zu\n", calls, shared, sizeof big, sizeof vla);
  return 0;
}`,
        '1 7 1000000 12',
      ),
      explain(
        'Initialisation rules and layout',
        'Static objects start as zero. Automatic ones are indeterminate until assigned. An initialiser that lists fewer values zero-fills the rest; designated initialisers like [3] = 9 name a slot; (const int[]){7, 8, 9} is a compound literal, an unnamed array. `offsetof(struct s, m)` from <stddef.h> gives a member’s byte offset. A flexible array member, the last member written `int d[]`, takes its size from malloc(sizeof *v + n * sizeof v->d[0]). Structs have padding between members, so a == b does not compile and memcmp may see padding bytes: compare field by field. The program prints `0 0 9 0 8`.',
        R`
#include <stdio.h>
#include <stdlib.h>
struct vec { size_t n; int d[]; };
static int zeros[3];
int main(void) {
  int part[4] = {1, 2};
  int pick[5] = {[3] = 9};
  const int *lit = (const int[]){7, 8, 9};
  struct vec *v = malloc(sizeof *v + 3 * sizeof v->d[0]);
  if (v == NULL) return 1;
  v->n = 3;
  v->d[2] = lit[1];
  printf("%d %d %d %d %d\n", zeros[2], part[3], pick[3], pick[0], v->d[2]);
  free(v);
  return 0;
}`,
        '0 0 9 0 8',
      ),
      watch('Run it. hits is static and starts at zero, local is automatic and gets its value from the assignment, and total is a file-scope global with external linkage. Where does each of the three live?'),
      gotcha('Do not memcmp structs or write them to a file as raw bytes: the padding bytes are unspecified, and the layout differs between compilers and platforms. Compare and serialise field by field. If you know Python or Java, a large local array is not an object on a growing heap: here it sits on a small, fixed stack.'),
      recap(
        'const restricts a name, not the object; writing to an object defined const is undefined. volatile forces each access to happen and is not atomic. restrict is a no-aliasing promise.',
        'Automatic objects are on the small stack and indeterminate; static ones live for the whole run and start at zero; allocated ones live until free. File-scope static means internal linkage.',
        'Initialisers zero-fill what they omit; designated initialisers and compound literals name parts. Compare structs field by field because of padding.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'Arrays are initialised with fewer values than they have slots. What does this program print?', R`
#include <stdio.h>

static int g[3];

int main(void) {
  int a[5] = {1, 2, [4] = 7};
  int sum = 0;
  for (int i = 0; i < 5; i++) sum += a[i];
  printf("%d %d %d\n", g[1], a[3], sum);
  return 0;
}`, ['Slots you do not name are zero.']),
    po('b', 2, 'A struct with a flexible array member is allocated with room for four ints. What does this program print?', R`
#include <stdio.h>
#include <stdlib.h>

struct buf { size_t n; int d[]; };

int main(void) {
  struct buf *b = malloc(sizeof *b + 4 * sizeof b->d[0]);
  if (b == NULL) return 1;
  b->n = 4;
  for (size_t i = 0; i < b->n; i++) b->d[i] = (int)i * 2;
  int sum = 0;
  for (size_t i = 0; i < b->n; i++) sum += b->d[i];
  printf("%zu %d\n", b->n, sum);
  free(b);
  return 0;
}`, ['The values stored are 0, 2, 4, 6.']),
    mcq('c', 3, 'When is it defined to write through a pointer whose const was cast away?', ['Only if the object it points to was not itself defined const', 'Never', 'Always, because the cast makes the write legal', 'Only for string literals'], 0, ['Think about whether the object itself is read-only.'], {
      reasoning: 'cppreference const: any attempt to modify an object whose type is const-qualified is undefined behaviour; casting away const and writing is defined only when the object itself is not const (for example `int x = 2; *(int *)cp = 3;` where cp points at x), and undefined for `const int n = 1; *(int *)&n = 2;`.',
    }),
    mcq('d', 3, 'Which statement about volatile is true?', ['It makes reads and writes atomic', 'It stores the object in a register', 'It is the right way to share a counter between two threads', 'Every access to the object must really happen as written; it is not atomic and not a lock'], 3, ['It constrains what the optimiser may remove.'], {
      reasoning: 'cppreference volatile: accesses are observable side effects the compiler must perform strictly as the abstract machine says; volatile gives no atomicity, synchronisation or memory ordering, and unsynchronised access from two threads is a data race (undefined behaviour).',
    }),
    fix('e', 3, 'The two points have equal members, so the program should print `same`, but it does not compile. Which line has the bug? Repair it.', R`
#include <stdio.h>
struct point { int x, y; };
int main(void) {
  struct point a = {1, 2}, b = {1, 2};
  if (a == b) printf("same\n");
  else printf("different\n");
  return 0;
}`, [5], { line: 5, text: '  if (a.x == b.x && a.y == b.y) printf("same\\n");' }, 'same', ['== does not accept whole structs; compare their members.']),
    sa('f', 4, 'A function needs a 2-million-byte buffer and the stack is only 512 KiB. Name one way to keep it off the stack: a storage class keyword or an allocation function.', ['static', 'malloc', 'calloc', 'realloc', 'global', 'heap', 'file scope', 'a global', 'a global variable', 'the heap', 'Static', 'Malloc', 'a static array', 'a static variable'], 'text', ['The buffer needs a storage duration other than automatic.'], {
      checks: [{ code: R`
#include <stdio.h>

static char buffer[2000000];

int main(void) {
  buffer[1999999] = 1;
  printf("%s\n", buffer[1999999] == 1 ? "static" : "other");
  return 0;
}`, output: 'static' }],
      reasoning: 'Automatic objects live on the stack, so a very large one overflows it; an object with static storage duration (a static local or file-scope array) or one from malloc is not on the stack (cppreference storage duration; the lesson’s 512 KiB stack follows the runner’s link flag).',
    }),
    mcq('g', 4, 'Which file-scope definition has external linkage, so another source file can refer to it with extern?', ['int b = 3;', 'static int a;', 'static const int c = 1;', 'static void f(void) {}'], 0, ['One keyword makes a file-scope name private to the file.'], {
      reasoning: 'cppreference storage duration: file-scope objects and functions declared static have internal linkage; file-scope objects and functions not declared static have external linkage.',
    }),
    mcq('h', 4, 'What does declaring a pointer parameter `int *restrict p` promise?', ['The pointer will not be changed', 'The pointed-to memory is read-only', 'During this function, the object p points to is accessed only through p (or pointers derived from it)', 'The pointer is never NULL'], 2, ['It is a promise about other names for the same object.'], {
      reasoning: 'cppreference restrict: if an object accessible through a restrict-qualified pointer is modified by any means, all accesses to it in that block must go through that pointer, otherwise the behaviour is undefined; this is what lets the compiler optimise (and why memcpy forbids overlap).',
    }),
  ],
});
