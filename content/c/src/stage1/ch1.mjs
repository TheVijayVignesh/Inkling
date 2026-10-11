// C Chapter 1 · Memory and pointers: the checks (WP-C-01). predict_output keys are filled by the build from a real WASM run
// (src/keys.json). No check prints an address; every undefined behaviour is argued from the standard or shown through the
// corrected program, never run.
import { L, P, PI, po, mcq, sa, fix } from '../lib.mjs';
import { memSnippet, ptSnippet, paSnippet, pdSnippet, stSnippet, sdSnippet, euSnippet } from '../steps/ch1.mjs';

export default [
  // ------------------------------------------------------------ c-memory-model
  {
    concept: 'c-memory-model',
    lesson: {
      mentalModel:
        'Memory is a row of numbered bytes. An object is some bytes at an address, and distinct variables occupy distinct bytes. Automatic objects (locals, parameters) live in a stack frame and die when the function returns; static objects (globals and static locals) live for the whole program; allocated objects live until freed. The stack is small, and the address of a dead local must never be used.',
      snippet: memSnippet,
      gotcha: 'A pointer to a dead object looks like any other pointer and may even seem to work. There is no garbage collector, so holding an address keeps nothing alive.',
    },
    questions: [
      po('a', 1, 'Sizes are measured in bytes. What does this program print?', P('char name[8];', 'double d = 1.0;', 'printf("%zu %zu\\n", sizeof name, sizeof(char) * 3);', '(void)d;'), ['sizeof of a char is always 1; an array of 8 chars is 8 bytes.']),
      po(
        'b',
        2,
        'One counter is automatic, the other static. What does this program print?',
        L('#include <stdio.h>', '', 'int plain(void) {', '  int n = 0;', '  n++;', '  return n;', '}', '', 'int kept(void) {', '  static int n = 0;', '  n++;', '  return n;', '}', '', 'int main(void) {', '  int a = plain(), b = plain();', '  int c = kept(), d = kept();', '  printf("%d %d %d %d\\n", a, b, c, d);', '  return 0;', '}'),
        ['Ask of each n: is it created again at every call?'],
      ),
      mcq('c', 2, 'Which of these objects lives for the whole run of the program?', ['An int declared in the body of a loop', 'A parameter of a function', 'A local variable declared static', 'A local variable declared const'], 2, ['Only one of these uses the keyword that changes the lifetime.'], {
        checks: [{ code: L('#include <stdio.h>', '', 'int tick(void) {', '  static int n = 0;', '  return ++n;', '}', '', 'int main(void) {', '  int a = tick();', '  int b = tick();', '  printf("%d %d\\n", a, b);', '  return 0;', '}'), output: '1 2' }],
      }),
      mcq(
        'd',
        3,
        'A function ends with `return &n;`, where n is one of its ordinary local variables. Why is that a bug?',
        ['n is const', 'The lifetime of n ends when the function returns, so the address then points at dead storage', 'Functions cannot return pointers', 'The address is always 0'],
        1,
        ['What happens to a function\'s locals when it returns?'],
        { reasoning: 'C17 6.2.4p2: if an object is referred to outside of its lifetime, the behavior is undefined; the value of a pointer becomes indeterminate when the object it points to reaches the end of its lifetime. clang reports -Wreturn-stack-address for the pattern (see the lesson example).' },
      ),
      fix(
        'e',
        3,
        'This program should print `1 2 3`, but it prints `1 1 1`. Which line has the bug? Repair it.',
        L('#include <stdio.h>', '', 'int ticket(void) {', '  int n = 0;', '  n++;', '  return n;', '}', '', 'int main(void) {', '  int a = ticket();', '  int b = ticket();', '  int c = ticket();', '  printf("%d %d %d\\n", a, b, c);', '  return 0;', '}'),
        [4],
        { line: 4, text: '  static int n = 0;' },
        '1 2 3',
        ['The counter must survive between calls.'],
      ),
      sa('f', 3, 'What storage lifetime does a global variable have: automatic, static or allocated?', ['static'], 'text', ['It exists from program start to program end.'], { reasoning: 'cppreference storage_duration: objects declared at file scope have static storage duration; their lifetime is the entire execution of the program (shown by the lesson example with `hits`).' }),
      po(
        'g',
        4,
        'A static counter is updated inside a recursion. What does this program print?',
        L('#include <stdio.h>', '', 'int depth(int n) {', '  static int calls = 0;', '  calls++;', '  if (n > 0) depth(n - 1);', '  return calls;', '}', '', 'int main(void) {', '  printf("%d\\n", depth(3));', '  return 0;', '}'),
        ['How many calls have happened by the time the outer call reaches its return?'],
      ),
    ],
  },

  // ------------------------------------------------------------ c-pointers
  {
    concept: 'c-pointers',
    lesson: {
      mentalModel:
        'A pointer is a variable holding an address. `&x` is the address of x and `*p` is the object p points to, for reading and writing. Copying a pointer copies the address, so two pointers can alias one object. NULL means "points at nothing" and must be checked before use. Passing addresses lets a function change the caller\'s variables.',
      snippet: ptSnippet,
      gotcha: 'An uninitialised pointer holds garbage, and following it is undefined behaviour. Initialise every pointer to an address or to NULL, and check pointer parameters before using them.',
    },
    questions: [
      po('a', 1, 'A value is changed through its address. What does this program print?', P('int n = 4;', 'int *p = &n;', '*p = *p * 3;', 'printf("%d\\n", n);'), ['*p is n itself.']),
      po('b', 2, 'Two pointers refer to one variable. What does this program print?', P('int v = 1;', 'int *a = &v;', 'int *b = a;', '*b = *b + 1;', '*a = *a * 10;', 'printf("%d %d\\n", v, *b);'), ['b = a copied an address, not a value.']),
      po('c', 3, 'A pointer is reassigned before it is used. What does this program print?', P('int a = 1, b = 2;', 'int *p = &a;', 'int *q = &b;', 'p = q;', '*p = 9;', 'printf("%d %d\\n", a, b);'), ['After p = q, which variable does p point at?']),
      mcq(
        'd',
        3,
        'After `int *p = &x; int *q = p;` what is true?',
        ['q is a copy of the variable x', 'q is a pointer to p', 'q is NULL until assigned', 'q holds the same address as p'],
        3,
        ['Assigning a pointer copies what the pointer holds.'],
        { checks: [{ code: P('int x = 3;', 'int *p = &x;', 'int *q = p;', 'printf("%d %d\\n", q == p, *q);'), output: '1 3' }] },
      ),
      fix(
        'e',
        3,
        'This program should print 6, but `inc` does not change the caller\'s variable. Which line has the bug? Repair it.',
        L('#include <stdio.h>', '', 'void inc(int *p) {', '  p = p + 1;', '}', '', 'int main(void) {', '  int v = 5;', '  inc(&v);', '  printf("%d\\n", v);', '  return 0;', '}'),
        [4],
        { line: 4, text: '  *p = *p + 1;' },
        '6',
        ['p = p + 1 moves the pointer; which expression changes the int it points at?'],
      ),
      sa('f', 4, 'A function must be able to change an int variable of its caller. Write the type of its parameter, as it appears in C.', ['int *', 'int*', 'int * ', 'int *p', 'int* p'], 'text', ['The parameter receives the address of the caller\'s int.'], {
        reasoning: 'The answer is a type spelling, which no program output can show; the lesson examples (out-parameters, swap) compile and run with an int * parameter, and cppreference Pointer declaration defines the syntax.',
      }),
      mcq(
        'g',
        4,
        'p and q are both `int *`, each pointing at its own int. Which statement copies the int that q points at into the int that p points at?',
        ['*p = *q;', 'p = q;', 'p = *q;', '&p = &q;'],
        0,
        ['One statement changes an int; another only changes which int p points at.'],
        {
          checks: [{ code: P('int a = 1, b = 2;', 'int *p = &a;', 'int *q = &b;', '*p = *q;', 'b = 7;', 'printf("%d %d\\n", a, p == q);'), output: '2 0' }],
          reasoning: '`p = q;` makes p point at b (the pointers become equal, nothing is copied); `p = *q;` assigns an int to a pointer (a constraint violation); `&p = &q;` is not valid because &p is not an lvalue.',
        },
      ),
      po('h', 4, 'A pointer to a pointer is used to repoint p. What does this program print?', P('int a = 1, b = 2;', 'int *p = &a;', 'int **pp = &p;', '*pp = &b;', '**pp = **pp + 40;', 'printf("%d %d %d\\n", a, b, *p);'), ['*pp is p itself, so the third line makes p point at b.']),
    ],
  },

  // ------------------------------------------------------------ c-pointer-arith
  {
    concept: 'c-pointer-arith',
    lesson: {
      mentalModel:
        'In most expressions an array name decays to a pointer to its first element, and `a[i]` is defined as `*(a + i)`. Adding n to a pointer moves n whole elements; subtracting two pointers into the same array gives an element count (ptrdiff_t). A pointer may point at an element or one past the end, but not further, and one-past is never dereferenced. An array parameter is really a pointer, so its length is lost.',
      snippet: paSnippet,
      gotcha: 'Looping while `p <= end` with the one-past pointer reads one element too many. Use `p != end` or `p < end`, and keep every pointer inside one array.',
    },
    questions: [
      po('a', 1, 'A pointer is moved into an array. What does this program print?', P('int a[4] = {3, 6, 9, 12};', 'int *p = a + 1;', 'printf("%d %d\\n", *p, p[2]);'), ['p[2] is two elements after p, not after the start of the array.']),
      po('b', 2, 'A pointer walks forward and writes. What does this program print?', P('int a[4] = {1, 2, 3, 4};', 'int *p = a;', 'p++;', 'p++;', '*p = 0;', 'for (int i = 0; i < 4; i++) printf("%d ", a[i]);', 'printf("\\n");'), ['Each p++ moves one element.']),
      po('c', 3, 'Two pointers into one array are subtracted. What does this program print?', P('int a[6] = {10, 20, 30, 40, 50, 60};', 'int *s = &a[1];', 'int *e = &a[5];', 'printf("%td %d\\n", e - s, *(e - 2));'), ['Pointer subtraction counts elements, not bytes.']),
      mcq(
        'd',
        3,
        'Inside `void f(int a[10])`, what is `a`?',
        ['An array of 10 ints', 'A copy of the whole array', 'A pointer to an array of 10 ints', 'A pointer to the first int'],
        3,
        ['The 10 in an array parameter is ignored.'],
        { checks: [{ code: L('#include <stdio.h>', '', 'void f(int a[10]) {', '  printf("%d\\n", sizeof a == sizeof(int *));', '}', '', 'int main(void) {', '  int v[10] = {0};', '  f(v);', '  return 0;', '}'), allowWarnings: true, output: '1' }] },
      ),
      mcq(
        'e',
        3,
        'With `int a[5]; int *p = a;` which expression may be computed and compared, but must never be followed with `*`?',
        ['p + 4', 'p + 6', 'p - 1', 'p + 5'],
        3,
        ['One element past the last is the only allowed address beyond the array.'],
        { reasoning: 'C17 6.5.6p8: if the result points one past the last element of the array object, it shall not be used as the operand of a unary * operator; any other result outside the array (p + 6, p - 1) is undefined behaviour.' },
      ),
      fix(
        'f',
        3,
        'This program should print `10`, the sum of the array, but it does not compile. Which line has the bug? Repair it.',
        P('int v[4] = {1, 2, 3, 4};', 'int sum = 0;', 'for (int *p = v; p < v + 4; p++) {', '  sum += p;', '}', 'printf("%d\\n", sum);'),
        [7],
        { line: 7, text: '  sum += *p;' },
        '10',
        ['p is an address; you want the int it points at.'],
      ),
      sa('g', 4, 'Given `int a[10]; int *p = &a[2]; int *q = &a[9];` what does `q - p` evaluate to?', ['7'], 'number', ['Count the elements between the two pointers.'], { checks: [{ code: P('int a[10] = {0};', 'int *p = &a[2];', 'int *q = &a[9];', 'printf("%td\\n", q - p);'), output: '7' }] }),
      po('h', 4, 'A pointer to a row is used to walk a 2-D array. What does this program print?', P('int g[3][2] = {{1, 2}, {3, 4}, {5, 6}};', 'int (*r)[2] = g + 1;', 'printf("%d %d %d\\n", r[0][1], r[1][0], *(*(g + 2) + 1));'), ['g + 1 moves by one whole row.']),
    ],
  },

  // ------------------------------------------------------------ c-pointer-decls
  {
    concept: 'c-pointer-decls',
    lesson: {
      mentalModel:
        'Read a declaration from the name outward: right first (arrays and function parentheses), then left (`*` means pointer to). Parentheses change the order, so `int *a[3]` is an array of pointers and `int (*a)[3]` a pointer to an array. `const T *p` fixes the data, `T *const p` fixes the pointer. `typedef` names a type, which makes function-pointer declarations readable.',
      snippet: pdSnippet,
      gotcha: 'To tell the two const forms apart, find the star: const on its left fixes the data, const on its right fixes the pointer.',
    },
    questions: [
      mcq('a', 2, 'What is `p` in the declaration `const char *p`?', ['A char constant', 'A constant pointer to char: p cannot be reassigned', 'A pointer to a char that cannot be changed through p', 'A pointer to a pointer'], 2, ['Read outward from the name: p is a pointer to what?'], {
        checks: [
          { code: P("char c = 'a';", 'const char *p = &c;', "*p = 'b';"), error: { line: 6, contains: 'read-only' } },
          { code: P("char c = 'a', d = 'b';", 'const char *p = &c;', 'p = &d;', 'printf("%c\\n", *p);'), output: 'b' },
        ],
      }),
      mcq('b', 2, 'What does the declaration `int *a[3]` make a?', ['A pointer to an array of 3 ints', 'An array of 3 ints', 'A pointer to 3 pointers', 'An array of 3 pointers to int'], 3, ['The brackets bind before the star.'], {
        checks: [{ code: P('int x = 1;', 'int row[3] = {0};', 'int *a[3];', 'a = &row;'), error: { line: 7, contains: 'not assignable' } }, { code: P('int x = 1;', 'int *a[3];', 'a[0] = &x;', 'printf("%d\\n", *a[0]);'), output: '1' }],
      }),
      po('c', 3, 'Two pointers with different const rules are used. What does this program print?', P('int v = 3, w = 4;', 'const int *a = &v;', 'int *const b = &w;', 'a = &w;', '*b = *a + 10;', 'printf("%d %d %d\\n", v, w, *a);'), ['After a = &w, both pointers refer to w.']),
      fix(
        'd',
        3,
        'This program should print `0` after `reset`, but it does not compile. Which line has the bug? Repair it.',
        L('#include <stdio.h>', '', 'void reset(const int *p) {', '  *p = 0;', '}', '', 'int main(void) {', '  int v = 9;', '  reset(&v);', '  printf("%d\\n", v);', '  return 0;', '}'),
        [3, 4],
        { line: 3, text: 'void reset(int *p) {' },
        '0',
        ['A function that writes through a pointer cannot promise const.'],
      ),
      sa('e', 4, 'Write the declaration of a variable `fp` that is a pointer to a function taking one int and returning an int (leave out any initialiser).', ['int (*fp)(int)', 'int (*fp)(int);', 'int(*fp)(int)', 'int(*fp)(int);', 'int (*fp)(int n)', 'int (*fp)(int n);'], 'text', ['The parentheses make fp a pointer before the (int) makes it a function.'], {
        reasoning: 'The answer is a declaration, so no program output can show it. The reading rule (cppreference Declarations) gives int (*fp)(int), and the lesson example declares and calls a function pointer of exactly this type (binop).',
      }),
      mcq('f', 4, 'Which declaration makes neither the pointer p nor the chars it points at changeable?', ['const char *const p', 'const char *p', 'char *const p', 'char const *p'], 0, ['Both sides of the star need a const.'], {
        checks: [
          { code: P("char c = 'a', d = 'b';", 'const char *const p = &c;', 'p = &d;'), error: { line: 6, contains: 'assign' } },
          { code: P("char c = 'a';", 'const char *const p = &c;', "*p = 'x';"), error: { line: 6, contains: 'assign' } },
        ],
      }),
      mcq('g', 4, 'In `int main(int argc, char **argv)`, what is the type of the expression `argv[1]`?', ['char', 'char *', 'char **', 'char *[]'], 1, ['argv points at char pointers; indexing it gives one of them.'], {
        checks: [
          { code: L('#include <stdio.h>', '', 'int main(int argc, char **argv) {', '  char *s = argv[0];', '  printf("%d\\n", argc >= 1 && s != NULL);', '  return 0;', '}'), output: '1' },
          { code: L('#include <stdio.h>', '', 'int main(int argc, char **argv) {', '  char **t = argv[0];', '  (void)argc;', '  (void)t;', '  return 0;', '}'), error: { line: 4, contains: 'incompatible' } },
        ],
      }),
    ],
  },

  // ------------------------------------------------------------ c-strings
  {
    concept: 'c-strings',
    lesson: {
      mentalModel:
        'A C string is a char array whose end is marked by the character `\\0`, so it needs length + 1 bytes and nothing carries its length. String literals are read-only: point to them with `const char *` and copy into a `char[]` to edit. `==` on strings compares addresses; use strcmp. Prefer snprintf (and check its return) to strcpy and strcat, parse numbers with strtol, and remember the library counts bytes, not characters.',
      snippet: stSnippet,
      gotcha: 'Without the \\0 marker a string has no end, and every library function reads on into whatever memory follows. Always leave room for it.',
    },
    questions: [
      po('a', 1, 'A writable copy of a literal is edited. What does this program print?', PI(['<string.h>'], 'char w[] = "code";', "w[0] = 'm';", 'printf("%s %zu\\n", w, strlen(w));'), ['Only the first char changes; the length does not.']),
      po('b', 2, 'The array is larger than the text. What does this program print?', P('char t[6] = "hey";', 'printf("%zu %d\\n", sizeof t, t[5]);'), ['The unused elements of a partly initialised array are zero.']),
      po('c', 3, 'The text contains an early \\0. What does this program print?', PI(['<string.h>'], 'char s[] = "ab\\0cd";', 'printf("%zu %zu\\n", strlen(s), sizeof s);'), ['strlen stops at the first \\0; the array keeps everything the literal wrote.']),
      mcq(
        'd',
        3,
        'After `char *p = "hello"; p[0] = \'J\';` which is guaranteed?',
        ['The first letter becomes J', 'The program never compiles', 'The literal is copied, and the copy is changed', 'The behaviour is undefined, because a string literal must not be modified'],
        3,
        ['The standard says what happens when a program modifies a string literal.'],
        { reasoning: 'C17 6.4.5p7: it is unspecified whether string literal arrays are distinct and "if the program attempts to modify such an array, the behavior is undefined". The lesson edits a char[] copy instead.' },
      ),
      fix(
        'e',
        3,
        'This program should print `same`, but it prints `different`. Which line has the bug? Repair it.',
        PI(['<string.h>'], 'const char *a = "red";', 'const char *b = "red";', 'if (strcmp(a, b)) {', '  printf("same\\n");', '} else {', '  printf("different\\n");', '}'),
        [7],
        { line: 7, text: '  if (strcmp(a, b) == 0) {' },
        'same',
        ['strcmp returns 0 when the strings are equal, and 0 counts as false.'],
      ),
      fix(
        'f',
        4,
        'This program should print `equal`, but it prints nothing. Which line has the bug? Repair it.',
        PI(['<string.h>'], 'char x[] = "go";', 'char y[] = "go";', 'if (x == y) {', '  printf("equal\\n");', '}'),
        [7],
        { line: 7, text: '  if (strcmp(x, y) == 0) {' },
        'equal',
        ['== compares where the arrays are, not what they hold.'],
      ),
      sa('g', 4, 'What number does `snprintf(buf, 4, "%s", "abcdef")` return?', ['6'], 'number', ['It returns the length the full text needed, not what it wrote.'], { checks: [{ code: P('char buf[4];', 'int n = snprintf(buf, sizeof buf, "%s", "abcdef");', 'printf("%d %s\\n", n, buf);'), output: '6 abc' }] }),
      mcq(
        'h',
        4,
        'Which call copies the string src into dst (whose size is `sizeof dst`) so that the result is never longer than dst and is always terminated?',
        ['strcpy(dst, src);', 'strncpy(dst, src, sizeof dst);', 'snprintf(dst, sizeof dst, "%s", src);', 'memcpy(dst, src, sizeof dst);'],
        2,
        ['Two of the options can leave dst without a \\0 and one can write past its end.'],
        {
          checks: [{ code: P('char dst[4];', 'const char *src = "abcdefgh";', 'snprintf(dst, sizeof dst, "%s", src);', 'printf("%s\\n", dst);'), output: 'abc' }],
          reasoning: 'cppreference strncpy: if the source is at least count bytes long the destination is not terminated; strcpy writes past a small destination; memcpy with sizeof dst reads past a shorter source and does not terminate.',
        },
      ),
    ],
  },

  // ------------------------------------------------------------ c-structs
  {
    concept: 'c-structs',
    lesson: {
      mentalModel:
        'A struct groups named members into one object. `.` reaches a member of an object and `->` a member through a pointer. Assignment copies every member: arrays inside are copied, but a pointer member is copied as an address, so the copy shares what it points to (a shallow copy). A struct may hold a pointer to its own type, which is how linked nodes are built. Padding makes sizeof larger than the sum of the members.',
      snippet: sdSnippet,
      gotcha: 'A shallow copy shares whatever its pointers reach, so two structs can control the same memory. Never compare structs with memcmp: padding bytes have no defined values.',
    },
    questions: [
      po('a', 1, 'Some members are left out of the initialiser. What does this program print?', L('#include <stdio.h>', '', 'struct pair {', '  int a;', '  int b;', '};', '', 'int main(void) {', '  struct pair p = {.b = 5};', '  printf("%d %d\\n", p.a, p.b);', '  return 0;', '}'), ['A member with no initialiser is set to zero.']),
      po('b', 2, 'A struct is changed through a pointer. What does this program print?', L('#include <stdio.h>', '', 'struct rect {', '  int w;', '  int h;', '};', '', 'void grow(struct rect *r) {', '  r->w *= 2;', '  r->h += 1;', '}', '', 'int main(void) {', '  struct rect r = {3, 4};', '  grow(&r);', '  printf("%d %d\\n", r.w, r.h);', '  return 0;', '}'), ['The function receives the address of r, so it changes r.']),
      po('c', 3, 'A struct holding an array is copied. What does this program print?', L('#include <stdio.h>', '', 'struct hold {', '  int v[2];', '};', '', 'int main(void) {', '  struct hold a = {{1, 2}};', '  struct hold b = a;', '  b.v[0] = 9;', '  printf("%d %d\\n", a.v[0], b.v[0]);', '  return 0;', '}'), ['An array member lives inside the struct, so the copy gets its own elements.']),
      mcq(
        'd',
        3,
        'A struct node has a pointer member `next`. After `struct node b = a;` what is true?',
        ['b.next holds the same address as a.next', 'b.next points to a new copy of what a.next pointed to', 'b.next is NULL', 'The compiler refuses to copy a struct with pointers'],
        0,
        ['Assignment copies member values; the value of a pointer is an address.'],
        { checks: [{ code: L('#include <stdio.h>', '', 'struct node {', '  int v;', '  struct node *next;', '};', '', 'int main(void) {', '  struct node z = {7, NULL};', '  struct node a = {1, &z};', '  struct node b = a;', '  printf("%d %d\\n", b.next == a.next, b.next->v);', '  return 0;', '}'), output: '1 7' }] },
      ),
      fix(
        'e',
        3,
        'This program should print `7`, but it does not compile. Which line has the bug? Repair it.',
        L('#include <stdio.h>', '', 'struct point {', '  int x;', '  int y;', '};', '', 'int main(void) {', '  struct point a = {3, 4};', '  struct point *p = &a;', '  printf("%d\\n", p.x + p.y);', '  return 0;', '}'),
        [11],
        { line: 11, text: '  printf("%d\\n", p->x + p->y);' },
        '7',
        ['p is a pointer to a struct, not a struct.'],
      ),
      sa('f', 3, 'Which operator, written with a pointer p and a member m, is the short form of `(*p).m`? Give the two characters.', ['->'], 'exact', ['It looks like an arrow.'], {
        reasoning: 'cppreference Member access operators: p->m is equivalent to (*p).m; the lesson example uses both forms and prints the same member.',
      }),
      mcq(
        'g',
        4,
        'Why should you not compare two structs with memcmp?',
        ['memcmp only works on strings', 'Structs are too large for memcmp', 'Padding bytes between members have no defined value, so equal members can still compare unequal', 'The == operator already does this'],
        2,
        ['Think about the bytes that belong to no member.'],
        { reasoning: 'C17 6.2.6.1p6: when a value is stored in an object of structure type, the bytes of any padding take unspecified values; so equal member values do not imply equal bytes. C has no == for structs (6.5.9 requires arithmetic or pointer operands).' },
      ),
      po('h', 4, 'An array of structs is filtered by one member. What does this program print?', L('#include <stdio.h>', '', 'struct item {', '  const char *name;', '  int qty;', '};', '', 'int main(void) {', '  struct item inv[3] = {{"nut", 4}, {"bolt", 7}, {"gear", 2}};', '  int total = 0;', '  for (int i = 0; i < 3; i++) {', '    if (inv[i].qty > 3) total += inv[i].qty;', '  }', '  printf("%d\\n", total);', '  return 0;', '}'), ['Only the items with a quantity above 3 are added.']),
    ],
  },

  // ------------------------------------------------------------ c-enums-unions
  {
    concept: 'c-enums-unions',
    lesson: {
      mentalModel:
        'Enum constants are named ints: the first is 0, and each next one is the previous plus one unless you write a value. A final COUNT constant sizes name tables and loops. Flag enums give each option one bit, so `|` sets, `&` tests and `&= ~` clears. A union stores its members in the same bytes, so it holds one at a time; a tagged union pairs it with an enum tag in a struct and checks the tag before reading.',
      snippet: euSnippet,
      gotcha: 'An enum value is only an int, so nothing stops a variable from holding a number outside the list. Validate values from outside, and always check the tag of a union.',
    },
    questions: [
      po('a', 1, 'Some enumerators have explicit values. What does this program print?', L('#include <stdio.h>', '', 'enum level { LOW = 1, MID, HIGH = 10, MAX };', '', 'int main(void) {', '  printf("%d %d %d %d\\n", LOW, MID, HIGH, MAX);', '  return 0;', '}'), ['An enumerator without a value is one more than the one before it.']),
      po('b', 2, 'Bits are set and cleared. What does this program print?', L('#include <stdio.h>', '', 'enum bit { A = 1, B = 2, C = 4, D = 8 };', '', 'int main(void) {', '  unsigned f = B | D;', '  f |= A;', '  f &= ~(unsigned)B;', '  printf("%u\\n", f);', '  return 0;', '}'), ['Write f in binary after each step.']),
      mcq('c', 2, 'What is the value of COUNT in `enum { RED, GREEN, BLUE, COUNT }`?', ['2', '3', '4', '0'], 1, ['RED is 0; count up to the last entry.'], { checks: [{ code: L('#include <stdio.h>', '', 'enum { RED, GREEN, BLUE, COUNT };', '', 'int main(void) {', '  printf("%d\\n", COUNT);', '  return 0;', '}'), output: '3' }] }),
      fix(
        'd',
        3,
        'This program should print `green`, but it prints `red`. Which line has the bug? Repair it.',
        L('#include <stdio.h>', '', 'enum color { RED, GREEN, BLUE };', '', 'const char *names[] = {"blue", "red", "green"};', '', 'int main(void) {', '  printf("%s\\n", names[GREEN]);', '  return 0;', '}'),
        [5],
        { line: 5, text: 'const char *names[] = {"red", "green", "blue"};' },
        'green',
        ['The names must be in the same order as the enumerators.'],
      ),
      sa('e', 3, 'What is the value of Z in `enum { X = 4, Y, Z }`?', ['6'], 'number', ['Y follows X, and Z follows Y.'], { checks: [{ code: L('#include <stdio.h>', '', 'enum { X = 4, Y, Z };', '', 'int main(void) {', '  printf("%d\\n", Z);', '  return 0;', '}'), output: '6' }] }),
      mcq(
        'f',
        4,
        'A union holds either an int or a double. How can a function know which member is valid?',
        ['It reads both and uses the one that is not zero', 'The compiler remembers the last member written', 'It checks sizeof the union', 'A tag stored beside the union records the choice, and the function checks it'],
        3,
        ['The union itself stores no record of what was written.'],
        { reasoning: 'cppreference union: a union holds only one member at a time and records nothing about which; the tagged-union pattern (an enum tag beside the union) is demonstrated by the lesson example, which prints `int 7` and `double 2.5`.' },
      ),
      po('g', 4, 'Each value carries a tag that says which union member is valid. What does this program print?', L('#include <stdio.h>', '', 'enum kind { K_INT, K_DBL };', 'struct value {', '  enum kind kind;', '  union {', '    int i;', '    double d;', '  } u;', '};', '', 'int main(void) {', '  struct value v[2] = {{K_DBL, {.d = 1.5}}, {K_INT, {.i = 4}}};', '  double total = 0;', '  for (int i = 0; i < 2; i++) if (v[i].kind == K_INT) total += v[i].u.i;', '    else total += v[i].u.d;', '  printf("%.1f\\n", total);', '  return 0;', '}'), ['The tag decides which member each element reads.']),
      mcq('h', 4, 'A switch over an enum has a case for every constant except one, and no default. Which clang warning flags it?', ['-Wswitch', '-Wformat', '-Wunused-variable', '-Wreturn-type'], 0, ['The lesson names the warning that appears when a constant has no case.'], {
        checks: [{ code: L('#include <stdio.h>', '', 'enum mood { CALM, COOL, WARM };', '', 'int main(void) {', '  enum mood m = COOL;', '  switch (m) {', '    case CALM: printf("calm\\n"); break;', '    case COOL: printf("cool\\n"); break;', '  }', '  return 0;', '}'), allowWarnings: true, output: 'cool' }],
        reasoning: 'clang -Wswitch (enabled by -Wall) warns when a switch over an enumerated value has no case for one of its constants and no default; the lesson names it. The check compiles the example and runs it with the warning allowed.',
      }),
    ],
  },
];
