// C Chapter 1 · Memory and pointers (WP-C-01). Assumes Chapter 0. A picture-first model: memory is a row of numbered boxes
// (bytes), a pointer is a box holding a box number. Every example is compiled (c17 and c23, warning-free unless the part is about
// the warning) and run by build-stage1.mjs; no output ever prints an address. Sizes quoted are the runner's (wasm32: int 4,
// pointer 4, long 4) and are labelled as platform-dependent.
import { L, P, PI, guess, reasoned, explain, explainErr, watch, gotcha, recap, cpp } from '../lib.mjs';

export const sources = {
  'c-memory-model': [
    cpp('language/storage_duration', 'Storage duration and lifetime'),
    cpp('language/object', 'Objects and alignment'),
    cpp('language/function_definition', 'Function definitions (parameters are local objects)'),
  ],
  'c-pointers': [
    cpp('language/pointer', 'Pointer declaration'),
    cpp('language/operator_member_access', 'Address-of and indirection operators'),
    cpp('types/NULL', 'NULL'),
  ],
  'c-pointer-arith': [
    cpp('language/operator_arithmetic', 'Arithmetic operators: pointer arithmetic'),
    cpp('types/ptrdiff_t', 'ptrdiff_t'),
    cpp('language/array', 'Arrays: array-to-pointer conversion'),
  ],
  'c-pointer-decls': [
    cpp('language/declarations', 'Declarations'),
    cpp('language/typedef', 'typedef'),
    cpp('language/pointer', 'Pointers and const'),
  ],
  'c-strings': [
    cpp('string/byte', 'Null-terminated byte strings'),
    cpp('string/byte/strtol', 'strtol'),
    cpp('io/fprintf', 'snprintf'),
    cpp('language/string_literal', 'String literals'),
  ],
  'c-structs': [
    cpp('language/struct', 'Struct declaration (padding, copying)'),
    cpp('language/struct_initialization', 'Struct initialization'),
    cpp('language/operator_member_access', 'Member access operators'),
  ],
  'c-enums-unions': [
    cpp('language/enum', 'Enumerations'),
    cpp('language/union', 'Unions'),
    cpp('language/operator_arithmetic', 'Bitwise operators'),
  ],
};

// ---------------------------------------------------------------- c-memory-model
const memFirst = P('int a = 1, b = 1;', 'printf("%d\\n", &a == &b);');
const memBytes = P('int x = 7;', 'int y = 7;', 'printf("%zu\\n", sizeof x);', 'printf("%d %d\\n", &x == &x, &x == &y);', 'printf("%d\\n", x == y);');
const memLife = L('#include <stdio.h>', '', 'int hits = 0;', '', 'void visit(void) {', '  int calls = 0;', '  static int total = 0;', '  hits++;', '  calls++;', '  total++;', '  printf("%d %d %d\\n", hits, calls, total);', '}', '', 'int main(void) {', '  visit();', '  visit();', '  return 0;', '}');
const memStack = L('#include <stdio.h>', '', 'void down(int n) {', '  if (n == 0) return;', '  printf("in %d\\n", n);', '  down(n - 1);', '  printf("out %d\\n", n);', '}', '', 'int main(void) {', '  down(3);', '  return 0;', '}');
const memBad = L('#include <stdio.h>', '', 'int *bad(void) {', '  int n = 5;', '  return &n;', '}', '', 'int main(void) {', '  printf("bad is never called\\n");', '  return 0;', '}');
const memBig = P('char buf[100000];', 'printf("%zu\\n", sizeof buf);');
export const memSnippet = L('#include <stdio.h>', '', 'static int made = 0;', '', 'int make_id(void) {', '  static int next = 100;', '  int local = next;', '  next++;', '  made++;', '  return local;', '}', '', 'int main(void) {', '  int a = make_id();', '  int b = make_id();', '  printf("%d %d made %d\\n", a, b, made);', '  return 0;', '}');

// ---------------------------------------------------------------- c-pointers
const ptBasic = P('int x = 10;', 'int *p = &x;', '*p = *p + 5;', 'printf("%d %d\\n", x, *p);', 'printf("%d\\n", p == &x);');
const ptNull = P('int *p = NULL;', 'int v = 3;', 'if (p == NULL) printf("p is empty\\n");', 'p = &v;', 'if (p != NULL) printf("p -> %d\\n", *p);');
const ptAlias = P('int x = 2;', 'int *a = &x;', 'int *b = &x;', '*a = 10;', '*b += 5;', 'printf("%d %d %d\\n", x, *a, *b);');
const ptPP = P('int x = 1, y = 2;', 'int *p = &x;', 'int **pp = &p;', '**pp = 10;', '*pp = &y;', '**pp = 20;', 'printf("%d %d %d\\n", x, y, *p);');
const ptOut = L('#include <stdio.h>', '', 'void divmod(int a, int b, int *q, int *r) {', '  *q = a / b;', '  *r = a % b;', '}', '', 'int main(void) {', '  int quo = 0, rem = 0;', '  divmod(17, 5, &quo, &rem);', '  printf("%d %d\\n", quo, rem);', '  return 0;', '}');
const ptSwap = L('#include <stdio.h>', '', 'void swap(int *a, int *b) {', '  int t = *a;', '  *a = *b;', '  *b = t;', '}', '', 'int main(void) {', '  int x = 1, y = 2;', '  swap(&x, &y);', '  printf("%d %d\\n", x, y);', '  return 0;', '}');
export const ptSnippet = L('#include <stdio.h>', '', 'void add_to(int *total, int n) {', '  if (total == NULL) return;', '  *total += n;', '}', '', 'int main(void) {', '  int sum = 0;', '  add_to(&sum, 4);', '  add_to(&sum, 6);', '  add_to(NULL, 99);', '  printf("sum %d\\n", sum);', '  return 0;', '}');

