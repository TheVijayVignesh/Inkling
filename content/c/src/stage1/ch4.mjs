// C Chapter 4 · Programs made of parts (WP-C-456). Lessons (steps and sources) live in each entry's `lesson`, as in ch2 and ch3.
// predict_output keys are filled by the build from a real WASM run (src/keys.json). Multi-file facts (link errors, duplicate symbols)
// are checked by verify.checks with { files, entries, error: { line: 0, contains } }. Every lesson example is one self-contained file,
// so the Run button works: a header is shown pasted into the file, which is exactly what the preprocessor does.
import { po, mcq, multi, sa, fix, guess, reasoned, explain, explainErr, watch, gotcha, recap, cpp, ref } from '../lib.mjs';

const R = (s, ...v) => String.raw(s, ...v).replace(/^\n|\n$/g, '');
const E = [];
export default E;

// ------------------------------------------------------------ c-headers-tu
E.push({
  concept: 'c-headers-tu',
  lesson: {
    mentalModel:
      'A declaration tells the compiler a name and its type; a definition also creates the function body or the variable storage. A name may be declared many times but defined once. #include pastes a header\'s text into the .c file, and the result is one translation unit, compiled alone into an object file; the linker then joins each use to its single definition. Headers hold declarations, include guards, types and static inline functions, never non-static definitions. An opaque handle (typedef struct X X; with the struct in the .c file) hides the layout.',
    snippet: R`
#include <stdio.h>

#ifndef POINT_H
#define POINT_H
struct Point { int x, y; };
#endif

#ifndef POINT_H
#define POINT_H
struct Point { int x, y; };
#endif

int main(void) {
  struct Point p = { 4, 5 };
  printf("%d\n", p.x);
  return 0;
}`,
    gotcha: 'A definition in a header is copied into every .c file that includes it, so the linker sees the same name defined twice. Put declarations (extern int count;) in the header and the one definition in one .c file. If you know Java or Python: there is no import system and no namespaces, only pasted text and name prefixes such as stack_push.',
    sources: [
      cpp('preprocessor/include', 'Source file inclusion'),
      cpp('language/storage_duration', 'Storage duration and linkage'),
      cpp('language/inline', 'Inline functions and static inline in headers'),
      cpp('language/struct', 'Struct declaration and incomplete types'),
    ],
    steps: [
      guess(
        'The function add is called before its definition appears, but a prototype comes first. What happens?',
        R`
#include <stdio.h>

int add(int a, int b);

int main(void) {
  printf("%d\n", add(2, 3));
  return 0;
}

int add(int a, int b) { return a + b; }`,
        ['It prints 5', 'A compile error, because add is defined after main', 'A link error, because the definition comes too late'],
        0,
        'The prototype is a declaration: it gives the compiler the name and types it needs to check the call. The definition may come later in the same file (or in another file). Order matters only for what the compiler has seen at the point of use.',
        '5',
      ),
      explain(
        'Declaration versus definition',
        'A declaration says that a name exists and what type it has. A definition also creates the thing: the function body, or the storage of a variable. int twice(int n); and extern int calls; are declarations (extern says "defined elsewhere", with no storage); int calls = 0; and the function with a body are definitions. You may declare a name as often as you like, but it must be defined exactly once in the whole program. The program prints `8 1`.',
        R`
#include <stdio.h>

extern int calls;
int twice(int n);

int calls = 0;

int twice(int n) {
  calls++;
  return 2 * n;
}

int main(void) {
  int r = twice(4);
  printf("%d %d\n", r, calls);
  return 0;
}`,
        '8 1',
      ),
      explain(
        'Headers are pasted text, so they need guards',
        '#include "x.h" is replaced by the text of x.h before the compiler runs; there is no module system. A header that is reached twice (through two other headers) would be pasted twice, and a second struct Point is a redefinition error. The include guard fixes it: #ifndef POINT_H, #define POINT_H, the contents, #endif. The second copy sees POINT_H already defined and is skipped. Many compilers also accept #pragma once, which is not standard C. Here the same header is pasted twice in one file by hand, and it prints `4`.',
        R`
#include <stdio.h>

#ifndef POINT_H
#define POINT_H
struct Point { int x, y; };
#endif

#ifndef POINT_H
#define POINT_H
struct Point { int x, y; };
#endif

int main(void) {
  struct Point p = { 4, 5 };
  printf("%d\n", p.x);
  return 0;
}`,
        '4',
      ),
      explain(
        'Translation units and the linker',
        'A .c file with all its headers pasted in is a translation unit. Each one is compiled on its own into an object file, and the compiler knows about other files only through declarations. Then the linker joins the object files: every use of a name must find exactly one definition. A call to a declared function that nobody defines gives a link error ("undefined reference" with the GNU linker; "undefined symbol" with the linker here). Two definitions give "multiple definition" (GNU) or "duplicate symbol" (here). Link errors name a symbol, never a source line.',
      ),
      explain(
        'Linkage: static keeps a name private',
        'A file-scope name without static has external linkage: every other file can refer to it, and two files that define the same name collide at link time. With static it has internal linkage: private to this translation unit, so other files may reuse the name. Make every helper that is not part of the interface static. The one thing you may define in a header is a static inline function, because each file then gets its own private copy. The program prints `10 0`.',
        R`
#include <stdio.h>

static int clamp(int v, int lo, int hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

static inline int sq(int v) { return v * v; }

int main(void) {
  printf("%d %d\n", clamp(15, 0, 10), sq(clamp(-3, 0, 9)));
  return 0;
}`,
        '10 0',
      ),
      explain(
        'Opaque handles: methods in C',
        'To hide a layout, the header declares only typedef struct Counter Counter; and the functions; the struct is defined in the .c file. Callers hold a Counter * but cannot read a field or take sizeof, because the type is incomplete to them. A common prefix (counter_) plays the role of a namespace, and the first parameter, self, plays the role of this. This file shows the header lines and the .c lines together (error checks omitted). It prints `7`.',
        R`
#include <stdio.h>
#include <stdlib.h>

typedef struct Counter Counter;  /* counter.h */
Counter *counter_new(void);
int counter_add(Counter *self, int n);
void counter_free(Counter *self);

struct Counter { int total; };  /* counter.c */
Counter *counter_new(void) { return calloc(1, sizeof(Counter)); }
int counter_add(Counter *self, int n) { self->total += n; return self->total; }
void counter_free(Counter *self) { free(self); }

int main(void) {
  Counter *c = counter_new();
  counter_add(c, 4);
  printf("%d\n", counter_add(c, 3));
  counter_free(c);
  return 0;
}`,
        '7',
      ),
      explain(
        'Header hygiene',
        'A good header compiles when included alone (it includes what it uses), has a guard, and holds only declarations, types, macros and static inline functions. To avoid two headers including each other, a forward declaration such as struct Dir; says the type exists without its fields, which is enough for a pointer. C++ code that includes a C header wraps it in extern "C" { } (usually guarded by #ifdef __cplusplus) so names keep their C linking. The program prints `src/a.c`.',
        R`
#include <stdio.h>

struct Dir;
struct File { const char *name; struct Dir *parent; };
struct Dir { const char *name; struct File *first; };

int main(void) {
  struct Dir d = { "src", NULL };
  struct File f = { "a.c", &d };
  d.first = &f;
  printf("%s/%s\n", f.parent->name, d.first->name);
  return 0;
}`,
        'src/a.c',
      ),
      watch('Run it. Both copies of the header are in the file, and the second is skipped because POINT_H is already defined. Remove the two guard lines (#ifndef and #define) around the second copy and the compiler reports a redefinition of struct Point.'),
      gotcha('A definition in a header is copied into every .c file that includes it, so the linker finds one name defined twice. Put extern int count; in the header and int count = 0; in exactly one .c file. If you know Java or Python: C has no import system and no namespaces, only pasted text and name prefixes such as stack_push.'),
      recap(
        'A declaration names and types a thing; a definition creates it. Declare as often as you like, define once.',
        '#include pastes text. Each .c file with its headers is one translation unit, compiled alone; the linker joins them, and link errors name a symbol, not a line.',
        'Headers hold guards, declarations, types and static inline functions. static makes a name private to its file; an opaque handle hides a struct behind typedef struct X X;.',
      ),
    ],
  },
  questions: [
    mcq('a', 1, 'A header config.h is included by two .c files that are linked into one program. Which line inside it causes a duplicate-symbol link error?', ['extern int verbose;', 'int verbose = 0;', 'int level(void);', 'typedef struct Node Node;'], 1, ['Which of the four lines creates storage for something?'], {
      checks: [
        { files: { 'cfg.h': 'int verbose = 0;\nint get(void);\n', 'a.c': '#include <stdio.h>\n#include "cfg.h"\nint main(void) { printf("%d\\n", get()); return 0; }\n', 'b.c': '#include "cfg.h"\nint get(void) { return verbose; }\n' }, entries: ['a.c', 'b.c'], error: { line: 0, contains: 'duplicate symbol' } },
        { files: { 'cfg.h': 'extern int verbose;\nint get(void);\n', 'a.c': '#include <stdio.h>\n#include "cfg.h"\nint verbose = 2;\nint main(void) { printf("%d\\n", get()); return 0; }\n', 'b.c': '#include "cfg.h"\nint get(void) { return verbose; }\n' }, entries: ['a.c', 'b.c'], output: '2' },
      ],
    }),
    po('b', 2, 'The first block of text plays the part of a header that was already pasted. What does this program print?', R`
#include <stdio.h>

#define SHAPES_H
#ifndef SHAPES_H
#define SHAPES_H
#define SIDES 4
#endif

#ifndef SIDES
#define SIDES 3
#endif

int main(void) {
  printf("%d\n", SIDES);
  return 0;
}`, ['A skipped #ifndef block defines nothing.']),
    mcq('c', 2, 'scale.h declares int scale(int x); and main.c calls scale(2), but no file in the program defines scale. When is this reported, and how?', ['At compile time, at the call, with a line number', 'At run time, when the call returns 0', 'At link time, as an undefined symbol with no source line', 'It is not reported; the compiler adds an empty function'], 2, ['The compiler is satisfied by a declaration; who looks for the definition?'], {
      checks: [{ files: { 'scale.h': 'int scale(int x);\n', 'a.c': '#include <stdio.h>\n#include "scale.h"\nint main(void) { printf("%d\\n", scale(2)); return 0; }\n' }, entries: ['a.c'], error: { line: 0, contains: 'undefined symbol' } }],
    }),
    fix('d', 3, 'The second block should be skipped, so the program prints 12, but it does not compile. Which line has the bug? Repair it.', R`
#include <stdio.h>

#ifndef BOX_H
#define BOX_h
struct Box { int w, h; };
#endif

#ifndef BOX_H
#define BOX_H
struct Box { int w, h; };
#endif

int main(void) {
  struct Box b = { 3, 4 };
  printf("%d\n", b.w * b.h);
  return 0;
}`, [4], { line: 4, text: '#define BOX_H' }, '12', ['Macro names are case-sensitive.']),
    fix('e', 3, 'This program should print 27 but does not compile, because cube is used before the compiler has seen it. Which line should change? Repair it.', R`
#include <stdio.h>

int main(void) {
  printf("%d\n", cube(3));
  return 0;
}

int cube(int n) { return n * n * n; }`, [2, 4], { line: 2, text: 'int cube(int n);' }, '27', ['A call needs a declaration earlier in the file than the call.']),
    sa('f', 4, 'A header contains only typedef struct Stack Stack; and function prototypes. In main.c, the line Stack s; does not compile. Is struct Stack a complete or an incomplete type there? Answer with one word.', ['incomplete'], 'text', ['The compiler has seen the name but not the fields, so it cannot know the size.'], {
      checks: [{ files: { 'stack.h': 'typedef struct Stack Stack;\nStack *stack_new(void);\n', 'main.c': '#include "stack.h"\nint main(void) {\n  Stack s;\n  (void)s;\n  return 0;\n}\n' }, entries: ['main.c'], error: { line: 3, contains: 'incomplete' } }],
    }),
    mcq('g', 4, 'sq.h contains static inline int sq(int x) { return x * x; } and is included by both a.c and b.c, which call sq. What happens when the program is built?', ['It fails to link: sq is defined twice', 'It fails to compile: inline functions cannot be put in headers', 'It links only with -O2, when the calls are inlined', 'It builds: each file gets its own private copy of sq'], 3, ['What does static do to the linkage of a function?'], {
      checks: [{ files: { 'sq.h': 'static inline int sq(int x) { return x * x; }\n', 'a.c': '#include <stdio.h>\n#include "sq.h"\nint other(void);\nint main(void) { printf("%d %d\\n", sq(3), other()); return 0; }\n', 'b.c': '#include "sq.h"\nint other(void) { return sq(4); }\n' }, entries: ['a.c', 'b.c'], output: '9 16' }],
    }),
    mcq('h', 4, 'a.h declares a function that takes a pointer to struct B, and b.h declares a function that takes a pointer to struct A. Which layout avoids two headers that include each other?', ['Each header includes the other, behind include guards', 'Each header holds a forward declaration (struct B; and struct A;), which is enough for a pointer', 'Each header repeats the full definition of the other struct', 'Both functions move into main.c'], 1, ['A pointer to a struct needs only to know that the type exists.'], {
      reasoning: 'C17 6.7.2.3: a declaration struct B; introduces an incomplete type, and a pointer to an incomplete type may be declared and passed; the lesson on header hygiene names the forward declaration as the way to avoid headers that include each other.',
    }),
  ],
});