// ---------------------------------------------------------------- c-pointer-arith
const paDecay = P('int a[3] = {10, 20, 30};', 'int *p = a;', 'printf("%d %d %d\\n", a[1], *(a + 1), p[1]);');
const paWalk = P('int a[4] = {3, 5, 7, 9};', 'int sum = 0;', 'for (int *q = a; q < a + 4; q++) {', '  sum += *q;', '}', 'printf("%d\\n", sum);');
const paDiff = P('int a[5] = {0};', 'int *first = a;', 'int *last = a + 4;', 'int *end = a + 5;', 'printf("%td %td\\n", last - first, end - first);');
const paParam = L('#include <stdio.h>', '', 'void show(const int a[4]) {', '  printf("%d\\n", sizeof a == sizeof(const int *));', '}', '', 'int main(void) {', '  int v[4] = {1, 2, 3, 4};', '  printf("%zu\\n", sizeof v / sizeof v[0]);', '  show(v);', '  return 0;', '}');
const paTwoD = L('#include <stdio.h>', '', 'int total(int m[][3], int rows) {', '  int s = 0;', '  for (int r = 0; r < rows; r++)', '    for (int c = 0; c < 3; c++) s += m[r][c];', '  return s;', '}', '', 'int main(void) {', '  int grid[2][3] = {{1, 2, 3}, {4, 5, 6}};', '  int (*row)[3] = grid;', '  printf("%d %d\\n", row[1][2], total(grid, 2));', '  return 0;', '}');
const paRange = L('#include <stdio.h>', '#include <stddef.h>', '#include <stdint.h>', '', 'int main(void) {', '  int a[5] = {1, 2, 3, 4, 5};', '  ptrdiff_t d = &a[4] - &a[1];', '  uintptr_t bits = (uintptr_t)&a[2];', '  int *back = (int *)bits;', '  printf("%td %d %d\\n", d, back == &a[2], &a[3] > &a[1]);', '  return 0;', '}');
export const paSnippet = P('int a[5] = {2, 4, 6, 8, 10};', 'int *p = a + 1;', 'int *end = a + 5;', 'int sum = 0;', 'while (p != end) {', '  sum += *p;', '  p++;', '}', 'printf("sum %d, count %td\\n", sum, end - (a + 1));');

// ---------------------------------------------------------------- c-pointer-decls
const pdRead = P('int x = 1, y = 2, z = 3;', 'int *a[3] = {&x, &y, &z};', 'int row[3] = {7, 8, 9};', 'int (*b)[3] = &row;', 'printf("%d %d\\n", *a[1], (*b)[2]);');
const pdConst = P('int v = 1, w = 2;', 'const int *a = &v;', 'int *const b = &v;', 'a = &w;', '*b = 5;', 'printf("%d %d\\n", *a, *b);');
const pdPP = P('char *names[] = {"ann", "bo"};', 'char **pp = names;', 'printf("%s %s\\n", pp[0], *(pp + 1));');
const pdTypedef = L('#include <stdio.h>', '', 'typedef int (*binop)(int, int);', '', 'int add(int a, int b) { return a + b; }', 'int mul(int a, int b) { return a * b; }', '', 'int main(void) {', '  binop ops[2] = {add, mul};', '  printf("%d %d\\n", ops[0](3, 4), ops[1](3, 4));', '  return 0;', '}');
const pdComplex = L('#include <stdio.h>', '', 'static int v = 42;', '', 'int *get(int n) {', '  (void)n;', '  return &v;', '}', '', 'int main(void) {', '  int *(*pf)(int) = get;', '  printf("%d\\n", *pf(0));', '  return 0;', '}');
export const pdSnippet = P('int n = 5;', 'const int *reader = &n;', 'int *const fixed = &n;', '*fixed = 6;', 'printf("%d %d\\n", *reader, *fixed);');

// ---------------------------------------------------------------- c-strings
const stOne = PI(['<string.h>'], 'char a[] = "hi";', "char b[] = {'h', 'i', '\\0'};", 'printf("%zu %zu %d\\n", sizeof a, strlen(a), a[2] == \'\\0\');', 'printf("%s %s\\n", a, b);');
const stLit = P('const char *msg = "hello";', 'char buf[] = "hello";', "buf[0] = 'J';", 'printf("%s %s\\n", buf, msg);');
const stLib = PI(['<string.h>'], 'const char *s = "key=value";', "const char *eq = strchr(s, '=');", 'printf("%s\\n", eq + 1);', 'printf("%d %d\\n", strcmp("abc", "abd") < 0, strstr(s, "zz") == NULL);', 'printf("%zu\\n", strlen(s));');
const stSnprintf = P('char buf[8];', 'int n = snprintf(buf, sizeof buf, "%s-%d", "item", 12345);', 'printf("%s %d\\n", buf, n);');
const stCtype = PI(['<ctype.h>', '<string.h>'], 'char d[] = "a1b22";', 'int sum = 0;', 'for (int i = 0; d[i] != \'\\0\'; i++) {', '  if (isdigit((unsigned char)d[i])) sum += d[i] - \'0\';', '}', 'char z[4];', "memset(z, 'x', 3);", "z[3] = '\\0';", 'printf("%d %s\\n", sum, z);');
const stParse = L('#include <stdio.h>', '#include <stdlib.h>', '', 'int main(void) {', '  const char *in = "42abc";', '  char *end;', '  long v = strtol(in, &end, 10);', '  printf("%ld [%s]\\n", v, end);', '  in = "xyz";', '  v = strtol(in, &end, 10);', '  printf("%ld %d\\n", v, end == in);', '  return 0;', '}');
const stBytes = PI(['<string.h>'], 'printf("%zu\\n", strlen("caf\\xc3\\xa9"));');
export const stSnippet = PI(['<string.h>'], 'char name[16] = "Ada";', 'size_t len = strlen(name);', 'name[len] = \'!\';', 'name[len + 1] = \'\\0\';', 'printf("%s has %zu letters, array holds %zu\\n", name, len, sizeof name);');

// ---------------------------------------------------------------- c-structs
const sdBasic = L('#include <stdio.h>', '', 'struct point {', '  int x;', '  int y;', '};', '', 'int main(void) {', '  struct point p = {3, 4};', '  struct point q = {.y = 8, .x = 1};', '  printf("%d %d %d %d\\n", p.x, p.y, q.x, q.y);', '  return 0;', '}');
const sdArrow = L('#include <stdio.h>', '', 'struct point {', '  int x;', '  int y;', '};', '', 'void move(struct point *p, int dx) {', '  p->x += dx;', '  (*p).y += dx;', '}', '', 'int main(void) {', '  struct point a = {1, 2};', '  move(&a, 9);', '  printf("%d %d\\n", a.x, a.y);', '  return 0;', '}');
const sdCopy = L('#include <stdio.h>', '', 'struct box {', '  int id;', '  int *count;', '};', '', 'int main(void) {', '  int n = 1;', '  struct box a = {1, &n};', '  struct box b = a;', '  b.id = 2;', '  *b.count = 5;', '  printf("%d %d %d\\n", a.id, b.id, *a.count);', '  return 0;', '}');
const sdArr = L('#include <stdio.h>', '', 'struct item {', '  const char *name;', '  int qty;', '};', '', 'int main(void) {', '  struct item inv[] = {{"nut", 5}, {"bolt", 3}};', '  int total = 0;', '  for (size_t i = 0; i < sizeof inv / sizeof inv[0]; i++) total += inv[i].qty;', '  printf("%s %d\\n", inv[1].name, total);', '  return 0;', '}');
const sdNode = L('#include <stdio.h>', '', 'struct node {', '  int value;', '  struct node *next;', '};', '', 'int main(void) {', '  struct node c = {3, NULL};', '  struct node b = {2, &c};', '  struct node a = {1, &b};', '  for (struct node *p = &a; p != NULL; p = p->next) printf("%d ", p->value);', '  printf("\\n");', '  return 0;', '}');
const sdPad = L('#include <stdio.h>', '', 'struct loose { char a; int b; char c; };', 'struct tight { int b; char a; char c; };', '', 'int main(void) {', '  printf("%zu %zu\\n", sizeof(struct loose), sizeof(struct tight));', '  return 0;', '}');
export const sdSnippet = L('#include <stdio.h>', '', 'struct rect {', '  int w;', '  int h;', '};', '', 'int area(struct rect r) {', '  r.w += 1;', '  return r.w * r.h;', '}', '', 'int main(void) {', '  struct rect r = {.w = 3, .h = 4};', '  printf("%d %d\\n", area(r), r.w);', '  return 0;', '}');

// ---------------------------------------------------------------- c-enums-unions
const euTable = L('#include <stdio.h>', '', 'enum color { RED, GREEN, BLUE, COLOR_COUNT };', '', 'static const char *names[COLOR_COUNT] = {', '  [RED] = "red", [GREEN] = "green", [BLUE] = "blue"', '};', '', 'int main(void) {', '  for (int c = 0; c < COLOR_COUNT; c++) printf("%d=%s ", c, names[c]);', '  printf("\\n");', '  return 0;', '}');
const euSwitch = L('#include <stdio.h>', '', 'enum color { RED, GREEN, BLUE };', '', 'const char *mood(enum color c) {', '  switch (c) {', '    case RED: return "warm";', '    case GREEN: return "calm";', '    case BLUE: return "cool";', '  }', '  return "?";', '}', '', 'int main(void) {', '  printf("%s %s\\n", mood(GREEN), mood(BLUE));', '  return 0;', '}');
const euFlags = L('#include <stdio.h>', '', 'enum perm { P_READ = 1, P_WRITE = 2, P_EXEC = 4 };', '', 'int main(void) {', '  unsigned f = P_READ | P_EXEC;', '  f |= P_WRITE;', '  f &= ~(unsigned)P_READ;', '  printf("%u %d\\n", f, (f & P_EXEC) != 0);', '  return 0;', '}');
const euUnion = L('#include <stdio.h>', '', 'union num {', '  int i;', '  double d;', '};', '', 'int main(void) {', '  union num u;', '  u.i = 5;', '  u.d = 2.5;', '  printf("%.1f %d\\n", u.d, sizeof(union num) == sizeof(double));', '  return 0;', '}');
const euTagged = L('#include <stdio.h>', '', 'enum kind { K_INT, K_DBL };', 'struct value {', '  enum kind kind;', '  union { int i; double d; } as;', '};', '', 'void show(struct value v) {', '  if (v.kind == K_INT) printf("int %d\\n", v.as.i);', '  else printf("double %.1f\\n", v.as.d);', '}', '', 'int main(void) {', '  struct value a = {K_INT, {.i = 7}};', '  struct value b = {K_DBL, {.d = 2.5}};', '  show(a);', '  show(b);', '  return 0;', '}');
export const euSnippet = L('#include <stdio.h>', '', 'enum size { SMALL = 1, MEDIUM = 5, LARGE, SIZE_COUNT };', '', 'int main(void) {', '  printf("%d %d %d\\n", SMALL, MEDIUM, LARGE);', '  printf("%d\\n", SIZE_COUNT);', '  return 0;', '}');