// ------------------------------------------------------------ c-preprocessor
E.push({
  concept: 'c-preprocessor',
  lesson: {
    mentalModel:
      'The preprocessor runs before the compiler and only rewrites text. #define NAME text replaces a name; a function-like macro pastes its argument text into the body, with no types, no scope and no evaluation, so parameters and the whole body need parentheses and an argument with a side effect runs once per appearance. do { } while (0) makes a multi-statement macro behave as one statement. #if, #ifdef and -DNAME=value choose code at build time. # makes a string, ## glues tokens, __VA_ARGS__ passes the extras, __LINE__ is the line, and clang -E shows the result.',
    snippet: R`
#include <stdio.h>

#define SIDE 4
#define AREA(w, h) ((w) * (h))

int main(void) {
  printf("%d\n", AREA(SIDE, SIDE + 1));
  return 0;
}`,
    gotcha: 'A macro is not a function: it has no types or scope, and its arguments are pasted as text and may run more than once. Parenthesise every parameter and the whole body, keep side effects out of arguments, and prefer enum constants and static inline functions where they will do. If you know Python or Java: there is nothing like it there; a macro can change the syntax of the call site.',
    sources: [
      cpp('preprocessor/replace', 'Macro replacement: #, ##, __VA_ARGS__'),
      cpp('preprocessor/conditional', 'Conditional inclusion: #if, #ifdef, defined'),
      cpp('preprocessor/error', '#error and #warning'),
      ref('SEI CERT PRE31-C: avoid side effects in arguments to unsafe macros', 'https://wiki.sei.cmu.edu/confluence/display/c/PRE31-C.+Avoid+side+effects+in+arguments+to+unsafe+macros'),
    ],
    steps: [
      guess(
        'DOUBLE is meant to double its argument. What does this print?',
        R`
#include <stdio.h>

#define DOUBLE(x) x + x

int main(void) {
  printf("%d\n", 10 * DOUBLE(2));
  return 0;
}`,
        ['40', '22', 'A compile error'],
        1,
        'The preprocessor only pastes text: the call becomes 10 * 2 + 2. Multiplication binds tighter than addition, so that is 20 + 2 = 22. The compiler never sees a function called DOUBLE.',
        '22',
      ),
      explain(
        'Macros are text substitution',
        'A macro is replaced before the compiler runs. #define SIDE 4 replaces the name SIDE by 4; a function-like macro replaces a call by its body with the argument text pasted in. Nothing is typed or calculated, so operators in an argument regroup unless you put parentheses around every parameter and around the whole body. BAD_AREA(1 + 1, 3) becomes 1 + 1 * 3, which is 4; AREA(1 + 1, 3) becomes ((1 + 1) * (3)), which is 6. The program prints `4 6`.',
        R`
#include <stdio.h>

#define BAD_AREA(w, h) w * h
#define AREA(w, h) ((w) * (h))

int main(void) {
  printf("%d %d\n", BAD_AREA(1 + 1, 3), AREA(1 + 1, 3));
  return 0;
}`,
        '4 6',
      ),
      explain(
        'An argument can run more than once',
        'The argument text is pasted at every place the parameter appears. MAX below mentions a twice, so MAX(i++, j) contains i++ twice. Here i is larger than j, so the condition runs i++ (5 is compared, i becomes 6) and the result runs i++ again (6, then i becomes 7). The ?: operator separates the two uses, so this is defined, but surprising. A static inline function evaluates each argument once and checks types: use one unless you need a macro. The program prints `6 7`.',
        R`
#include <stdio.h>

#define MAX(a, b) ((a) > (b) ? (a) : (b))

int main(void) {
  int i = 5, j = 3;
  int m = MAX(i++, j);
  printf("%d %d\n", m, i);
  return 0;
}`,
        '6 7',
      ),
      explain(
        'do { } while (0) for statement macros',
        'A macro that expands to several statements breaks when it is used as the body of an if without braces: the semicolon after the call ends the if, and the else that follows has no if. Wrap the body in do { ... } while (0). It is a single statement that expects the semicolon you write after the call, and it runs once. You will see this idiom in most C projects. The program prints `check failed`, then `ok`.',
        R`
#include <stdio.h>

#define CHECK(c) do { if (!(c)) puts("check failed"); } while (0)

int main(void) {
  int n = 3;
  if (n > 0)
    CHECK(n > 5);
  else
    puts("negative");
  puts("ok");
  return 0;
}`,
        'check failed\nok',
      ),
      explain(
        'Choosing code at build time',
        '#if, #ifdef, #ifndef, #else and #endif keep or drop whole blocks of text. In #if, a name that is not defined counts as 0, and defined(NAME) tests for a definition. The flag -DNAME=value on the compiler command line defines a macro before the file is read, so one source builds in several modes; the #ifndef block supplies a default. This program prints `done`; built with -DLEVEL=2 the LOG line is a real printf and the line debug: start appears first.',
        R`
#include <stdio.h>

#ifndef LEVEL
#define LEVEL 1
#endif

#if LEVEL >= 2
#define LOG(msg) printf("debug: %s\n", msg)
#else
#define LOG(msg) ((void)0)
#endif

int main(void) {
  LOG("start");
  puts("done");
  return 0;
}`,
        'done',
      ),
      explain(
        'Strings, glue, variadic macros and __LINE__',
        '#x turns the argument text into a string literal, and a ## b glues two tokens into one name. A variadic macro takes ... in its parameters and passes the extra arguments on as __VA_ARGS__ (give it at least one). __LINE__ is the current line number and __FILE__ the file name, which is how logging macros say where they were called. Below, SHOW prints its argument as written and FIELD(1) becomes field_1. The program prints `field_1 * 2 = 14` and then `line 10: value 7`.',
        R`
#include <stdio.h>

#define SHOW(x) printf(#x " = %d\n", x)
#define FIELD(n) field_##n
#define LOG(fmt, ...) printf("line %d: " fmt "\n", __LINE__, __VA_ARGS__)

int main(void) {
  int field_1 = 7;
  SHOW(field_1 * 2);
  LOG("value %d", FIELD(1));
  return 0;
}`,
        'field_1 * 2 = 14\nline 10: value 7',
      ),
      watch('Run it. SIDE becomes 4 and AREA(SIDE, SIDE + 1) becomes ((4) * (4 + 1)), so it prints 20. Delete the parentheses around w and h in the body of AREA and it prints 17, because 4 * 4 + 1 is what is left.'),
      gotcha('A macro is not a function: it has no types or scope, and its argument text may be evaluated more than once, or not at all. Parenthesise every parameter and the whole body, keep ++ and function calls out of arguments, and prefer enum constants and static inline functions. A macro argument is expanded before it is pasted, except next to # or ##: with #define STR(x) #x, STR(N) is "N" even if N is 3; the fix is one more layer, #define XSTR(x) STR(x). To see what the preprocessor produced, run clang -E main.c; #error "text" stops a build on purpose, and _Static_assert(cond, "msg") checks a constant condition at compile time: a false one is a compile error.'),
      recap(
        'A macro is text pasted before compilation: parenthesise parameters and the whole body, and remember an argument with a side effect can run twice.',
        'Use do { } while (0) for multi-statement macros; use #if, #ifdef and -D to pick code at build time; an undefined name in #if counts as 0.',
        '# makes a string, ## glues names, __VA_ARGS__ forwards extras, __LINE__ locates the call; STR(N) needs a second layer to expand N.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'A macro has no parentheses around its body. What does this program print?', R`
#include <stdio.h>

#define WIDTH 3 + 2

int main(void) {
  printf("%d\n", WIDTH * 2);
  return 0;
}`, ['Write the expansion out as text before doing any arithmetic.']),
    {
      ...po('b', 2, 'This program is compiled with the flag -DMODE=2. What does it print?', R`
#include <stdio.h>

#ifndef MODE
#define MODE 1
#endif

#if MODE == 2
#define LABEL "fast"
#else
#define LABEL "safe"
#endif

int main(void) {
  printf("%s\n", LABEL);
  return 0;
}`, ['The flag defines MODE before the first line of the file is read.']),
      verify: { defines: ['MODE=2'] },
    },
    mcq('c', 2, 'With #define MIN(a, b) ((a) < (b) ? (a) : (b)) and int x = 2;, what is x after int m = MIN(x++, 9);?', ['4, because x++ appears twice in the expansion and both run', '3, because a macro evaluates each argument once', '2, because macros cannot change variables', 'Undefined, because x is modified twice'], 0, ['Count how many times the text x++ appears after the macro is expanded.'], {
      checks: [{ code: R`
#include <stdio.h>

#define MIN(a, b) ((a) < (b) ? (a) : (b))

int main(void) {
  int x = 2;
  int m = MIN(x++, 9);
  printf("%d %d\n", x, m);
  return 0;
}`, output: '4 3' }],
      reasoning: 'The ?: operator has a sequence point after its first operand, so the two x++ are sequenced and the program is defined (C17 6.5.15p4).',
    }),
    fix('d', 3, 'The price should print as 300 cents, but the program prints another number. Which line has the bug? Repair it.', R`
#include <stdio.h>

#define CENTS(d) d * 100

int main(void) {
  printf("%d\n", CENTS(2 + 1));
  return 0;
}`, [3], { line: 3, text: '#define CENTS(d) ((d) * 100)' }, '300', ['Expand the call by hand: what is the text 2 + 1 * 100?']),
    fix('e', 3, 'The program should swap x and y and print 1 2, but it does not compile. Which line has the bug? Repair it.', R`
#include <stdio.h>

#define SWAP(a, b) { int tmp_ = (a); (a) = (b); (b) = tmp_; }

int main(void) {
  int x = 2, y = 1;
  if (x > y) SWAP(x, y); else puts("sorted");
  printf("%d %d\n", x, y);
  return 0;
}`, [3], { line: 3, text: '#define SWAP(a, b) do { int tmp_ = (a); (a) = (b); (b) = tmp_; } while (0)' }, '1 2', ['Look at what the semicolon after SWAP(x, y) does to the if.']),
    sa('f', 4, 'With #define N 3, #define STR(x) #x and #define XSTR(x) STR(x), what text does puts(XSTR(N)) print?', ['3'], 'text', ['XSTR expands its argument first, because XSTR does not use # itself.'], {
      checks: [{ code: R`
#include <stdio.h>

#define N 3
#define STR(x) #x
#define XSTR(x) STR(x)

int main(void) {
  puts(XSTR(N));
  puts(STR(N));
  return 0;
}`, output: '3\nN' }],
    }),
    mcq('g', 4, 'A file has #if DEBUG ... #endif, and DEBUG is never defined or passed with -D. What happens to the block?', ['The compiler stops with an error about DEBUG', 'The block is kept, because the name appears in the file', 'The block is kept and DEBUG is 1 by default', 'The block is skipped, because an undefined name counts as 0 in #if'], 3, ['Look at the rule for undefined names in the lesson on choosing code at build time.'], {
      checks: [{ code: R`
#include <stdio.h>

#if DEBUG
#error "debug block kept"
#endif

int main(void) {
  puts("ok");
  return 0;
}`, output: 'ok' }],
    }),
  ],
});

// ------------------------------------------------------------ c-function-pointers
E.push({
  concept: 'c-function-pointers',
  lesson: {
    mentalModel:
      'A function name is the address of its code, and a variable of type int (*f)(int, int) holds one; typedef gives it a readable name. qsort and bsearch take a comparator int cmp(const void *, const void *) that returns negative, zero or positive, never a bare subtraction. A struct of function pointers is a dispatch table or vtable; a callback gets a void * "user data" in place of a closure. Calling through a pointer of a different function type is undefined. A variadic function reads its extras with va_list, where char and short arrive as int and float as double.',
    snippet: R`
#include <stdio.h>

static int inc(int x) { return x + 1; }
static int dbl(int x) { return x * 2; }

int main(void) {
  int (*steps[])(int) = { inc, dbl, inc };
  int v = 5;
  for (int i = 0; i < 3; i++) v = steps[i](v);
  printf("%d\n", v);
  return 0;
}`,
    gotcha: 'A function pointer must be called through its real type: converting it to another function type and calling it is undefined, even when the types look alike. A qsort comparator takes const void * and casts inside. If you know Java or Python: a callback has no captured variables, so pass the state yourself as a void * argument.',
    sources: [
      cpp('language/pointer', 'Pointers, including pointers to functions'),
      cpp('algorithm/qsort', 'qsort and the comparator rules'),
      cpp('algorithm/bsearch', 'bsearch'),
      cpp('variadic', 'Variadic functions: va_list, va_arg, promotions'),
    ],
    steps: [
      guess(
        'A function is passed to another function as an argument. What does this print?',
        R`
#include <stdio.h>

static int triple(int x) { return 3 * x; }

static int twice(int (*f)(int), int x) { return f(f(x)); }

int main(void) {
  printf("%d\n", twice(triple, 2));
  return 0;
}`,
        ['18', '6', 'A compile error: a function cannot be an argument'],
        0,
        'A function name used as a value is a pointer to the function, so twice receives triple. f(f(2)) is triple(triple(2)) = triple(6) = 18. Passing behaviour as an argument is the whole point of function pointers.',
        '18',
      ),
      explain(
        'Declaring and calling a function pointer',
        'int (*op)(int, int) declares op as a pointer to a function taking two ints and returning an int. The parentheses matter: int *op(int, int) is a function that returns a pointer. A typedef gives the type a name, typedef int (*BinOp)(int, int);, and then BinOp op = add; reads like any other variable. Call it as op(3, 4), no star needed. The program prints `7 12`.',
        R`
#include <stdio.h>

typedef int (*BinOp)(int, int);

static int add(int a, int b) { return a + b; }
static int mul(int a, int b) { return a * b; }

int main(void) {
  BinOp op = add;
  printf("%d ", op(3, 4));
  op = mul;
  printf("%d\n", op(3, 4));
  return 0;
}`,
        '7 12',
      ),
      explain(
        'Comparators for qsort and bsearch',
        'qsort(base, count, size, cmp) sorts any array, and bsearch(&key, base, count, size, cmp) looks one up in an array already sorted by the same comparator. The comparator receives two const void * pointing at elements, casts them, and returns negative, zero or positive. For an array of const char *, each element is itself a string pointer, so cast to const char *const * and dereference: strcmp(*(const char *const *)a, *(const char *const *)b). Write (x > y) - (x < y); x - y overflows for large values. qsort is not stable: equal elements may swap. The program prints `1 9 1`.',
        R`
#include <stdio.h>
#include <stdlib.h>

static int cmp_int(const void *a, const void *b) {
  int x = *(const int *)a, y = *(const int *)b;
  return (x > y) - (x < y);
}

int main(void) {
  int v[] = { 5, 2, 9, 1 }, key = 9;
  qsort(v, 4, sizeof v[0], cmp_int);
  int *hit = bsearch(&key, v, 4, sizeof v[0], cmp_int);
  printf("%d %d %d\n", v[0], v[3], hit != NULL);
  return 0;
}`,
        '1 9 1',
      ),
      explain(
        'Dispatch tables and vtables',
        'A struct whose members are function pointers is a table of operations. When every object of one kind points at the same const table, it is a vtable, the C version of virtual methods: pets[i].vt->speak(&pets[i]) runs the right function for each animal. An array of function pointers indexed by an enum, as a virtual machine uses for opcodes, is the same idea. The program prints `Rex: woof` and then `Tom: meow`.',
        R`
#include <stdio.h>

struct Animal;
struct Vtable { void (*speak)(const struct Animal *); };
struct Animal { const struct Vtable *vt; const char *name; };

static void woof(const struct Animal *a) { printf("%s: woof\n", a->name); }
static void meow(const struct Animal *a) { printf("%s: meow\n", a->name); }

static const struct Vtable dog_vt = { woof }, cat_vt = { meow };

int main(void) {
  struct Animal pets[] = { { &dog_vt, "Rex" }, { &cat_vt, "Tom" } };
  for (int i = 0; i < 2; i++) pets[i].vt->speak(&pets[i]);
  return 0;
}`,
        'Rex: woof\nTom: meow',
      ),
      explain(
        'Callbacks with user data',
        'C has no closures, so a callback cannot see variables of the code that registered it. The convention is an extra void * argument that the library stores and hands back untouched. The caller points it at whatever state the callback needs, here an int total, and the callback casts it back. The cast is safe only because the caller and the callback agree on the type. (int[]){ 1, 2, 3, 4 } is a compound literal: an unnamed array that lives until the end of the block. The program prints `10`.',
        R`
#include <stdio.h>

static void sum_cb(int x, void *ud) { *(int *)ud += x; }

static void each(const int *v, int n, void (*fn)(int, void *), void *ud) {
  for (int i = 0; i < n; i++) fn(v[i], ud);
}

int main(void) {
  int total = 0;
  each((int[]){ 1, 2, 3, 4 }, 4, sum_cb, &total);
  printf("%d\n", total);
  return 0;
}`,
        '10',
      ),
      explain(
        'Variadic functions and promotions',
        'A function declared f(int n, ...) takes any number of extra arguments. It reads them with <stdarg.h>: va_start(ap, n) after the last named parameter, va_arg(ap, type) for each, va_end(ap) at the end; va_copy duplicates the position. The callee must know the count and types, here from n. Extras go through the default promotions: char and short become int, float becomes double, so va_arg(ap, float) or a wrong type is undefined. The program prints `7.0`. A wrapper that forwards to vprintf takes a va_list.',
        R`
#include <stdarg.h>
#include <stdio.h>

static double total(int n, ...) {
  va_list ap;
  va_start(ap, n);
  double t = 0;
  for (int i = 0; i < n; i++) t += va_arg(ap, double);
  va_end(ap);
  return t;
}

int main(void) {
  float f = 1.5f;
  printf("%.1f\n", total(3, f, 2.5, 3.0));
  return 0;
}`,
        '7.0',
      ),
      watch('Run it. steps holds three function pointers, and the loop applies them in turn: 5 becomes 6, then 12, then 13. Swap two entries in the array and the result changes without touching the loop.'),
      gotcha('Calling a function through a pointer of another function type is undefined, so a comparator written as int cmp(const int *, const int *) and cast to the qsort type is wrong even if it seems to work. Declare the parameters as const void * and cast inside. Return a function pointer with a typedef: Fn pick(int flag) is much easier to read than int (*pick(int flag))(int).'),
      recap(
        'int (*f)(int) is a pointer to a function; use a typedef, assign a function name, call f(x). The parentheses distinguish it from a function that returns a pointer.',
        'A qsort comparator takes const void *, returns negative, zero or positive without subtraction, and is not stable. bsearch needs the array sorted by the same comparator.',
        'A vtable is a struct of function pointers, a callback carries state in a void * argument, and a variadic function reads char and short as int and float as double.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'Functions are stored in an array indexed by an enum. What does this program print?', R`
#include <stdio.h>

enum { ADD, SUB, MUL };

static int add(int a, int b) { return a + b; }
static int sub(int a, int b) { return a - b; }
static int mul(int a, int b) { return a * b; }

int main(void) {
  int (*ops[])(int, int) = { [ADD] = add, [SUB] = sub, [MUL] = mul };
  printf("%d %d %d\n", ops[ADD](6, 3), ops[SUB](6, 3), ops[MUL](6, 3));
  return 0;
}`, ['The enumerators count from 0, so they are the indexes of the array.']),
    po('b', 2, 'Words are sorted with a comparator that looks at their lengths. What does this program print?', R`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int by_len(const void *a, const void *b) {
  size_t x = strlen(*(const char *const *)a), y = strlen(*(const char *const *)b);
  return (x > y) - (x < y);
}

int main(void) {
  const char *w[] = { "plum", "fig", "banana", "apple" };
  qsort(w, 4, sizeof w[0], by_len);
  for (int i = 0; i < 4; i++) printf("%s ", w[i]);
  printf("\n");
  return 0;
}`, ['The elements being compared are the char * values, so the comparator receives pointers to them.']),
    mcq('c', 2, 'Which comparator body is wrong for ints in general, even though it works on small values?', ['return (x > y) - (x < y);', 'return x - y;', 'return x < y ? -1 : x > y;', 'if (x < y) return -1; if (x > y) return 1; return 0;'], 1, ['What is INT_MAX minus a negative number?'], {
      reasoning: 'x - y overflows for operands of opposite sign and large magnitude (for example INT_MAX - (-1)), and signed overflow is undefined (cppreference qsort notes; SEI CERT INT32-C). The other three return only -1, 0 or 1.',
    }),
    po('d', 3, 'A callback collects two statistics through a struct passed as user data, over an unnamed array written in place. What does this program print?', R`
#include <stdio.h>

struct Stat { int count, max; };

static void visit(int x, void *ud) {
  struct Stat *s = ud;
  s->count++;
  if (x > s->max) s->max = x;
}

static void each(const int *v, int n, void (*fn)(int, void *), void *ud) {
  for (int i = 0; i < n; i++) fn(v[i], ud);
}

int main(void) {
  struct Stat st = { 0, 0 };
  each((int[]){ 4, 9, 2, 7 }, 4, visit, &st);
  printf("%d %d\n", st.count, st.max);
  return 0;
}`, ['The callback updates the same struct on every call.']),
    fix('e', 3, 'The program should print 11 but does not compile. Which line has the bug? Repair it.', R`
#include <stdio.h>

static int add(int a, int b) { return a + b; }

int main(void) {
  int *op(int, int) = add;
  printf("%d\n", op(5, 6));
  return 0;
}`, [6], { line: 6, text: '  int (*op)(int, int) = add;' }, '11', ['Compare the declarator with the one in the lesson: where are the parentheses?']),
    fix('f', 3, 'The array should be sorted from largest to smallest and print 9 5 3 1, but it prints it in the other order. Which line has the bug? Repair it.', R`
#include <stdio.h>
#include <stdlib.h>

static int cmp(const void *a, const void *b) {
  int x = *(const int *)a, y = *(const int *)b;
  return (x > y) - (x < y);
}

int main(void) {
  int v[] = { 3, 9, 1, 5 };
  qsort(v, 4, sizeof v[0], cmp);
  printf("%d %d %d %d\n", v[0], v[1], v[2], v[3]);
  return 0;
}`, [6], { line: 6, text: '  return (y > x) - (y < x);' }, '9 5 3 1', ['A comparator that returns the opposite sign reverses the order.']),
    mcq('g', 4, 'Which of these calls to printf has undefined behaviour?', ['printf("%d", 2.5);', 'printf("%f", 1.5f);', 'printf("%d", \'a\');', 'printf("%c", 65);'], 0, ['Each extra argument of a variadic call is promoted; ask which promoted type each conversion reads.'], {
      checks: [{ code: R`
#include <stdio.h>

int main(void) {
  printf("%f %d %c\n", 1.5f, 'a', 65);
  return 0;
}`, output: '1.500000 97 A' }],
      reasoning: 'printf("%d", 2.5) passes a double where an int is read: undefined (cppreference variadic: va_arg with an incompatible type). A float is promoted to double, a char constant is already an int, and 65 is an int that %c converts.',
    }),
    sa('h', 4, 'A caller passes a short to the ... part of a variadic function. Which type name must the callee give to va_arg to read it?', ['int'], 'text', ['Look at the default promotions in the variadic lesson.'], {
      checks: [{ code: R`
#include <stdarg.h>
#include <stdio.h>

static int first(int n, ...) {
  va_list ap;
  va_start(ap, n);
  int v = va_arg(ap, int);
  va_end(ap);
  return v;
}

int main(void) {
  short s = 40;
  puts(first(1, s) == 40 ? "int" : "wrong");
  return 0;
}`, output: 'int' }],
    }),
  ],
});

// ------------------------------------------------------------ c-generic
E.push({
  concept: 'c-generic',
  lesson: {
    mentalModel:
      'C has no templates, so generic code uses void *: any object pointer converts to and from void * without a cast, but a void * cannot be dereferenced or stepped (it has no element size), so a generic container stores the element size and moves bytes with memcpy and memmove, using an unsigned char * for arithmetic. _Generic(expr, type: value, ..., default: value) picks one expression at compile time from the type of expr (after dropping qualifiers and decaying arrays); wrapped in a macro it chooses between typed functions. X-macros and header templates generate typed code from one list.',
    snippet: R`
#include <stdio.h>

static int neg_i(int x) { return -x; }
static double neg_d(double x) { return -x; }

#define NEG(x) _Generic((x), int: neg_i, double: neg_d)(x)

int main(void) {
  printf("%d %.1f\n", NEG(4), NEG(2.5));
  return 0;
}`,
    gotcha: 'void * turns the type system off: the compiler cannot check that the pointer points at what you cast it to, and a wrong element size silently moves the wrong number of bytes. memcpy counts bytes, not elements, and its ranges must not overlap; memmove allows overlap. If you know Java generics or C++ templates: nothing here is checked or instantiated for you.',
    sources: [
      cpp('language/generic', '_Generic selection'),
      cpp('string/byte/memcpy', 'memcpy and the overlap rule'),
      cpp('string/byte/memmove', 'memmove'),
      cpp('language/pointer', 'Pointers: void * and pointer arithmetic'),
    ],
    steps: [
      guess(
        'memcpy copies bytes, and the count is in bytes. What does this print?',
        R`
#include <stdio.h>
#include <string.h>

int main(void) {
  int a[4] = { 1, 2, 3, 4 }, b[4] = { 0, 0, 0, 0 };
  memcpy(b, a, 2 * sizeof a[0]);
  printf("%d %d %d %d\n", b[0], b[1], b[2], b[3]);
  return 0;
}`,
        ['1 2 3 4', '1 2 0 0', '1 0 0 0'],
        1,
        'The count 2 * sizeof a[0] is eight bytes on this runner, which is exactly two ints. So b[0] and b[1] become 1 and 2 and the other two stay 0. memcpy knows nothing about types, which is why a generic function can use it for any element.',
        '1 2 0 0',
      ),
      explain(
        'void *: any pointer, no arithmetic',
        'A void * can hold the address of any object, and in C it converts to and from other object pointers without a cast. The price is that you cannot dereference it, and standard C has no pointer arithmetic on it (void has no size to scale by; some compilers allow it as an extension). To touch the bytes, convert to unsigned char *. This function swaps any two objects of n bytes. The program prints `2 1 2.5 1.5`.',
        R`
#include <stdio.h>
#include <stddef.h>

static void swap_bytes(void *a, void *b, size_t n) {
  unsigned char *x = a, *y = b;
  for (size_t i = 0; i < n; i++) {
    unsigned char t = x[i];
    x[i] = y[i];
    y[i] = t;
  }
}

int main(void) {
  int p = 1, q = 2;
  double d = 1.5, e = 2.5;
  swap_bytes(&p, &q, sizeof p);
  swap_bytes(&d, &e, sizeof d);
  printf("%d %d %.1f %.1f\n", p, q, d, e);
  return 0;
}`,
        '2 1 2.5 1.5',
      ),
      explain(
        'Containers that store the element size',
        'A container for any type keeps the element size next to the data. Element i starts at data + i * elem, computed on an unsigned char *, and a push copies elem bytes with memcpy. Callers cast the result of vec_at back to the real type. Here the storage is a plain array to keep the example short; a real container would grow it with realloc. The program prints `2 2.5`.',
        R`
#include <stdio.h>
#include <string.h>

typedef struct { unsigned char *data; size_t elem, len; } Vec;

static void vec_push(Vec *v, const void *item) {
  memcpy(v->data + v->len * v->elem, item, v->elem);
  v->len++;
}

static void *vec_at(Vec *v, size_t i) { return v->data + i * v->elem; }

int main(void) {
  double buf[4], a = 1.5, b = 2.5;
  Vec v = { (unsigned char *)buf, sizeof buf[0], 0 };
  vec_push(&v, &a);
  vec_push(&v, &b);
  printf("%zu %.1f\n", v.len, *(double *)vec_at(&v, 1));
  return 0;
}`,
        '2 2.5',
      ),
      explain(
        'memcpy or memmove',
        'memcpy copies n bytes and requires that the source and destination do not overlap; if they do, the behaviour is undefined. memmove handles overlap, as if it copied through a temporary buffer. Deleting or inserting inside an array shifts elements within the same array, so it needs memmove. Both return the destination and neither knows about types or terminators. Here the tail of a string moves one place to the right. The program prints `aabcde`.',
        R`
#include <stdio.h>
#include <string.h>

int main(void) {
  char s[] = "abcdef";
  memmove(s + 1, s, 5);
  printf("%s\n", s);
  return 0;
}`,
        'aabcde',
      ),
      explain(
        '_Generic: choosing by type at compile time',
        '_Generic(x, int: "int", double: "double", default: "other") looks at the type of x and yields the matching expression; nothing is evaluated at run time, and without a default an unmatched type is a compile error. Qualifiers are dropped and an array decays first, so a const int matches int and a string literal matches char *. Mind the types: a character constant like \'a\' is an int in C, and a float is not a double. The program prints `int`, `double`, `string`, `int` and `other`.',
        R`
#include <stdio.h>

#define KIND(x) _Generic((x), int: "int", double: "double", char *: "string", default: "other")

int main(void) {
  const int n = 3;
  puts(KIND(n));
  puts(KIND(2.5));
  puts(KIND("hi"));
  puts(KIND('a'));
  puts(KIND(2.5f));
  return 0;
}`,
        'int\ndouble\nstring\nint\nother',
      ),
      explain(
        'Type-generic functions and X-macros',
        'The usual use of _Generic is to choose a function, as <tgmath.h> does: SQ(3) calls the int version and SQ(1.5) the double one, and the parentheses after the selection call it. Another generic tool is the X-macro: one list, COLORS(X), is expanded with different definitions of X to generate an enum and a table of names that cannot drift apart. A header template does the same for types: a macro such as DEFINE_VEC(int) generates a typed container. The program prints `3 GREEN 9 2.25`.',
        R`
#include <stdio.h>

static int sq_i(int x) { return x * x; }
static double sq_d(double x) { return x * x; }
#define SQ(x) _Generic((x), int: sq_i, double: sq_d)(x)

#define COLORS(X) X(RED) X(GREEN) X(BLUE)
#define AS_ENUM(n) n,
#define AS_STR(n) #n,
enum Color { COLORS(AS_ENUM) COLOR_COUNT };
static const char *names[] = { COLORS(AS_STR) };

int main(void) {
  printf("%d %s %d %.2f\n", COLOR_COUNT, names[GREEN], SQ(3), SQ(1.5));
  return 0;
}`,
        '3 GREEN 9 2.25',
      ),
      watch('Run it. NEG(4) selects neg_i and NEG(2.5) selects neg_d, at compile time, so the output is -4 -2.5. Add a call NEG(2.5f): a float matches neither int nor double and there is no default, so the program no longer compiles.'),
      gotcha('void * turns type checking off: a wrong element size or a wrong cast silently reads or moves the wrong bytes. memcpy counts bytes, not elements, and must not be given overlapping ranges; use memmove for those. If you know Java generics or C++ templates: nothing here is checked or instantiated for you, you write the size and the casts.'),
      recap(
        'void * holds any object pointer and converts without a cast, but cannot be dereferenced or stepped; use unsigned char * and an element size, and cast the result back.',
        'memcpy copies bytes without overlap; memmove allows overlap. Both count bytes, so multiply by the element size.',
        '_Generic picks an expression by type at compile time (qualifiers dropped, arrays decay, default optional); wrap it in a macro to choose between typed functions. X-macros generate several tables from one list.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'A gap is opened at index 1 by shifting the head up with memmove. What does this program print?', R`
#include <stdio.h>
#include <string.h>

int main(void) {
  int v[5] = { 1, 2, 3, 4, 5 };
  memmove(v + 1, v, 3 * sizeof v[0]);
  for (int i = 0; i < 5; i++) printf("%d ", v[i]);
  printf("\n");
  return 0;
}`, ['The three ints starting at v[0] are copied to start at v[1].']),
    po('b', 2, 'A macro selects a string by the type of its argument. What does this program print?', R`
#include <stdio.h>

#define T(x) _Generic((x), int: "int", long: "long", double: "double", default: "other")

int main(void) {
  printf("%s %s %s %s\n", T(1 + 2L), T('a' + 1), T(1.5f * 2), T((char)1));
  return 0;
}`, ['Work out the type of each expression first; the controlling expression is not otherwise changed.']),
    mcq('c', 3, 'Why does standard C not allow p += 4 when p is a void *, although some compilers accept it as an extension?', ['void has no size, so there is no element size to scale the 4 by', 'Pointers can only be incremented by one', 'A void * is not an address, only a type name', 'p would have to be const'], 0, ['Pointer arithmetic adds a count of elements, not bytes.'], {
      reasoning: 'The standard defines pointer arithmetic only for pointers to complete object types (C17 6.5.6p2), and void is an incomplete type with no size. GNU C accepts it by treating the size as 1; clang on this runner compiles it with the warning "arithmetic on a pointer to void is a GNU extension" (probed).',
    }),
    fix('d', 3, 'The second call should print other, but the program does not compile. Which line has the bug? Repair it.', R`
#include <stdio.h>

#define KIND(x) _Generic((x), int: "int", long: "long")

int main(void) {
  puts(KIND(1));
  puts(KIND(2.5));
  return 0;
}`, [3], { line: 3, text: '#define KIND(x) _Generic((x), int: "int", long: "long", default: "other")' }, 'int\nother', ['What does _Generic do when no association matches the type?']),
    sa('e', 4, 'What number does _Generic(\'a\', int: 1, char: 2, default: 3) evaluate to in C?', ['1'], 'text', ['What type does a character constant such as \'a\' have in C?'], {
      checks: [{ code: R`
#include <stdio.h>

int main(void) {
  printf("%d\n", _Generic('a', int: 1, char: 2, default: 3));
  return 0;
}`, output: '1' }],
    }),
    mcq('f', 4, 'A generic container stores elements of elem bytes in a char array base. Which call removes element i, with n elements in all, i < n?', ['memmove(base + i * elem, base + (i + 1) * elem, (n - i - 1) * elem)', 'memcpy(base + i * elem, base + (i + 1) * elem, (n - i - 1) * elem)', 'memmove(base + i, base + i + 1, n - i - 1)', 'memcpy(base + i, base + i + 1, n - i)'], 0, ['The ranges overlap, and counts and offsets are in bytes.'], {
      checks: [{ code: R`
#include <stdio.h>
#include <string.h>

int main(void) {
  int v[4] = { 10, 20, 30, 40 };
  unsigned char *base = (unsigned char *)v;
  size_t elem = sizeof v[0], n = 4, i = 1;
  memmove(base + i * elem, base + (i + 1) * elem, (n - i - 1) * elem);
  printf("%d %d %d\n", v[0], v[1], v[2]);
  return 0;
}`, output: '10 30 40' }],
    }),
  ],
});

// ------------------------------------------------------------ c-stdio
E.push({
  concept: 'c-stdio',
  lesson: {
    mentalModel:
      'Standard streams are buffered: stdout is line-buffered on a terminal and fully buffered when redirected, stderr is not buffered, and fflush(stdout) forces text out. Read loops stop at EOF, which getchar returns as an int, and ferror tells a read error from end of input. fgets reads at most size - 1 bytes and keeps the newline, so a missing newline means the line was longer than the buffer. Check the count scanf and sscanf return, bound %s, print size_t with %zu and fixed-width types with <inttypes.h> macros, and avoid strtok, atoi, rand and gets in library code.',
    snippet: R`
#include <stdio.h>

int main(void) {
  char buf[6];
  int n = snprintf(buf, sizeof buf, "%s-%d", "item", 42);
  printf("%s %d\n", buf, n);
  return 0;
}`,
    gotcha: 'Never pass text you did not write as the format: printf(user) lets the input contain % conversions; write printf("%s", user). And never trust a function you have not read the error behaviour of: atoi cannot report failure, scanf("%s") has no bound, gets cannot be used safely and was removed from C11.',
    sources: [
      cpp('io/setvbuf', 'setvbuf: buffering modes'),
      cpp('io/fgets', 'fgets: what it reads and keeps'),
      cpp('io/fprintf', 'printf family: length modifiers and snprintf'),
      cpp('io/fread', 'fread and fwrite: return counts, feof and ferror'),
    ],
    steps: [
      guess(
        'sscanf reads from a string and returns how many fields it filled. What does this print?',
        R`
#include <stdio.h>

int main(void) {
  int a = 0, b = 0;
  int n = sscanf("7 8 9", "%d %d", &a, &b);
  printf("%d %d %d\n", n, a, b);
  return 0;
}`,
        ['2 7 8', '3 7 8', '2 7 0'],
        0,
        'The format has two conversions, so sscanf fills a and b and returns 2; the 9 is never read. Reading the return value is how you tell a successful parse from a failed one, because scanf does not touch the variables of a conversion that fails.',
        '2 7 8',
      ),
      explain(
        'Buffering and fflush',
        'Writing to a stream goes into a buffer first. stdout is line-buffered when it is a terminal and fully buffered when redirected to a file or a pipe, so partial lines and prompts may not appear until a newline, fflush(stdout) or exit. stderr is unbuffered, so errors appear at once, and a program that crashes can lose what stdout still held. Call fflush before a prompt, before reading, and before a call that may abort. The program prints `loading...done` on stdout; the warning goes to stderr.',
        R`
#include <stdio.h>

int main(void) {
  printf("loading...");
  fflush(stdout);
  fprintf(stderr, "warning: demo\n");
  printf("done\n");
  return 0;
}`,
        'loading...done',
      ),
      explain(
        'Reading until EOF, and telling error from end',
        'getchar returns the next byte as an int, or EOF (a negative int) at the end or on failure, so the variable must be an int, not a char. After the loop, feof(stdin) says the input ended and ferror(stdin) says a read failed; fgets returns NULL for both. Files work alike (fopen, fclose; none exist here). fread and fwrite return how many items they handled, fewer than asked at the end or on error. A "b" in the mode, as in "rb", means binary: no effect on POSIX, but on Windows it turns off special handling of newlines. With the input ab, newline, cd, newline the program prints `6 2`.',
        R`
#include <stdio.h>

int main(void) {
  int c, chars = 0, lines = 0;
  while ((c = getchar()) != EOF) {
    chars++;
    if (c == '\n') lines++;
  }
  if (ferror(stdin)) return 1;
  printf("%d %d\n", chars, lines);
  return 0;
}`,
        { output: '6 2', stdin: 'ab\ncd\n' },
      ),
      explain(
        'Lines longer than the buffer',
        'fgets(buf, size, stream) reads at most size - 1 characters and always ends with a NUL; it keeps the newline if it fits. So a line is complete only if the buffer holds a newline. If not, the rest is still waiting in the stream: loop and append, growing a heap buffer, to read a line of any length (POSIX getline does it for you). strcspn(buf, "\\n") finds the newline, or the end, so you can strip it. With input abcdefghij, newline, xy, newline, the program prints `[abcdefg]+`, `[hij]` and `[xy]`.',
        R`
#include <stdio.h>
#include <string.h>

int main(void) {
  char buf[8];
  while (fgets(buf, sizeof buf, stdin)) {
    size_t n = strcspn(buf, "\n");
    int whole = buf[n] == '\n';
    buf[n] = '\0';
    printf("[%s]%s\n", buf, whole ? "" : "+");
  }
  return 0;
}`,
        { output: '[abcdefg]+\n[hij]\n[xy]', stdin: 'abcdefghij\nxy\n' },
      ),
      explain(
        'scanf and sscanf pitfalls',
        'scanf returns the number of conversions that succeeded, or EOF; check it. A %d leaves the newline in the stream, which then confuses the next line read. %s without a width has no bound and can overflow your array; write %3s for a 4-byte array. For line-oriented input, read a line with fgets and parse it with strtol or sscanf, where a bad line cannot desynchronise the stream. Below only the first conversion works, and the width keeps the string short. The program prints `1 12 1 hel`.',
        R`
#include <stdio.h>

int main(void) {
  int a = 0, b = 0;
  char w[4];
  int n1 = sscanf("12 x", "%d %d", &a, &b);
  int n2 = sscanf("hello", "%3s", w);
  printf("%d %d %d %s\n", n1, a, n2, w);
  return 0;
}`,
        '1 12 1 hel',
      ),
      explain(
        'Correct formats and the traps in the library',
        'Match each conversion to its type: %zu for size_t, %td for ptrdiff_t, and for int64_t the macro PRId64 from <inttypes.h> (pasted into the string: "%" PRId64), because long and long long differ between platforms. %p takes a (void *). snprintf never writes past its size and returns the length it wanted, so a result at or above the size means truncation. Library traps: strtok remembers a hidden position and writes NULs into its input, so it is not re-entrant. The program prints `5000000000 8 3`, then `[a][b][c] 1`.',
        R`
#include <inttypes.h>
#include <stdio.h>
#include <string.h>

int main(void) {
  int v[5] = { 0 };
  int64_t big = 5000000000;
  printf("%" PRId64 " %zu %td\n", big, sizeof big, &v[3] - &v[0]);
  char s[] = "a,b,,c";
  for (char *t = strtok(s, ","); t; t = strtok(NULL, ",")) printf("[%s]", t);
  printf(" %zu\n", strlen(s));
  return 0;
}`,
        '5000000000 8 3\n[a][b][c] 1',
      ),
      watch('Run it. buf holds six bytes, so snprintf stores item- and the NUL and stops, but it returns 7, the length the full text "item-42" needs. A result of 6 or more means the output was cut off.'),
      gotcha('Never pass text you did not write as the format string: printf(user) lets the input contain % conversions. Write printf("%s", user). Treat atoi (no error report), scanf("%s") (no bound), gets (removed in C11), rand (weak, and differs between libraries), system (a shell), tmpnam (a race) and getenv (the returned pointer may be overwritten by the next call) as traps; prefer strtol, fgets, snprintf and your own generator.'),
      recap(
        'stdout is buffered (line-buffered on a terminal, fully buffered when redirected); stderr is not. Use fflush before prompts and before anything that may abort.',
        'Read with an int and compare to EOF, tell end from error with feof and ferror; fgets keeps the newline, and a line without one was longer than the buffer.',
        'Check the count scanf returns, bound %s, use %zu and PRId64, never pass user text as a format, and avoid strtok, atoi, gets and rand in library code.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'sscanf is given a string whose second field is not a number. What does this program print?', R`
#include <stdio.h>

int main(void) {
  int a = 0, b = 0;
  int n = sscanf("5 apples", "%d %d", &a, &b);
  printf("%d %d\n", n, a);
  return 0;
}`, ['Count the conversions that succeed before the first mismatch.']),
    po('b', 2, 'strtok splits on any character of its delimiter string. What does this program print?', R`
#include <stdio.h>
#include <string.h>

int main(void) {
  char s[] = "x=1;y=22;;z=3";
  int n = 0;
  for (char *t = strtok(s, ";"); t; t = strtok(NULL, ";")) {
    n++;
    printf("%s ", t);
  }
  printf("%d\n", n);
  return 0;
}`, ['Consecutive delimiters do not produce an empty token.']),
    mcq('c', 2, 'A program prints a message with printf and no newline, with its output redirected to a file, and then calls abort(). What can be said about the message?', ['It is always in the file, because printf writes at once', 'It may be lost, because it can still be in the buffer when the program ends', 'It appears on stderr instead of stdout', 'It is never lost, because abort flushes every stream'], 1, ['Which buffering mode does a redirected stdout use?'], {
      reasoning: 'A redirected stdout is fully buffered (cppreference setvbuf, C17 7.21.3p7). abort does not run atexit handlers, and whether it flushes open streams is implementation-defined (C17 7.22.4.1), so the text may be lost; fflush(stdout) before abort makes it safe.',
    }),
    fix('d', 3, 'The line read from the input ab should print as [ab], but the output has the newline inside the brackets. Which line has the bug? Repair it.', R`
#include <stdio.h>
#include <string.h>

int main(void) {
  char line[16];
  if (fgets(line, sizeof line, stdin)) printf("[%s]\n", line);
  return 0;
}`, [6], { line: 6, text: '  if (fgets(line, sizeof line, stdin)) { line[strcspn(line, "\\n")] = \'\\0\'; printf("[%s]\\n", line); }' }, '[ab]', ['fgets keeps the newline it reads; strcspn can find where it is.'], { stdin: 'ab\n' }),
    sa('e', 4, 'What number does snprintf(buf, 4, "%d%d", 12, 345) return when buf has room for 4 bytes?', ['5'], 'text', ['It returns the length the whole output needs, not the length it stored.'], {
      checks: [{ code: R`
#include <stdio.h>

int main(void) {
  char buf[4];
  int n = snprintf(buf, sizeof buf, "%d%d", 12, 345);
  printf("%d %s\n", n, buf);
  return 0;
}`, output: '5 123' }],
    }),
    mcq('f', 4, 'size_t n and int64_t v are printed together. Which printf call is correct on every platform?', ['printf("%u %lld", n, v);', 'printf("%lu %li", n, v);', 'printf("%zu %" PRId64, n, v);', 'printf("%d %d", n, v);'], 2, ['Which length modifier is defined for size_t, and which macro for int64_t?'], {
      checks: [{ code: R`
#include <inttypes.h>
#include <stdio.h>

int main(void) {
  size_t n = 3;
  int64_t v = -7;
  printf("%zu %" PRId64 "\n", n, v);
  return 0;
}`, output: '3 -7' }],
    }),
    mcq('g', 4, 'Which of these is a reason to avoid strtok in library code?', ['It cannot split on commas', 'It always allocates memory that the caller must free', 'It needs the maths library to link', 'It keeps a hidden position between calls and writes NUL bytes into its input'], 3, ['What does the program in the last explain part show happening to strlen(s)?'], {
      reasoning: 'cppreference strtok: the function keeps internal state between calls, modifies the string it is given, and is not thread-safe or re-entrant. It allocates nothing and splits on any delimiter characters.',
    }),
    sa('h', 4, 'A loop `while ((c = getchar()) != EOF)` has ended. Which standard function tells you that it ended because the input was used up, rather than because of a read error? Give the function name.', ['feof', 'feof(stdin)'], 'text', ['The other one, ferror, reports a failure.'], {
      reasoning: 'cppreference feof/ferror: feof(stream) is non-zero when the end of the stream was reached, ferror(stream) when a read or write error happened; the stdio lesson shows both after the getchar loop.',
    }),
  ],
});

// ------------------------------------------------------------ c-tools
// Docs-verified in part: the runner has no shell, make, ar, debugger or sanitizer runtime, so the build, Makefile, sanitizer and debugger
// claims are reading-level and carry a docs link; the warning, standard-macro and test examples are real runs.
const GCC_OVERALL = 'https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html';
const GCC_LINK = 'https://gcc.gnu.org/onlinedocs/gcc/Link-Options.html';
const MAKE_MANUAL = 'https://www.gnu.org/software/make/manual/make.html';
const MSAN = 'https://clang.llvm.org/docs/MemorySanitizer.html';
E.push({
  concept: 'c-tools',
  lesson: {
    mentalModel:
      'Building C is four stages: preprocess (-E), compile to assembly (-S), assemble to an object file (-c) and link; -I, -L and -l tell the compiler where to find headers and libraries, and a static library is an archive made with ar. A Makefile is a list of rules, target: prerequisites plus a recipe, rerun only for targets older than a prerequisite. Warnings are a debugging tool, fixed and not silenced. Sanitizers, valgrind and a debugger find runtime bugs; this runner has none of them. -std, -pedantic and __STDC_VERSION__ pin the standard; tests use assert and tables of cases.',
    snippet: R`
#include <assert.h>
#include <stdio.h>

static int digits(int n) {
  int d = 1;
  while (n >= 10) { n /= 10; d++; }
  return d;
}

int main(void) {
  assert(digits(0) == 1);
  assert(digits(9) == 1);
  assert(digits(10) == 2);
  assert(digits(12345) == 5);
  puts("all tests passed");
  return 0;
}`,
    gotcha: 'Do not silence a warning with a cast or a flag until you know what it says: most warnings point at a real bug. Add -Werror in your CI build, not in the flags you ship, because a newer compiler adds warnings and would break your users. Remember that none of the tools in this lesson run in the browser: they are things you will use on your own machine, so the checks here are about reading them.',
    sources: [
      ref('GCC manual: overall options (stages, -c, -S, -E, -o)', GCC_OVERALL),
      ref('GCC manual: link options (-l and -L)', GCC_LINK),
      ref('GNU make manual', MAKE_MANUAL),
      ref('GDB documentation', 'https://sourceware.org/gdb/current/onlinedocs/gdb.html/'),
    ],
    steps: [
      reasoned(
        'You run cc -c main.c on a file that calls functions defined elsewhere. What do you get?',
        ['An executable named a.out', 'An object file, main.o, that is not linked yet', 'The preprocessed source printed to the screen'],
        1,
        '-c stops after the assemble step, so the output is an object file with the calls still unresolved. Linking, which looks up the missing functions, is a separate step; -E would print the preprocessed source and -S the assembly.',
        'GCC Overall Options: -c "Compile or assemble the source files, but do not link."',
      ),
      explain(
        'From source to program',
        'Building runs four stages. The preprocessor pastes headers and expands macros (-E stops there), the compiler turns the result into assembly (-S), the assembler into an object file (-c), and the linker joins object files and libraries into the program. -o names the output, -I dir adds a header search directory, -L dir a library directory, and -lm links libm. A static library is an archive of object files made with ar rcs libutil.a a.o b.o; link it with cc -o app main.o -L. -lutil, naming it after the objects that use it, because the linker reads libraries in the order given. This runner compiles and links for you, so these commands are for your own machine.',
      ),
      explain(
        'Reading a Makefile',
        'A rule is target: prerequisites, followed by recipe lines that start with a tab. make runs a recipe only if the target is missing or older than a prerequisite, so after you edit util.c only util.o is rebuilt, then the program is linked again. Variables such as CC, CFLAGS and LDFLAGS hold the compiler and flags. A pattern rule %.o: %.c builds any object from its source, using $@ (the target), $< (the first prerequisite) and $^ (all prerequisites); .PHONY: clean marks a target that is not a file. -MMD makes the compiler list each file\'s headers so that editing a header rebuilds its objects. CMake generates such files, and pkg-config prints the -I and -l flags for a library.',
      ),
      explain(
        'Prerequisites, target variables and order',
        'Three more facts about make. A rule with no recipe only adds prerequisites to a pattern rule, so `map.o: map.h util.h` makes map.o rebuild when either header changes. `target: VAR += x` sets a variable for that target and everything it builds, so `debug: CFLAGS += -g` adds -g for make debug only. Prerequisites are made left to right, so in `check: clean tests` the target clean runs before tests. With no argument, make builds the first target in the file, which is why it is usually called all.',
      ),
      explain(
        'Warnings are a debugging tool',
        'A warning marks code that is legal but probably wrong. This course builds with -Wall -Wextra -Wpedantic -Wshadow; for more, add -Wformat=2, -Wconversion, -Wsign-conversion, -Wstrict-prototypes and -Wswitch-enum. Fix the cause, do not hide it with a cast. Below, clang warns that the inner found shadows the outer one: it sets a different variable, so the outer one stays 0. The program prints `0`. -Werror turns warnings into errors: use it in CI, not on your users\' machines.',
        R`
#include <stdio.h>

int main(void) {
  int found = 0;
  int data[] = { 3, 8, 5 };
  for (int i = 0; i < 3; i++) {
    if (data[i] > 6) {
      int found = 1;
      (void)found;
    }
  }
  printf("%d\n", found);
  return 0;
}`,
        { output: '0', allowWarnings: true },
      ),
      explain(
        'Sanitizers, valgrind and debuggers',
        'Sanitizers add checks when you compile: -fsanitize=address finds heap, stack and global overflows and use after free, and prints where the block was allocated and freed; undefined catches overflow, bad shifts and null; memory finds reads of uninitialised memory; thread finds data races. Build with -g so reports show lines. valgrind runs an unmodified program slowly and reports invalid reads and writes, uninitialised use and leaks. A debugger (gdb or lldb) lets you break at a line, step, print variables, set a watchpoint and read a backtrace; build with -g -O0. clang-tidy, cppcheck and scan-build analyse the source without running it. None of these exist on this runner.',
      ),
      explain(
        'Standards, optimisation and tests',
        '-std=c17 selects the ISO standard; -std=gnu17 adds GNU extensions (usually the default); -pedantic warns about anything outside the standard. __STDC_VERSION__ is 201710L for C17 and 202311L for C23, so code can test it; `__STDC__` is 1 in a conforming compiler. -O0 -g suits debugging, -O2 release builds, and optimisation changes programs that rely on undefined behaviour. To test C, call the function with assert or a table of cases, including the edges: 0, 1, the capacity, one more, NULL and the empty string. The program prints `0 failed`.',
        R`
#include <stdio.h>

static int limit(int v, int lo, int hi) { return v < lo ? lo : v > hi ? hi : v; }

struct Case { int v, lo, hi, want; };

int main(void) {
  static const struct Case cases[] = {
    { 5, 0, 10, 5 }, { -1, 0, 10, 0 }, { 11, 0, 10, 10 }, { 0, 0, 0, 0 },
  };
  int bad = 0;
  for (int i = 0; i < 4; i++)
    if (limit(cases[i].v, cases[i].lo, cases[i].hi) != cases[i].want) bad++;
  printf("%d failed\n", bad);
  return 0;
}`,
        '0 failed',
      ),
      watch('Run it. Each assert passes silently and the last line runs. Change 5 to 4 in the final assert and the program stops with an assertion message that names the file, line and test, which is why assert makes a cheap test harness.'),
      gotcha('Do not silence a warning with a cast or a flag until you know what it says: most point at a real bug. Put -Werror in your CI build, not in what you ship, because a newer compiler adds warnings and would break your users. And remember that make, ar, valgrind, sanitizers and debuggers are not available in this browser runner, so the checks in this lesson test whether you can read them.'),
      recap(
        'Build stages: preprocess, compile, assemble (-c), link. -I, -L and -l find headers and libraries; list libraries after the objects that need them.',
        'A Makefile rule reruns only when a prerequisite is newer; $@ is the target, $< the first prerequisite, $^ all of them. Warnings are fixed, not silenced.',
        'Sanitizers (address, undefined, memory, thread), valgrind and gdb or lldb find runtime bugs. Tests use assert and tables of cases with the edge inputs.',
      ),
    ],
  },
  questions: [
    mcq('a', 1, 'Which compiler option stops after preprocessing and prints the text with headers pasted in and macros expanded?', ['-S', '-c', '-E', '-o'], 2, ['The options -S, -c and -E each stop after a different stage; the first stage is preprocessing.'], {
      docs: GCC_OVERALL,
      claim: 'Stop after the preprocessing stage; do not run the compiler proper.',
    }),
    mcq('b', 2, 'This Makefile builds app. You edit only util.c and run make. Which commands run?\n```\napp: main.o util.o\n\tcc -o app main.o util.o\nmain.o: main.c util.h\n\tcc -c main.c\nutil.o: util.c util.h\n\tcc -c util.c\n```', ['All three recipes, because any change rebuilds everything', 'Only cc -c util.c, because make does not link by itself', 'cc -c util.c, then cc -o app main.o util.o', 'cc -c main.c, then cc -o app main.o util.o'], 2, ['Which targets have util.c, directly or through another target, among their prerequisites?'], {
      docs: MAKE_MANUAL,
      claim: 'The recompilation must be done if the source file, or any of the header files named as prerequisites, is more recent than the object file, or if the object file does not exist.',
    }),
    po('c', 2, 'The compiler defines __STDC_VERSION__ and __STDC__. What does this program print under C17 and under C23?', R`
#include <stdio.h>

#if __STDC_VERSION__ >= 201112L
#define MODE "c11 or newer"
#else
#define MODE "older"
#endif

int main(void) {
  printf("%s %d\n", MODE, __STDC__);
  return 0;
}`, ['Both C17 and C23 are newer than C11.']),
    mcq('d', 3, 'A program sometimes prints garbage because it reads a local variable it never set. Which sanitizer is built to report that?', ['AddressSanitizer', 'MemorySanitizer', 'UndefinedBehaviorSanitizer', 'ThreadSanitizer'], 1, ['The name of the right sanitizer says what it watches.'], {
      docs: MSAN,
      claim: 'MemorySanitizer is a detector of uninitialized memory use.',
    }),
    fix('e', 3, 'The count starts at 0, so the program should print empty, but it prints has items, and the compiler warned about this line. Which line has the bug? Repair it.', R`
#include <stdio.h>

int main(void) {
  int count = 0;
  if (count = 0) puts("empty");
  else puts("has items");
  return 0;
}`, [5], { line: 5, text: '  if (count == 0) puts("empty");' }, 'empty', ['The warning is about using an assignment where a condition is expected.']),
    mcq('f', 4, 'app.o calls a function in libutil.a, which is in the current directory. Which command links with the GNU linker?', ['cc -lutil app.o -o app', 'cc app.o -o app libutil', 'cc app.o -o app -lutil util.h', 'cc -o app app.o -L. -lutil'], 3, ['A library is searched when the linker reaches it on the command line, and -L tells it where.'], {
      docs: GCC_LINK,
      claim: 'It makes a difference where in the command you write this option; the linker searches and processes libraries and object files in the order they are specified.',
    }),
    sa('g', 4, 'In a Makefile recipe, which automatic variable stands for the first prerequisite of the rule? Write it exactly.', ['$<'], 'text', ['The variable for the target is $@; this one points the other way.'], {
      docs: MAKE_MANUAL,
      claim: 'The automatic variable ‘$<’ is just the first prerequisite',
    }),
    mcq('h', 4, 'A Makefile sets `CFLAGS = -O2` and contains the line `debug: CFLAGS += -g`. You run `make debug`. Which flags do the recipes of debug and of its prerequisites see?', ['-O2 -g', '-g only', '-O2 only', 'make reports an error: a variable cannot be set on a target'], 0, ['The += adds to the value for that target and for what it builds.'], {
      docs: 'https://www.gnu.org/software/make/manual/html_node/Target_002dspecific.html',
      claim: 'A target-specific variable value is in effect for all prerequisites of the target, and all their prerequisites, and += appends to the existing value.',
    }),
  ],
});