export default {
  'c-memory-model': [
    guess('Two separate variables hold the same value. What does this print?', memFirst, ['1', '0', 'It does not compile'], 1, 'Memory is a row of numbered bytes. Each variable occupies its own bytes, so two different variables always have different addresses, even when their values are equal. `&a` means the address of a.', '0'),
    explain(
      'Memory is numbered bytes',
      'Picture memory as a long row of boxes, each one byte, each with a number: its address. A variable is an object: a few bytes at some address. An int is 4 bytes here (the platform decides), so x and y below sit in different boxes even though both hold 7. `&x` is the address of x. The program prints `4`, then `1 0` (x is at its own address, not at y\'s), then `1` (the values are equal). In Python and Java a variable refers to an object; in C the variable is the bytes.',
      memBytes,
      '4\n1 0\n1',
    ),
    explain(
      'Three lifetimes',
      'Every object lives for a limited time, its lifetime. Automatic objects (ordinary locals and parameters) are created when their block starts and die when it ends. Static objects (globals, and locals marked `static`) live for the whole program. Allocated objects, made with malloc in Chapter 2, live until you free them. In the program, `hits` and `total` survive between calls and `calls` starts again. It prints `1 1 1`, then `2 1 2`.',
      memLife,
      '1 1 1\n2 1 2',
    ),
    explain(
      'Stack frames',
      'Each call to a function gets a block of memory called a frame, holding its parameters and automatic locals. Frames are stacked: a call adds one on top, and a return removes it, so its bytes are free to be reused by the next call. Recursion therefore gives every call its own n. The program prints `in 3`, `in 2`, `in 1`, then `out 1`, `out 2`, `out 3`: the calls wait on the stack and finish in reverse order.',
      memStack,
      'in 3\nin 2\nin 1\nout 1\nout 2\nout 3',
    ),
    explain(
      'Never return the address of a local',
      'When `bad` returns, its frame is gone, so the address of `n` points at storage that no longer belongs to n. Using it later is undefined behaviour: it may print the old 5, print garbage, or crash. clang warns [-Wreturn-stack-address], and the program below never calls `bad`, so it only prints `bad is never called`. Safe ways: return the value, return the address of a static or allocated object, or let the caller pass in the storage.',
      memBad,
      { output: 'bad is never called', allowWarnings: true },
    ),
    explain(
      'The stack is small',
      'The stack holds all the frames, and it has a fixed size: about 512 KiB in the Inkling runner and often 8 MiB on Linux. A huge local array, or a recursion with no end, can use it all, and the program may crash or corrupt other data. This array of 100000 bytes is a fifth of that stack. Big buffers belong in static or allocated memory, and deep recursion can be replaced by a loop with a stack you manage yourself. The program prints `100000`.',
      memBig,
      '100000',
    ),
    watch('Run it and compare the three kinds: `local` is a fresh automatic object on every call, `next` is a static local that keeps growing, and `made` is a file-level static that the function also updates. The two ids are 100 and 101, and made is 2.'),
    gotcha('A pointer to a dead object looks exactly like a good one: nothing marks it, and the program may still seem to work. Coming from Java or Python: there is no garbage collector, so nothing keeps an object alive because you still hold its address. When in doubt, ask where the bytes live and when their lifetime ends.'),
    recap(
      'An object is bytes at an address; each variable has its own bytes, so different variables have different addresses.',
      'Automatic objects die at the end of their block, static ones live for the whole program, allocated ones until freed.',
      'Never keep the address of a local after its function returns; the stack is small, so keep big buffers and deep recursion off it.',
    ),
  ],

  'c-pointers': [
    guess('What does this print?', P('int x = 5;', 'int *p = &x;', '*p = 9;', 'printf("%d\\n", x);'), ['5', '9', 'An address'], 1, '`p` holds the address of x. `*p = 9;` follows the address and stores 9 in the box it points to, which is x itself.', '9'),
    explain(
      '& and *',
      'A pointer is a variable that holds an address. `int *p` declares p as a pointer to an int. `&x` gives the address of x, so `p = &x` makes p point at x. `*p` follows the pointer to the int itself, and works for reading and for writing. So the program changes x without naming it: it prints `15 15`, and then `1`, because p holds exactly &x. Unlike a Java reference or a Python name, a pointer is an ordinary value you can copy, compare and store.',
      ptBasic,
      '15 15\n1',
    ),
    explain(
      'NULL: pointing at nothing',
      'A pointer must point at something valid before you follow it. `NULL` is the value for "points at nothing"; it comes with `<stdio.h>` and `<stddef.h>`, and C23 adds the keyword `nullptr`. Test with `p == NULL` or `if (p)` before using `*p`. Following a NULL pointer is undefined behaviour: on a PC it usually crashes, and on this runner it silently reads address 0, so you cannot count on a crash to find the bug. The program prints `p is empty`, then `p -> 3`.',
      ptNull,
      'p is empty\np -> 3',
    ),
    explain(
      'Two pointers, one object',
      'Several pointers may hold the same address. Then they are aliases: a change through one is visible through the others and through the variable. The program writes 10 through a, then adds 5 through b, and all three ways of reading the object agree: it prints `15 15 15`. Copying a pointer (`b = a`) copies the address, not the object. When a function receives two pointers, the question "could they be the same object?" is often the key to a bug.',
      ptAlias,
      '15 15 15',
    ),
    explain(
      'Pointer to pointer',
      'A pointer is an object too, so it has an address, and another pointer can hold it: `int **pp = &p` makes pp a pointer to a pointer to an int. `*pp` is p itself, and `**pp` is the int at the end of the chain. Assigning `*pp = &y` repoints p, while `**pp = 20` changes the int. This is how a function changes which object a caller\'s pointer refers to. The program prints `10 20 20`.',
      ptPP,
      '10 20 20',
    ),
    explain(
      'Out-parameters',
      'A function returns one value, but it can also fill in the caller\'s variables if you pass their addresses. The function writes through the pointers, and the caller reads the results afterwards. Pointer arguments are still copies, but copies of the address, so both sides refer to the same object. This is why scanf needs `&a`: it must know where to store. The program prints `3 2`, the quotient and remainder of 17 and 5.',
      ptOut,
      '3 2',
    ),
    explain(
      'The classic swap',
      'Chapter 0 showed that a function cannot swap two ints it receives by value. With pointers it can: the function reads and writes through the addresses. `*a` and `*b` are the callers\' variables; `t` is a temporary that holds one value while the other moves. The call must pass the addresses, `&x` and `&y`. The program prints `2 1`. Languages with references hide this step; in C you write the `&` and the `*` yourself.',
      ptSwap,
      '2 1',
    ),
    watch('Run it and follow `sum`: the first call adds 4, the second adds 6, and the third passes NULL, which the function checks for and ignores. Without that check, the third call would write through a pointer to nothing.'),
    gotcha('`int *p;` creates a pointer with no value: it holds garbage, so following it is undefined behaviour. Always initialise a pointer, to an address or to NULL. In a declaration `int *a, b;` only a is a pointer; b is a plain int. Write one declaration per line to avoid that surprise.'),
    recap(
      '`&x` is the address of x; `*p` is the object p points to; both reading and writing work through it.',
      'Copying a pointer copies the address, so two pointers can alias one object; NULL means "points at nothing" and must be checked.',
      'Pass addresses to let a function change the caller\'s variables (out-parameters, swap); `int **` points at a pointer.',
    ),
  ],

  'c-pointer-arith': [
    guess('What does this print?', P('int a[3] = {5, 6, 7};', 'int *p = a;', 'printf("%d\\n", *(p + 2));'), ['5', '7', 'An address'], 1, '`p + 2` is the address two elements after p, so `*(p + 2)` is the third element of the array, 7.', '7'),
    explain(
      'An array name becomes a pointer',
      'In most expressions an array name turns into a pointer to its first element; this is called decay. The subscript is defined on top of that: `a[i]` means `*(a + i)`. So all three forms below read the second element, and `p[1]` works on a pointer exactly as on the array. The program prints `20 20 20`. Python and Java arrays know their length and check indexes; a C array is only a run of elements, and a pointer into it has neither.',
      paDecay,
      '20 20 20',
    ),
    explain(
      'Adding to a pointer moves whole elements',
      'Adding 1 to a pointer moves it to the next element, whatever the element size: for an `int *` it moves by `sizeof(int)` bytes, for a `char *` by 1. C does the scaling for you, so `p + 3` is three elements ahead. That makes a pointer loop natural: start at the first element and stop at `a + 4`, the address just after the last one. The program adds 3, 5, 7 and 9 and prints `24`.',
      paWalk,
      '24',
    ),
    explain(
      'Subtracting, and one past the end',
      'Two pointers into the same array can be subtracted; the result is the number of elements between them, of type `ptrdiff_t`, printed with `%td`. A pointer may point at any element or one past the last (`a + 5` for five elements), and you may compare it, but you must not follow the one-past pointer. Going further, or before the first element, is undefined behaviour even if you never follow it. The program prints `4 5`.',
      paDiff,
      '4 5',
    ),
    explain(
      'Array parameters are pointers',
      'A parameter written like an array, `const int a[4]`, is really a pointer, `const int *a`. The 4 is ignored. So inside the function `sizeof a` is the size of a pointer, not of the array, and clang warns [-Wsizeof-array-argument]. The length is lost, which is why functions take a separate count. The program prints `4` from main, where the array is known, and `1` because inside show the sizes of `a` and `const int *` are equal.',
      paParam,
      { output: '4\n1', allowWarnings: true },
    ),
    explain(
      'Pointers to arrays and 2-D arrays',
      'A 2-D array is an array of rows. Passing it to a function decays to a pointer to its first row, so the parameter must give the row length: `int m[][3]` means `int (*m)[3]`, a pointer to an array of 3 ints. The parentheses matter: `int *m[3]` would be 3 pointers. A variable of that type can walk the rows too, so `row[1][2]` is row 1, column 2. The program prints `6 21`.',
      paTwoD,
      '6 21',
    ),
    explain(
      'Valid pointer arithmetic',
      'Keep every pointer inside one array or one past its end; compare or subtract pointers only when they point into the same array. Use `ptrdiff_t` for a difference and `uintptr_t` (from `<stdint.h>`) when you must turn a pointer into an integer and back; an `int` may be too small. The program subtracts &a[1] from &a[4], round-trips a pointer through uintptr_t and compares two element addresses. `(uintptr_t)e` is a cast: it converts e to that type. It prints `3 1 1`.',
      paRange,
      '3 1 1',
    ),
    watch('Run it and trace `p`: it starts at the second element and stops when it equals `end`, one past the last. The sum covers 4, 6, 8 and 10, and the pointer difference gives the count.'),
    gotcha('Comparing with `<=` against the one-past pointer, or looping while `p <= end`, reads one element too many. Prefer `p != end` or `p < end`. Coming from Java or Python: `for x in list` hides all of this; in C the loop bounds are yours to get right, and nothing checks them.'),
    recap(
      '`a[i]` is `*(a + i)`; an array name decays to a pointer to its first element, and an array parameter is just a pointer.',
      'Adding n to a pointer moves n elements; subtracting pointers gives a `ptrdiff_t` count; one past the end is allowed but not followable.',
      'A 2-D array parameter needs the row length (`int m[][3]`); use `uintptr_t` for pointer-to-integer round trips.',
    ),
  ],

  'c-pointer-decls': [
    reasoned('What is `p` in `char *const p`?', ['A pointer that is fixed to one address, to a char that can change', 'A pointer to a char that cannot be changed through p', 'A constant char'], 0, 'Read it from the name outward: p is a constant pointer to char. The char may change through p, but p itself can never point somewhere else.', 'cppreference "Pointer declaration": char *const p is a const pointer to char; const char *p is a pointer to const char.'),
    explain(
      'Read declarations from the name outward',
      'Start at the name, then read right (array `[]` or function `()`) before left (`*` is "pointer to"). `int *a[3]` : a is an array of 3 pointers to int. `int (*b)[3]` : the parentheses bind `*` to b first, so b is a pointer to an array of 3 ints. The program stores three addresses in a, points b at a row, and prints `2 9`. Without the parentheses you have the other type; this one detail separates arrays of pointers from pointers to arrays.',
      pdRead,
      '2 9',
    ),
    explain(
      'const: which thing is fixed?',
      '`const` applies to what is on its left (or to the type, if nothing is). `const int *a` : a points to an int you may not change through a, but a may move. `int *const b` : b is fixed to one address, but the int it points at can change. `const int *const c` fixes both. In the program a is moved to w and b writes 5 into v, so it prints `2 5`. A `const char *` parameter promises the function will not modify the string.',
      pdConst,
      '2 5',
    ),
    explain(
      'char ** and argv',
      'A `char *` points at the first char of a string, and a `char **` points at a char pointer, so it names a list of strings. This is the type of `argv` in `main(int argc, char **argv)`, the same as `char *argv[]`. `pp[0]` is the first string and `*(pp + 1)` is the second. Both are char pointers, so printf prints them with `%s`. The next lesson explains strings; here, only the type matters. The program prints `ann bo`.',
      pdPP,
      'ann bo',
    ),
    explain(
      'typedef and function pointers',
      '`typedef` gives a name to a type, so the type is easier to write and read. A function has an address too, and a function pointer stores it: `int (*f)(int, int)` is a pointer to a function taking two ints and returning an int. The typedef `binop` names that whole type. A table of functions, as in the program, picks behaviour by index; interpreters and callbacks are built this way. The program prints `7 12`.',
      pdTypedef,
      '7 12',
    ),
    explain(
      'Reading a harder declaration',
      'Apply the same rule step by step to `int *(*pf)(int)`. The name is pf. The `*` inside the first parentheses makes it a pointer. The `(int)` after that makes it a function taking an int. The `int *` at the start is what the function returns. So pf is a pointer to a function taking an int and returning a pointer to int. The program calls get through pf, follows the returned pointer and prints `42`. Write complex types with typedef.',
      pdComplex,
      '42',
    ),
    watch('Run it and say which of the two pointers can change the int and which can move. Then try `reader = NULL;` (allowed) and `fixed = NULL;` (a compile error) to see which const is which.'),
    gotcha('`const char *p` and `char const *p` mean the same thing; `char *const p` is different. If you cannot tell, find the `*`: const to its left fixes the pointed-to data, const to its right fixes the pointer. Coming from Java: `final` fixes the variable (like `char *const`), not the object (the data).'),
    recap(
      'Read a declaration from the name: right first (`[]`, `()`), then left; parentheses change the order.',
      '`const T *p` fixes the data, `T *const p` fixes the pointer; `char **` is a pointer to a char pointer, as in argv.',
      '`typedef` names a type; `int (*f)(int)` is a function pointer, and a typedef makes it readable.',
    ),
  ],

  'c-strings': [
    guess('What does this print?', PI(['<string.h>'], 'char s[] = "hi";', 'printf("%zu\\n", sizeof s);'), ['2', '3', '4'], 1, 'A C string is an array of chars that ends with a `\\0` character. "hi" needs h, i and the terminator: 3 chars.', '3'),
    explain(
      'A string is a char array ending in \\0',
      'C has no string type. A string is an array of chars whose end is marked by the character `\\0` (NUL, the value 0). `strlen` counts the chars before it, so the array needs length + 1 bytes. `"hi"` makes a 3-byte array, and the two arrays below are identical. The program prints `3 2 1`, then `hi hi`. Because the end is only a marker, a string with no `\\0` runs on into whatever memory follows. A `\\0` written inside a literal ends strlen early, but the array still holds every byte plus the final `\\0`. Python and Java strings carry their length; C strings do not.',
      stOne,
      '3 2 1\nhi hi',
    ),
    explain(
      'Literals are read-only',
      'A string literal such as `"hello"` is stored by the compiler, and changing it is undefined behaviour. Declare a pointer to it as `const char *`. To get text you may edit, copy it into your own array: `char buf[] = "hello"` creates a writable copy. Here the copy is changed to Jello and the literal is untouched. The program prints `Jello hello`. Writing through `char *p = "hello"` compiles in C but may crash or be silently ignored.',
      stLit,
      'Jello hello',
    ),
    explain(
      'Searching and comparing',
      '`strlen(s)` counts chars. `strncmp(a, b, n)` compares at most n chars, so `strncmp(s, "ver", 3) == 0` also holds for "verbose": a prefix test. `strcmp(a, b)` returns 0 when equal, a negative number when a sorts first and a positive number otherwise; it is never a plain true/false, and `==` on strings compares addresses, not text. `strchr(s, c)` finds the first char and `strstr(s, t)` the first substring, both returning NULL when absent. The program prints `value`, then `1 1`, then `9`. Include `<string.h>` for all of these.',
      stLib,
      'value\n1 1\n9',
    ),
    explain(
      'Copying without overflowing',
      '`strcpy` and `strcat` write until the source ends, whatever the destination size: an overflow is a classic bug. `strncpy` may leave the result without a `\\0`. The safe choice is `snprintf(buf, size, format, ...)`: it never writes more than size bytes, always ends with `\\0`, and returns the length the full text needed. If that is not less than size, the text was cut. Here "item-12345" is 10 chars in an 8-byte buffer. The program prints `item-12 10`.',
      stSnprintf,
      'item-12 10',
    ),
    explain(
      'Bytes, characters and ctype',
      '`memcpy`, `memset` and `memcmp` work on a count of bytes, not on strings. `<ctype.h>` tests chars: `isdigit`, `isalpha`, `tolower`; cast the char to `unsigned char` first, because a plain char may be negative and `isdigit(-5)` is undefined. A char is a small integer, so `d[i] - \'0\'` turns a digit char into its value. The program adds the digits of "a1b22" and fills z with three x chars: it prints `5 xxx`. Letters are in order in ASCII, but do not rely on it for anything but digits.',
      stCtype,
      '5 xxx',
    ),
    explain(
      'Parsing numbers',
      '`strtol(text, &end, 10)` turns text into a long. It stores in `end` where it stopped, so `end == text` means no digits were found, and a non-empty `*end` means leftover text. `atoi` cannot report either problem; avoid it. A full check also sets `errno` to 0 first and tests for ERANGE afterwards (from `<errno.h>`). `strtod` does the same for doubles. The program prints `42 [abc]`, then `0 1` for the text "xyz".',
      stParse,
      '42 [abc]\n0 1',
    ),
    watch('Run it and see that `sizeof name` is the whole array (16) while `strlen` stops at the \\0. The program overwrites the old \\0 with an exclamation mark and writes a new \\0 after it.'),
    gotcha(
      'The C library counts bytes, not characters. The accented letter in "caf\\xc3\\xa9" is two bytes in UTF-8, so strlen reports 5 for a 4-letter word, and isalpha cannot judge such bytes. Python and Java count characters and handle encoding for you; here a \\0 byte inside the text also ends it early. The program prints `5`.',
      stBytes,
      '5',
    ),
    recap(
      'A string is a char array ending in `\\0`; it needs length + 1 bytes, and `==` compares addresses, so use strcmp.',
      'Literals are read-only: use `const char *` for them and a `char[]` copy to edit; prefer snprintf to strcpy and strcat and check its return.',
      'strtol with endptr reports bad input where atoi cannot; strlen counts bytes, not characters.',
    ),
  ],

  'c-structs': [
    guess('What does this print?', L('#include <stdio.h>', '', 'struct pt {', '  int x;', '  int y;', '};', '', 'int main(void) {', '  struct pt a = {1, 2};', '  struct pt b = a;', '  b.x = 9;', '  printf("%d %d\\n", a.x, b.x);', '  return 0;', '}'), ['1 9', '9 9', '1 1'], 0, 'A struct assignment copies all the members into the new object. After that a and b are independent: changing b.x does not touch a.x.', '1 9'),
    explain(
      'Members and initialisers',
      'A struct groups named members of different types into one object. `struct point { int x; int y; };` is a new type; `struct point p` makes an object with two ints, and `p.x` reads one member. Initialise with braces in order, or by name with designated initialisers, which are clearer and let you skip members: any member you leave out becomes 0. The program prints `3 4 1 8`. Unlike a Java class, a struct has no methods, no hidden header and no references; it is just its members.',
      sdBasic,
      '3 4 1 8',
    ),
    explain(
      'Pointers to structs and ->',
      'To change a struct in a function, pass its address. Through a pointer, `p->x` means `(*p).x` : follow the pointer, then take the member. Both forms appear in the program. Passing a pointer also avoids copying a large struct on every call. Use `.` on a struct object and `->` on a pointer to one; mixing them up is a compile error. The program moves the point by 9 in both directions and prints `10 11`.',
      sdArrow,
      '10 11',
    ),
    explain(
      'Copies are shallow',
      'Assigning a struct copies every member, byte for byte. That includes an array member, which is copied whole. But a pointer member is copied as an address, so the original and the copy still point at the same object: this is a shallow copy. In the program, b gets its own id, but both boxes share n. It prints `1 2 5`. A function can also take or return a struct by value: the whole struct is copied. In Java the assignment would share the whole object; in C only what a pointer reaches is shared.',
      sdCopy,
      '1 2 5',
    ),
    explain(
      'Arrays of structs and nested structs',
      'Structs can sit in arrays and inside other structs. `inv[1].name` is the name member of the second element, and `sizeof inv / sizeof inv[0]` counts elements as for any array. A struct may contain another struct by value: `struct line { struct point a, b; };` and `l.a.x` reaches in. The program adds the quantities and prints `bolt 8`. A struct cannot contain itself by value, but it can contain a pointer to its own type, which the next part uses.',
      sdArr,
      'bolt 8',
    ),
    explain(
      'Self-referential nodes',
      'A struct may hold a pointer to its own type. That is the building block of linked lists and trees: each node holds a value and the address of the next node. The last node\'s `next` is NULL. This list has three nodes, built here on the stack so that nothing needs malloc yet. The loop starts at the first node, follows `next`, and stops at NULL. The program prints `1 2 3`.',
      sdNode,
      '1 2 3',
    ),
    explain(
      'Padding',
      'The compiler may insert unused bytes between members so each one sits at an address it likes; that is padding. So `sizeof` a struct can be larger than the sum of its members, and member order changes it. On this runner the loose layout takes 12 bytes and the tight one 8, and the program prints `12 8`; other platforms may differ, but never rely on a layout. Do not compare structs with memcmp: the padding bytes have no defined values.',
      sdPad,
      '12 8',
    ),
    watch('Run it and see that area changes its own copy of r: the width becomes 4 inside area, so the area is 16, while main still sees 3. Pass a pointer if the function should change the original.'),
    gotcha('A struct copy shares whatever its pointers reach, so two structs can silently control the same memory, and freeing it twice (Chapter 2) is a bug. Also write `struct point` in full, or add `typedef struct point point;`: the tag alone is not a type name in C. Coming from Java: no struct is ever a reference, unless you take its address.'),
    recap(
      'A struct is a group of named members; `.` reaches a member of an object and `->` a member through a pointer.',
      'Assignment copies the members (shallow): arrays inside are copied, pointers are shared; designated initialisers name members.',
      'Self-referential structs use a pointer to their own type; padding makes sizeof larger than the sum, so never compare structs with memcmp.',
    ),
  ],

  'c-enums-unions': [
    guess('What does this print?', L('#include <stdio.h>', '', 'enum color { RED, GREEN = 5, BLUE };', '', 'int main(void) {', '  printf("%d %d %d\\n", RED, GREEN, BLUE);', '  return 0;', '}'), ['0 1 2', '0 5 6', '0 5 5'], 1, 'Enumerators are named int constants. The first is 0, a value you write sets that one, and each enumerator after it is one more than the one before.', '0 5 6'),
    explain(
      'Enums, COUNT and name tables',
      'An enum defines named integer constants: `enum color { RED, GREEN, BLUE }` makes RED 0, GREEN 1 and BLUE 2. They are plain ints. A final `COLOR_COUNT` constant then equals the number of real values, so it can size a table and bound a loop. A name table indexed by the enum, built with designated initialisers `[RED] = "red"`, keeps names and values in step even if you reorder the enum. The program prints `0=red 1=green 2=blue`.',
      euTable,
      '0=red 1=green 2=blue',
    ),
    explain(
      'switch over an enum',
      'A switch on an enum value reads clearly, and clang warns [-Wswitch] when a case for one of the constants is missing, which flags every switch you forgot to extend after adding a value. Keep that warning working: a `default:` branch would silence it. The enum type does not stop you from passing 7, so keep a return after the switch for values outside the list. The program prints `calm cool`. The size of an enum type is up to the compiler, so never rely on it.',
      euSwitch,
      'calm cool',
    ),
    explain(
      'Flag enums',
      'To store several yes/no options in one number, give each constant its own bit: 1, 2, 4, 8. Then `|` sets bits, `&` tests them, and `&= ~x` clears one (`~` flips every bit). Each of these works on a whole number bit by bit. Here f starts with read and exec, gains write and loses read, leaving write and exec. Test with `(f & P_EXEC) != 0`. The program prints `6 1`. Use unsigned for the flag variable, since bit operations on signed numbers are error-prone.',
      euFlags,
      '6 1',
    ),
    explain(
      'Unions overlap their members',
      'A union holds one of several members, all stored in the same bytes. Writing one member replaces the others. Its size is at least that of the largest member. Reading the member you wrote last is always fine; reading another one reinterprets the same bytes, so the result depends on the platform. In the program, the double is written last, so reading it is right. It prints `2.5 1`. Use a union to save space when only one alternative is in use at a time.',
      euUnion,
      '2.5 1',
    ),
    explain(
      'Tagged unions',
      'A union cannot tell you which member is valid. So put it in a struct beside an enum tag that records the choice, and test the tag before reading. This pattern, a tagged union, is how C represents values that can be one of several kinds: tokens, JSON values, interpreter objects. The program stores an int in a and a double in b, and show reads the right member of each: it prints `int 7`, then `double 2.5`. Rust and Java call this a sum type or a variant.',
      euTagged,
      'int 7\ndouble 2.5',
    ),
    watch('Run it and check the numbers against the rule: SMALL is 1, MEDIUM is written as 5, LARGE follows as 6, and SIZE_COUNT as the last constant becomes 7. A COUNT only works as the last entry.'),
    gotcha('An enum constant is only an int: nothing stops `enum color c = 42;`, and a COUNT entry is itself a valid-looking value. Validate values that come from outside. Coming from Java: an enum here is not an object, has no name() method, and does not compare as a type. A tagged union is only as safe as your habit of checking the tag.'),
    recap(
      'Enum constants are ints starting at 0 and counting up; a final COUNT sizes tables, and designated initialisers keep name tables in step.',
      'Flag enums give each option one bit; `|` sets, `&` tests, `&= ~` clears. Use -Wswitch to find a forgotten case.',
      'A union shares its bytes between members; pair it with an enum tag in a struct and check the tag before reading.',
    ),
  ],
};
