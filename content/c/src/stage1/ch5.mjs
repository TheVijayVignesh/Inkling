// C Chapter 5 · Real programs and the machine (WP-C-456). Lessons (steps and sources) live in each entry's `lesson`, as in ch2 to ch4.
// predict_output keys are filled by the build from a real WASM run (src/keys.json). Undefined behaviour is never run: it is taught as
// prose, compile verdicts and "the standard says"; the optimiser lesson shows only defined programs built with -O2 (flags: ['-O2']).
// Sizes quoted are the runner's (wasm32, ILP32: int 4, long 4, pointer 4, long long 8) and labelled as such.
import { po, mcq, multi, sa, fix, guess, reasoned, explain, explainErr, watch, gotcha, recap, cpp, ref } from '../lib.mjs';

const R = (s, ...v) => String.raw(s, ...v).replace(/^\n|\n$/g, '');
const E = [];
export default E;

// ------------------------------------------------------------ c-parsing
E.push({
  concept: 'c-parsing',
  lesson: {
    mentalModel:
      'A scanner walks a const char *p over the input, peeking at *p and advancing; a token is the pair (start, length) into the input, printed with %.*s, never a NUL-terminated copy. ctype functions take an unsigned char value. A recursive-descent parser has one function per grammar rule, each consuming input and returning a value, and nesting is recursion depth. Line formats split with strchr and strcspn; a state machine is an enum plus a switch. A virtual machine is an opcode enum, a pc, a stack with sp (check overflow and underflow) and a switch loop. Command-line options are an argv loop that checks i + 1 < argc before reading a value.',
    snippet: R`
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  const char *src = "7 8 +";
  char *end;
  long a = strtol(src, &end, 10);
  long b = strtol(end, &end, 10);
  printf("%ld %ld [%s]\n", a, b, end);
  return 0;
}`,
    gotcha: 'Scanners fail at the edges: the end of the input (always test for the NUL before reading further), an empty field, and a char that is negative when passed to isdigit (cast it to unsigned char). When a parser or VM reports an error, check where it leaves the cursor and the stack, because the caller carries on from there.',
    sources: [
      cpp('string/byte/isdigit', 'isdigit: the argument must be representable as unsigned char'),
      cpp('string/byte/strtol', 'strtol and the end pointer'),
      cpp('string/byte/strchr', 'strchr'),
      cpp('language/main_function', 'main, argc and argv'),
    ],
    steps: [
      guess(
        'A scanner advances a pointer while it sees digits. What does this print?',
        R`
#include <ctype.h>
#include <stdio.h>

int main(void) {
  const char *p = "123abc";
  const char *start = p;
  while (isdigit((unsigned char)*p)) p++;
  printf("%td %s\n", p - start, p);
  return 0;
}`,
        ['3 abc', '6 123abc', '3 123abc'],
        0,
        'The loop stops at the first byte that is not a digit, the a. The pointer difference p - start counts the three digits it passed, and p now points at "abc", the rest of the input. Walking a pointer and measuring with a difference is the heart of every scanner.',
        '3 abc',
      ),
      explain(
        'Cursor scanning and (start, length) tokens',
        'A tokenizer keeps a cursor p into the input. Each round it skips spaces, remembers start = p, advances over one token, and the token is the pair (start, p - start): no copy, and no NUL after it. Print it with %.*s, which takes the length first. Pass bytes to isctype functions as unsigned char, because a negative char is undefined for them. Always test *p for the end before reading on. The program prints `[12][+][345]`.',
        R`
#include <ctype.h>
#include <stdio.h>

int main(void) {
  const char *p = "12 + 345";
  while (*p) {
    if (isspace((unsigned char)*p)) { p++; continue; }
    const char *start = p;
    if (isdigit((unsigned char)*p))
      while (isdigit((unsigned char)*p)) p++;
    else
      p++;
    printf("[%.*s]", (int)(p - start), start);
  }
  printf("\n");
  return 0;
}`,
        '[12][+][345]',
      ),
      explain(
        'Recursive descent',
        'A grammar rule becomes a function. expr is term (+ term)*, term is factor (* factor)*, and factor is a number or a parenthesised expr, so * binds tighter than +, and parentheses recurse back to the top. Each function reads from a shared cursor and returns the value of what it consumed. Nesting depth is call depth, and on bad input the cursor is left where parsing failed. The program prints `17`.',
        R`
#include <ctype.h>
#include <stdio.h>

static const char *p;
static int expr(void);

static int factor(void) {
  if (*p == '(') { p++; int v = expr(); p++; return v; }
  int v = 0;
  while (isdigit((unsigned char)*p)) v = v * 10 + (*p++ - '0');
  return v;
}
static int term(void) { int v = factor(); while (*p == '*') { p++; v *= factor(); } return v; }
static int expr(void) { int v = term(); while (*p == '+') { p++; v += term(); } return v; }

int main(void) {
  p = "2+3*(4+1)";
  printf("%d\n", expr());
  return 0;
}`,
        '17',
      ),
      explain(
        'Line formats: INI style',
        'Many file formats are one record per line. strchr(line, \'=\') finds the separator, or NULL for a malformed line, which you must handle. A line starting with # is a comment, a blank line is skipped, and [name] starts a section whose name runs up to the ] (strcspn finds it). Overwrite the = with a NUL to split the key from the value. The program prints `section net`, `port -> 80` and `bad: oops`.',
        R`
#include <stdio.h>
#include <string.h>

static void parse_line(char *line) {
  char *eq = strchr(line, '=');
  if (line[0] == '#' || line[0] == '\0') return;
  if (line[0] == '[') {
    printf("section %.*s\n", (int)strcspn(line + 1, "]"), line + 1);
    return;
  }
  if (!eq) { printf("bad: %s\n", line); return; }
  *eq = '\0';
  printf("%s -> %s\n", line, eq + 1);
}

int main(void) {
  char a[] = "[net]", b[] = "port=80", c[] = "oops";
  parse_line(a); parse_line(b); parse_line(c);
  return 0;
}`,
        'section net\nport -> 80\nbad: oops',
      ),
      explain(
        'State machines',
        'Some formats cannot be read with one rule per line, because what a character means depends on what came before. A state machine keeps the state in an enum and runs a switch for each character: in PLAIN a comma ends a field and a quote enters QUOTED; in QUOTED a comma is ordinary text and a quote returns to PLAIN. CSV fields with quotes work this way. The program counts the fields of a,"b,c",d and prints `3`.',
        R`
#include <stdio.h>

enum State { PLAIN, QUOTED };
int main(void) {
  const char *s = "a,\"b,c\",d";
  enum State st = PLAIN;
  int fields = 1;
  for (const char *p = s; *p; p++) {
    switch (st) {
      case PLAIN:
        if (*p == '"') st = QUOTED;
        else if (*p == ',') fields++;
        break;
      case QUOTED:
        if (*p == '"') st = PLAIN;
    }
  }
  printf("%d\n", fields);
  return 0;
}`,
        '3',
      ),
      explain(
        'A bytecode virtual machine',
        'A VM is an array of instructions, a pc (the index of the next instruction), a stack with a stack pointer sp, and a loop with a switch on the opcode. PUSH reads its operand from the next slot; ADD pops two values and pushes the result. A real VM checks sp before every push (overflow) and pop (underflow), and a jump simply assigns a new pc. A table of function pointers indexed by the opcode can replace the switch. The program computes (2 + 3) * 4 and prints `20`.',
        R`
#include <stdio.h>

enum Op { PUSH, ADD, MUL, PRINT, HALT };

int main(void) {
  int code[] = { PUSH, 2, PUSH, 3, ADD, PUSH, 4, MUL, PRINT, HALT };
  int stack[8], sp = 0, pc = 0;
  for (;;) {
    switch (code[pc++]) {
      case PUSH: stack[sp++] = code[pc++]; break;
      case ADD: sp--; stack[sp - 1] += stack[sp]; break;
      case MUL: sp--; stack[sp - 1] *= stack[sp]; break;
      case PRINT: printf("%d\n", stack[sp - 1]); break;
      case HALT: return 0;
    }
  }
}`,
        '20',
      ),
      explain(
        'Command-line options',
        'main receives argc and an argv array of strings; argv[0] is the program name and argv[argc] is NULL. An option loop starts at 1, compares with strcmp, and for an option that takes a value checks i + 1 < argc before reading argv[++i]. A plain word is an operand, and by convention -- ends the options. A program with a bad command line prints a usage message and exits with a non-zero status. getopt (POSIX, not ISO C) does this for you. The program prints `1 3 in.txt`.',
        R`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
  char *argv[] = { "prog", "-v", "-n", "3", "in.txt", NULL };
  int argc = (int)(sizeof argv / sizeof argv[0]) - 1;
  int verbose = 0, n = 1;
  const char *file = "-";
  for (int i = 1; i < argc; i++) {
    if (strcmp(argv[i], "-v") == 0) verbose = 1;
    else if (strcmp(argv[i], "-n") == 0 && i + 1 < argc) n = (int)strtol(argv[++i], NULL, 10);
    else file = argv[i];
  }
  printf("%d %d %s\n", verbose, n, file);
  return 0;
}`,
        '1 3 in.txt',
      ),
      watch('Run it. strtol reads 7, leaves end at the space before 8, reads 8, and leaves end at " +". So the first two numbers are consumed and the rest of the input, [ +], is exactly what is left for the next token. The end pointer is a ready-made cursor.'),
      gotcha('Scanners fail at the edges: the end of the input (test for the NUL before every extra read), an empty field, and a char that is negative when given to isdigit (cast to unsigned char). When a parser or VM reports an error, look at where it leaves the cursor and the stack, because the caller carries on from there. If you know Python: there is no str.split or regex here, only pointers into the same buffer.'),
      recap(
        'Scan with a cursor, store tokens as (start, length) and print them with %.*s; pass bytes to ctype functions as unsigned char.',
        'Recursive descent is one function per rule, a state machine is an enum plus a switch, and a VM is code, pc, stack and sp with bounds checks on the stack.',
        'Option loops start at 1, check i + 1 < argc before taking a value, and argv[argc] is NULL.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'A scanner reads one identifier, one symbol and one number from a string. What does this program print?', R`
#include <ctype.h>
#include <stdio.h>

int main(void) {
  const char *p = "x1=42";
  while (*p) {
    const char *s = p;
    if (isalpha((unsigned char)*p))
      while (isalnum((unsigned char)*p)) p++;
    else if (isdigit((unsigned char)*p))
      while (isdigit((unsigned char)*p)) p++;
    else p++;
    printf("[%.*s]", (int)(p - s), s);
  }
  printf("\n");
  return 0;
}`, ['An identifier may contain digits after its first letter.']),
    po('b', 2, 'This recursive-descent evaluator handles + and -. What does this program print?', R`
#include <ctype.h>
#include <stdio.h>

static const char *p;

static int num(void) {
  int v = 0;
  while (isdigit((unsigned char)*p)) v = v * 10 + (*p++ - '0');
  return v;
}

static int expr(void) {
  int v = num();
  while (*p == '+' || *p == '-') {
    char op = *p++;
    int r = num();
    v = op == '+' ? v + r : v - r;
  }
  return v;
}

int main(void) {
  p = "10-4-3";
  printf("%d\n", expr());
  return 0;
}`, ['The loop folds the operators from left to right.']),
    po('c', 3, 'A small virtual machine counts down with a conditional jump. What does this program print?', R`
#include <stdio.h>

enum Op { PUSH, PRINT, DEC, JNZ, HALT };

int main(void) {
  int code[] = { PUSH, 3, PRINT, DEC, JNZ, 2, HALT };
  int stack[4], sp = 0, pc = 0;
  for (;;) {
    switch (code[pc++]) {
      case PUSH: stack[sp++] = code[pc++]; break;
      case PRINT: printf("%d\n", stack[sp - 1]); break;
      case DEC: stack[sp - 1]--; break;
      case JNZ: {
        int to = code[pc++];
        if (stack[sp - 1] != 0) pc = to;
        break;
      }
      case HALT: return 0;
    }
  }
}`, ['JNZ jumps back to index 2, the PRINT, while the top of the stack is not zero.']),
    mcq('d', 3, 'A token is stored as a struct with a start pointer into the source text and a length, and the text is not NUL-terminated after the token. Which call prints it?', ['printf("%s", tok.start);', 'printf("%.*s", (int)tok.len, tok.start);', 'puts(tok.start);', 'printf("%s", tok.len);'], 1, ['One conversion takes a precision from the argument list before the pointer.'], {
      checks: [{ code: R`
#include <stdio.h>

struct Tok { const char *start; size_t len; };

int main(void) {
  const char *src = "alpha beta";
  struct Tok t = { src + 6, 4 };
  printf("%.*s|\n", (int)t.len, t.start);
  return 0;
}`, output: 'beta|' }],
      reasoning: '%s would print to the next NUL, the rest of the source (puts the same); a size_t is not a string. %.*s takes the precision from an int argument (cppreference fprintf).',
    }),
    fix('e', 3, 'The machine should compute 10 - 4 and print 6, but it prints -6. Which line has the bug? Repair it.', R`
#include <stdio.h>

enum Op { PUSH, SUB, PRINT, HALT };

int main(void) {
  int code[] = { PUSH, 10, PUSH, 4, SUB, PRINT, HALT };
  int stack[4], sp = 0, pc = 0;
  for (;;) {
    switch (code[pc++]) {
      case PUSH: stack[sp++] = code[pc++]; break;
      case SUB: sp--; stack[sp - 1] = stack[sp] - stack[sp - 1]; break;
      case PRINT: printf("%d\n", stack[sp - 1]); break;
      case HALT: return 0;
    }
  }
}`, [11], { line: 11, text: '      case SUB: sp--; stack[sp - 1] -= stack[sp]; break;' }, '6', ['The value pushed first is the left operand, and it ends up underneath.']),
    fix('f', 3, 'The lines belong to sections a and b, and the program should print a.x=1 and then b.y=2, but the second line is also printed under a. Which line has the bug? Repair it.', R`
#include <stdio.h>

int main(void) {
  const char *lines[] = { "[a]", "x=1", "[b]", "y=2" };
  char section = '?';
  for (int i = 0; i < 4; i++) {
    if (lines[i][0] == '[') {
      if (section == '?') section = lines[i][1];
    } else {
      printf("%c.%s\n", section, lines[i]);
    }
  }
  return 0;
}`, [8], { line: 8, text: '      section = lines[i][1];' }, 'a.x=1\nb.y=2', ['What should happen to the current section each time a new header line is read?']),
    sa('g', 4, 'This parser is run on the input ((1)). How many times is factor called?\n```c\nstatic int expr(void);\nstatic int factor(void) {\n  if (*p == \'(\') { p++; int v = expr(); p++; return v; }\n  /* reads digits */\n}\nstatic int term(void) { int v = factor(); /* then * factor ... */ return v; }\nstatic int expr(void) { int v = term(); /* then + term ... */ return v; }\n```', ['3'], 'text', ['Each pair of parentheses calls expr, which calls term, which calls factor; the digits are read by a factor too.'], {
      checks: [{ code: R`
#include <ctype.h>
#include <stdio.h>

static const char *p = "((1))";
static int calls;
static int expr(void);

static int factor(void) {
  calls++;
  if (*p == '(') { p++; int v = expr(); p++; return v; }
  int v = 0;
  while (isdigit((unsigned char)*p)) v = v * 10 + (*p++ - '0');
  return v;
}
static int term(void) { return factor(); }
static int expr(void) { return term(); }

int main(void) {
  expr();
  printf("%d\n", calls);
  return 0;
}`, output: '3' }],
    }),
    sa('h', 4, 'In a C program started with some arguments, argv[argc] holds a special value. Which one? Answer with the name.', ['NULL', 'null', 'null pointer', 'a null pointer'], 'text', ['The array of argument strings is terminated, like a string.'], {
      checks: [{ code: R`
#include <stdio.h>

int main(int argc, char **argv) {
  puts(argv[argc] == NULL ? "NULL" : "other");
  return 0;
}`, args: ['a', 'b'], output: 'NULL' }],
    }),
  ],
});

// ------------------------------------------------------------ c-abstract-machine
// The only concept that builds with -O2 (flags: ['-O2'] on a step). Every program run here is defined behaviour: the lesson shows that a
// defined program prints the same whatever the optimiser does, and teaches the undefined cases as prose with the standard cited.
E.push({
  concept: 'c-abstract-machine',
  lesson: {
    mentalModel:
      'The standard defines C by an abstract machine, and a compiler may emit any code that has the same observable behaviour: volatile accesses, data written to files and streams, interactive I/O (N3220 5.1.2.4p6). Because a correct program has no undefined behaviour, the optimiser may assume none: it folds x + 1 > x for int, deletes a null test after a dereference, drops dead stores, and relies on strict aliasing (an object is read through its own type, a signed or unsigned variant, a containing aggregate, or a character type; punning goes through memcpy). Modifying an object twice between sequence points is undefined; the order of arguments is unspecified.',
    snippet: R`
#include <stdio.h>

int main(void) {
  int i = 1;
  int j = (i++, i * 10);
  printf("%d %d\n", i, j);
  return 0;
}`,
    gotcha: 'Undefined behaviour is not "a crash or a wrong value at that line": it is a licence for the optimiser to assume the case never happens, so code before and after it can change, and a program that seems to work at -O0 can break at -O2 or with the next compiler. Test with sanitizers and warnings, and write code that is correct by the standard, not by what one compiler printed.',
    sources: [
      ref('N3220 (C23 working draft): 5.1.2.4 program semantics, 6.5.1 effective type', 'https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf'),
      cpp('language/behavior', 'Undefined behaviour: what the optimiser does with it'),
      cpp('language/object', 'Objects, effective type and strict aliasing'),
      cpp('language/eval_order', 'Order of evaluation and sequence points'),
    ],
    steps: [
      guess(
        'The right side of || is only evaluated when the left side is false. What does this print?',
        R`
#include <stdio.h>

int main(void) {
  int n = 0;
  int ok = (1 || n++);
  printf("%d %d\n", ok, n);
  return 0;
}`,
        ['1 1', '1 0', '0 0'],
        1,
        'The left operand is true, so the || is already true and the right operand is never evaluated: n++ does not run. There is a sequence point after the left operand, and the abstract machine simply skips what is not needed. Code that is never evaluated cannot have effects.',
        '1 0',
      ),
      explain(
        'The abstract machine and the as-if rule',
        'The standard describes an abstract machine that runs your code step by step, and a compiler may produce any code that behaves the same as far as anyone can observe: volatile accesses happen as written, data written to files and streams ends up identical, and interactive I/O follows the rules. Everything else may be removed, merged, reordered or computed early, and an operand of sizeof is never evaluated at all. Built with -O2, the loop below may become the constant 5050. You cannot tell. The program prints `5050`.',
        R`
#include <stdio.h>

static int sum_to(int n) {
  int s = 0;
  for (int i = 1; i <= n; i++) s += i;
  return s;
}

int main(void) {
  printf("%d\n", sum_to(100));
  return 0;
}`,
        { output: '5050', flags: ['-O2'] },
      ),
      explain(
        'Lifetime and indeterminate values',
        'An object lives from its creation to its end: an automatic one from entering its block to leaving it, an allocated one from malloc to free. Using it outside that time is undefined, including through a pointer that was valid earlier. A value that was never set (an indeterminate value, as in an uninitialised local) is also not safe to read; the usual exception is reading the bytes through an unsigned char, which is how memcpy works. After free(p), the value of p itself is indeterminate, so even comparing it is questionable. A _Bool or other type can also hold a value that is not valid. The compiler assumes none of this happens, and no check runs.',
      ),
      explain(
        'Effective type and strict aliasing',
        'An object has an effective type, usually its declared type. You may read or write it through a compatible type, a signed or unsigned variant of its type, a struct or union that contains it, or a character type. Any other type, such as reading an int through a float *, is undefined, and the optimiser assumes that pointers of unrelated types do not point at the same object. To reinterpret bytes, copy them with memcpy, which writes through character types. On IEEE-754 floats, the program prints `3f800000`.',
        R`
#include <stdint.h>
#include <stdio.h>
#include <string.h>

int main(void) {
  float f = 1.0f;
  uint32_t bits;
  memcpy(&bits, &f, sizeof bits);
  printf("%08x\n", (unsigned)bits);
  return 0;
}`,
        '3f800000',
      ),
      explain(
        'Pointer validity and provenance',
        'A pointer is more than an address: it also carries the object it was derived from. Arithmetic must stay within one array or one past its end. A pointer one past the end of a can compare equal to the start of b, but using it to reach b is still undefined. Converting a pointer to uintptr_t and back to the same pointer type is allowed to give the original pointer, but arithmetic that wanders into another object is not. Compilers use this to assume that different arrays do not overlap. The program prints `5`.',
        R`
#include <stdint.h>
#include <stdio.h>

int main(void) {
  int x = 5;
  uintptr_t u = (uintptr_t)&x;
  int *q = (int *)u;
  printf("%d\n", *q);
  return 0;
}`,
        '5',
      ),
      explain(
        'Sequence points and evaluation order',
        'A sequence point separates earlier side effects from later ones. They fall after the left operand of &&, || and the comma operator, after the first operand of ?:, at the end of a full expression, and before a function is called. Between two of them, side effects on one object are unsequenced relative to each other, so changing it twice or reading it while changing it is undefined: i = i++ + 1, a[i] = i++ and f(i++, i++) are all undefined. The order in which arguments are evaluated is unspecified. Rewrite as separate statements. The program prints `1 2`.',
        R`
#include <stdio.h>

int main(void) {
  int i = 0;
  int r = (i++ == 0) && (i++ == 1);
  printf("%d %d\n", r, i);
  return 0;
}`,
        '1 2',
      ),
      explain(
        'What optimisers exploit',
        'Since a correct program never has undefined behaviour, the optimiser may assume it: int x + 1 > x can become true; a test for NULL after the pointer was dereferenced can be deleted; a store to an object that is never read again, such as a memset of a password buffer, can vanish (use memset_explicit in C23, or a volatile access); a loop whose condition is not constant and which does no I/O may be assumed to end; and loads may be reordered across pointers of unrelated types. Unsigned arithmetic wraps by definition, so it cannot be folded away. Built with -O2, the program prints `0`.',
        R`
#include <limits.h>
#include <stdio.h>

int main(void) {
  unsigned u = UINT_MAX;
  printf("%d\n", u + 1 > u);
  return 0;
}`,
        { output: '0', flags: ['-O2'] },
      ),
      watch('Run it. The comma operator has a sequence point after its left operand, so i is incremented to 2 before i * 10 is evaluated: it prints 2 20. Replace the comma by + and the expression i++ + i * 10 modifies and reads i with no sequence point between them, which is undefined.'),
      gotcha('Undefined behaviour is not a wrong value at that line: it is a licence for the optimiser to assume the case never happens, so code before and after it can change. A program that seems to work at -O0 can fail at -O2 or with the next compiler. Write code that is right by the standard, and use warnings and sanitizers to find the rest. If you know Java: there is no such assumption in Java, where overflow wraps and every access is checked.'),
      recap(
        'Compilers need only keep observable behaviour (volatile accesses, output, files); anything else may be removed, merged or reordered.',
        'Using an object outside its lifetime, reading an indeterminate value, accessing it through an unrelated type, or walking a pointer into another object is undefined; memcpy and uintptr_t are the sanctioned ways to reinterpret.',
        'Modifying an object twice between sequence points is undefined; argument evaluation order is unspecified. The optimiser assumes none of it happens.',
      ),
    ],
  },
  questions: [
    mcq('a', 1, 'What does the as-if rule allow a compiler to do?', ['Produce any code that has the same observable behaviour as the abstract machine', 'Change a program in any way, as long as it still compiles', 'Only reorder statements that do not use the same variable', 'Nothing: each statement must run exactly as written'], 0, ['Observable behaviour is a short list in the standard: volatile accesses, files and interactive I/O.'], {
      reasoning: 'N3220 5.1.2.4p6: the least requirements on a conforming implementation are volatile accesses, the final contents of files, and interactive I/O as specified; this is the observable behavior of the program. Everything else may be changed.',
    }),
    po('b', 2, 'The comma operator and ?: both have a sequence point after their first operand. What does this program print?', R`
#include <stdio.h>

int main(void) {
  int i = 0;
  int a = (i++, i++, i);
  int b = i > 1 ? i-- : i++;
  printf("%d %d %d\n", a, b, i);
  return 0;
}`, ['Follow the value of i after each side effect, in order.']),
    mcq('c', 2, 'An object is declared int x = -1;. Which access through a pointer is allowed by the aliasing rules?', ['Reading it through a float *', 'Reading it through an unsigned int *', 'Reading it through a short *', 'Reading it through a double *'], 1, ['One variant of its own type is allowed: the same type with the other signedness.'], {
      checks: [{ code: R`
#include <stdio.h>

int main(void) {
  int x = -1;
  unsigned *p = (unsigned *)&x;
  printf("%u\n", *p);
  return 0;
}`, output: '4294967295' }],
      reasoning: 'The aliasing rules allow the signed or unsigned version of the object type (cppreference object, N3220 6.5.1p7); float, short and double are unrelated types, and reading through them is undefined.',
    }),
    po('d', 3, 'The bytes of a float are copied into an integer and the exponent field is shifted down. Assume IEEE-754 floats, as on the Inkling runner. What does this program print?', R`
#include <stdint.h>
#include <stdio.h>
#include <string.h>

int main(void) {
  float f = 2.0f;
  uint32_t b;
  memcpy(&b, &f, sizeof b);
  printf("%u\n", (unsigned)(b >> 23));
  return 0;
}`, ['2.0f is 0x40000000 as an IEEE-754 single; shift away the 23 fraction bits.']),
    mcq('e', 3, 'A function does int v = *p; and then if (p == NULL) return -1;. Why may an optimising compiler delete the test?', ['Because NULL is always 0, so the test is redundant', 'Because return statements inside if are never taken', 'It may not: the test must stay', 'Because dereferencing a null pointer is undefined, the compiler may assume p is not null after the dereference'], 3, ['What does the standard say about *p when p is a null pointer?'], {
      reasoning: 'cppreference undefined behavior: in the example foo, the dereference before the null test lets the compiler assume p is not null and remove the branch. Dereferencing a null pointer is undefined (N3220 6.5.4.2).',
    }),
    fix('f', 3, 'The program should increment n and print 1 4, but it prints 0 4. Which line has the bug? Repair it.', R`
#include <stdio.h>

int main(void) {
  int n = 0;
  size_t size = sizeof(n++);
  printf("%d %zu\n", n, size);
  return 0;
}`, [5], { line: 5, text: '  size_t size = sizeof n; n++;' }, '1 4', ['Is the operand of sizeof ever evaluated?']),
    mcq('g', 4, 'int a[2], b[2]; the pointer p = a + 2 compares equal to b (the arrays happen to be adjacent). May the program read b[0] through *p?', ['Yes: the addresses are equal, so the pointers are interchangeable', 'Yes, if both arrays have the same type', 'No: p was derived from a, so using it to reach b is undefined even though p == b is true', 'No: comparing the two pointers is already undefined'], 2, ['Equal addresses do not mean equal origin.'], {
      reasoning: 'C17 6.5.9p6 allows the pointers to compare equal, but a pointer one past an array may only be compared, not dereferenced, and arithmetic must stay within one object (6.5.6p8); compilers track provenance (N3220 6.5.6, WG14 pointer provenance discussion).',
    }),
    sa('h', 4, 'The expression i = i++ + 1 is undefined because it modifies i twice without a sequence point between. What one word describes the two modifications, with respect to each other?', ['unsequenced'], 'text', ['They are neither sequenced before nor after each other, and they do not run one at a time either.'], {
      reasoning: 'cppreference eval_order: i = i++ + 1 has two unsequenced side effects on i, which is undefined; "indeterminately sequenced" is the other relation, used for function calls, and is not undefined.',
    }),
  ],
});

// ------------------------------------------------------------ c-allocators
const MALLOC_MAN = 'https://man7.org/linux/man-pages/man3/malloc.3.html';
E.push({
  concept: 'c-allocators',
  lesson: {
    mentalModel:
      'An address is aligned for a type when it is a multiple of the type\'s alignment (_Alignof; here double is 8), and a struct is padded to keep its members aligned (offsetof, sizeof). A bump arena hands out memory by moving an offset forward, rounding it up with (used + align - 1) & ~(align - 1), and frees everything at once by resetting the offset. A pool keeps equal-size slots on an intrusive free list. An allocator interface bundles alloc, free and a context pointer so a library can be given an arena or a counting wrapper. malloc keeps a header next to each block; a WebAssembly module has one linear memory. Ownership at scale is an arena per request, reference counts, or handles with a generation.',
    snippet: R`
#include <stddef.h>
#include <stdio.h>

struct Rec { char tag; int count; char flag; };

int main(void) {
  printf("%zu %zu %zu\n", _Alignof(int), offsetof(struct Rec, count), sizeof(struct Rec));
  return 0;
}`,
    gotcha: 'Alignment and padding are implementation-defined: the numbers printed here are for this runner (int aligned to 4, double to 8), and other targets differ. An arena makes frees cheap but cannot free one object, and a pool serves only one size. Whatever the allocator, the rule from Chapter 2 holds: every block has one owner, and that owner says how it is released.',
    sources: [
      cpp('language/object', 'Alignment, padding and objects'),
      cpp('memory/aligned_alloc', 'aligned_alloc'),
      ref('Linux man-pages: malloc(3), NOTES on how glibc gets memory', MALLOC_MAN),
      ref('WebAssembly Basic C ABI: linear memory, linear stack, ILP32', 'https://github.com/WebAssembly/tool-conventions/blob/main/BasicCABI.md'),
    ],
    steps: [
      guess(
        'An allocator must give out memory that starts at a multiple of align. What does this print?',
        R`
#include <stdio.h>

int main(void) {
  size_t used = 13, align = 8;
  size_t start = (used + align - 1) & ~(align - 1);
  printf("%zu\n", start);
  return 0;
}`,
        ['13', '16', '21'],
        1,
        'Adding align - 1 (20) pushes the value into the next block of 8, and the mask ~(align - 1) clears the low three bits, which rounds down to 16. The result is the smallest multiple of 8 that is 13 or more. This only works when align is a power of two, which every alignment is.',
        '16',
      ),
      explain(
        'Alignment, padding and offsetof',
        'Each type has an alignment (_Alignof, in bytes, a power of two): its objects must start at a multiple of it. Here int needs 4. A struct inserts padding so each member is aligned, and offsetof(type, member) from <stddef.h> gives a member\'s byte offset. The struct below puts 3 bytes of padding after tag, so count is at offset 4, and 3 bytes after flag so the size is a multiple of 4. Putting the largest members first shrinks structs. These numbers are for this runner. The program prints `4 4 12`.',
        R`
#include <stddef.h>
#include <stdio.h>

struct Rec { char tag; int count; char flag; };

int main(void) {
  printf("%zu %zu %zu\n", _Alignof(int), offsetof(struct Rec, count), sizeof(struct Rec));
  return 0;
}`,
        '4 4 12',
      ),
      explain(
        'A bump arena',
        'An arena is one block plus an offset. To allocate n bytes, round the offset up to the alignment, check that the block still has room (written so that it cannot wrap), return the address, and move the offset past it. Freeing is one assignment, used = 0, which releases everything at once: ideal for the memory of one request or one parse. What an arena cannot do is free a single object. The first byte takes offset 0, so the double starts at offset 8, and the program prints `8 16`.',
        R`
#include <stdio.h>

typedef struct { unsigned char *buf; size_t cap, used; } Arena;

static void *arena_alloc(Arena *a, size_t n, size_t align) {
  size_t start = (a->used + align - 1) & ~(align - 1);
  if (start > a->cap || n > a->cap - start) return NULL;
  a->used = start + n;
  return a->buf + start;
}

int main(void) {
  double storage[8];
  Arena a = { (unsigned char *)storage, sizeof storage, 0 };
  arena_alloc(&a, 1, 1);
  double *d = arena_alloc(&a, sizeof *d, _Alignof(double));
  printf("%zu %zu\n", (size_t)((unsigned char *)d - a.buf), a.used);
  return 0;
}`,
        '8 16',
      ),
      explain(
        'A pool with an intrusive free list',
        'A pool serves objects of one size from a fixed array of slots. Free slots form a linked list threaded through the slots themselves (intrusive: the list pointer lives inside the free slot, in a union with the payload), so allocation pops the head and freeing pushes it back, both in constant time. The slot freed last is reused first. Here a is freed and the next get returns it, so the program prints `1`.',
        R`
#include <stdio.h>

typedef union Slot { union Slot *next; int value; } Slot;
static Slot pool[3], *free_list;

static void pool_init(void) {
  for (int i = 2; i >= 0; i--) { pool[i].next = free_list; free_list = &pool[i]; }
}
static Slot *pool_get(void) { Slot *s = free_list; if (s) free_list = s->next; return s; }
static void pool_put(Slot *s) { s->next = free_list; free_list = s; }

int main(void) {
  pool_init();
  Slot *a = pool_get(), *b = pool_get();
  pool_put(a);
  printf("%d\n", pool_get() == a && b != a);
  return 0;
}`,
        '1',
      ),
      explain(
        'An allocator interface and a counting wrapper',
        'A library that allocates should let the caller choose how. The interface is a struct with an alloc function, a release function and a ctx pointer handed to both, which holds the state (an arena, a counter). A wrapper that counts live blocks is also how you find leaks without a tool: the count must return to zero. Red zones (guard bytes around each block) can be added in the same wrapper. Here two blocks are taken and one is released, so the program prints `1`.',
        R`
#include <stdio.h>
#include <stdlib.h>

typedef struct { void *(*alloc)(void *, size_t); void (*release)(void *, void *); void *ctx; } Allocator;

static void *counted_alloc(void *ctx, size_t n) { ++*(int *)ctx; return malloc(n); }
static void counted_release(void *ctx, void *p) { --*(int *)ctx; free(p); }

int main(void) {
  int live = 0;
  Allocator al = { counted_alloc, counted_release, &live };
  void *a = al.alloc(al.ctx, 16);
  void *b = al.alloc(al.ctx, 32);
  al.release(al.ctx, a);
  printf("%d\n", live);
  al.release(al.ctx, b);
  return 0;
}`,
        '1',
      ),
      explain(
        'Inside malloc, and the WebAssembly memory',
        'A typical malloc stores a small header just before each block (its size) and keeps freed blocks on lists by size. glibc takes small blocks from a heap grown with sbrk and gives blocks over MMAP_THRESHOLD (128 kB by default) their own mapping. The header sits next to your data, so a heap overflow corrupts it, and a later malloc or free can fail far from the bug. A Linux process has separate text, data, bss, heap and stack regions with address 0 unmapped. A WebAssembly module has one linear memory: the stack for address-taken locals lives in it beside the heap and globals, which is why reading NULL does not trap on this runner.',
      ),
      explain(
        'Ownership models at scale',
        'Big programs choose one rule for lifetimes. An arena per request frees everything when the request ends. Reference counting gives each shared object a count: retain adds one, release subtracts one and frees at zero. It leaks cycles, which never reach zero. A handle (an array index plus a generation number) names an object in a table, and bumping the generation when the slot is reused makes stale handles detectable. "Caller frees" is the simplest and the easiest to get wrong. This program prints `0 1`: the first release leaves one holder.',
        R`
#include <stdio.h>
#include <stdlib.h>

typedef struct { int refs; } Obj;
static Obj *retain(Obj *o) { o->refs++; return o; }
static void release(Obj *o, int *freed) { if (--o->refs == 0) { free(o); (*freed)++; } }

int main(void) {
  Obj *o = calloc(1, sizeof *o);
  int freed = 0;
  o->refs = 1;
  Obj *x = retain(o);
  release(o, &freed);
  printf("%d ", freed);
  release(x, &freed);
  printf("%d\n", freed);
  return 0;
}`,
        '0 1',
      ),
      watch('Run it. char tag takes one byte, then three bytes of padding bring the next address to a multiple of 4 for count, so offsetof reports 4; flag takes the byte at offset 8 and three more bytes of padding make the whole struct 12. Reorder the members as count, tag, flag and sizeof becomes 8.'),
      gotcha('Alignment and padding are implementation-defined: the numbers here are this runner\'s, and other targets differ, so never hard-code them. An arena makes freeing cheap but cannot free one object; a pool serves one size only. Whatever the allocator, the rule from Chapter 2 stays: every block has one owner, and that owner is the one that releases it.'),
      recap(
        'Alignment is the multiple an address must have for a type; padding keeps struct members aligned. Round an offset up with (n + a - 1) & ~(a - 1).',
        'An arena bumps an offset and frees all at once; a pool keeps same-size slots on a free list; an allocator interface carries alloc, release and a context.',
        'malloc keeps metadata beside blocks, so overflows corrupt it. Ownership at scale is an arena per request, reference counts or generation handles.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'An arena rounds each offset up to the alignment of the next object. What does this program print?', R`
#include <stdio.h>

static size_t round_up(size_t n, size_t a) { return (n + a - 1) & ~(a - 1); }

int main(void) {
  printf("%zu %zu %zu %zu\n", round_up(0, 8), round_up(1, 8), round_up(8, 8), round_up(9, 4));
  return 0;
}`, ['A value that is already a multiple of the alignment stays where it is.']),
    po('b', 2, 'Slots are taken from a pool and returned in a different order. What does this program print?', R`
#include <stdio.h>

typedef union Slot { union Slot *next; int value; } Slot;

static Slot pool[4], *free_list;

static Slot *get(void) { Slot *s = free_list; if (s) free_list = s->next; return s; }
static void put(Slot *s) { s->next = free_list; free_list = s; }

int main(void) {
  for (int i = 3; i >= 0; i--) put(&pool[i]);
  Slot *s0 = get(), *s1 = get(), *s2 = get();
  put(s1);
  put(s0);
  printf("%d %d %d\n", (int)(get() - pool), (int)(get() - pool), (int)(get() - pool));
  (void)s2;
  return 0;
}`, ['Freed slots go on the front of the list, so the most recently freed comes back first.']),
    mcq('c', 2, 'Which of these can a bump arena do cheaply, and which can it not?', ['Free one object from the middle; but not reset all at once', 'Reset every allocation at once; but not free one object from the middle', 'Grow any earlier object in place; but not hand out memory', 'Return one object to the operating system; but not align'], 1, ['The allocator only moves one offset forward.'], {
      reasoning: 'A bump arena has a single offset (lesson: arena_alloc moves used forward and used = 0 resets). It has no per-object bookkeeping, so it cannot free one object, but resetting is one assignment.',
    }),
    fix('d', 3, 'Two allocations of 8 bytes should be 8 bytes apart, so the program should print 8, but it prints 0. Which line has the bug? Repair it.', R`
#include <stdio.h>

typedef struct { unsigned char *buf; size_t cap, used; } Arena;

static void *arena_alloc(Arena *a, size_t n) {
  if (n > a->cap - a->used) return NULL;
  void *p = a->buf + a->used;
  a->used = a->used;
  return p;
}

int main(void) {
  unsigned char mem[32];
  Arena a = { mem, sizeof mem, 0 };
  unsigned char *p = arena_alloc(&a, 8), *q = arena_alloc(&a, 8);
  printf("%d\n", (int)(q - p));
  return 0;
}`, [8], { line: 8, text: '  a->used += n;' }, '8', ['After an allocation, the free space must start after the bytes just handed out.']),
    mcq('e', 3, 'In glibc on Linux, where does malloc get the memory for a very large block, such as 1 MiB?', ['From the heap grown with sbrk, like every other block', 'From the stack of the calling thread', 'From a file named by the environment', 'From its own private mapping made with mmap, above a size threshold'], 3, ['The man page describes a threshold of 128 kB by default.'], {
      docs: MALLOC_MAN,
      claim: 'the glibc malloc() implementation allocates the memory as a private anonymous mapping using mmap(2).',
    }),
    fix('f', 4, 'The arena should give the double an 8-aligned offset, so the program should print 8, but it prints 0. Which line has the bug? Repair it.', R`
#include <stdio.h>

typedef struct { unsigned char *buf; size_t cap, used; } Arena;

static void *arena_alloc(Arena *a, size_t n, size_t align) {
  size_t start = (a->used + align - 1) & (align - 1);
  if (start > a->cap || n > a->cap - start) return NULL;
  a->used = start + n;
  return a->buf + start;
}

int main(void) {
  double mem[4];
  Arena a = { (unsigned char *)mem, sizeof mem, 0 };
  arena_alloc(&a, 1, 1);
  double *d = arena_alloc(&a, sizeof *d, 8);
  printf("%d\n", (int)((unsigned char *)d - a.buf));
  return 0;
}`, [6], { line: 6, text: '  size_t start = (a->used + align - 1) & ~(align - 1);' }, '8', ['The mask must clear the low bits, not keep only them.']),
    sa('g', 4, 'A table of objects hands out handles made of an index and one more number, which changes every time a slot is reused so that an old handle can be detected. What is that number called?', ['generation', 'the generation', 'generation number', 'generation counter'], 'text', ['The lesson names it when it describes handles.'], {
      reasoning: 'The generation counter pattern: a handle is (index, generation); freeing bumps the slot generation, so a stale handle no longer matches (lesson on ownership models; Rust slotmap and game-engine handle tables use the same scheme).',
    }),
    mcq('h', 4, 'Two reference-counted objects each hold a reference to the other, and the program then drops its own reference to both. What happens?', ['Both counts fall to 0 and both are freed', 'Each count stays at 1, so neither is freed: a leak caused by the cycle', 'The first object is freed and the second becomes a dangling pointer', 'The counts become negative'], 1, ['Each object is still referenced by the other one.'], {
      reasoning: 'A reference count reaches 0 only when every holder has released; two objects that hold each other keep one reference each, so neither count reaches 0 (the cycle problem of reference counting, named in the lesson on ownership models).',
    }),
  ],
});

// ------------------------------------------------------------ c-abi-ffi
// Reading-level lesson ("advanced, safe to return to"): the linker, ABI and FFI facts are cited, the inline and export examples are run.
const BASIC_CABI = 'https://github.com/WebAssembly/tool-conventions/blob/main/BasicCABI.md';
const LLVM_NM = 'https://llvm.org/docs/CommandGuide/llvm-nm.html';
const GCC_STANDARDS = 'https://gcc.gnu.org/onlinedocs/gcc/Standards.html';
E.push({
  concept: 'c-abi-ffi',
  lesson: {
    mentalModel:
      'An API is what source code sees; an ABI is what compiled code agrees on: type sizes, struct layout, how arguments and results are passed, which registers a callee may clobber, stack alignment and varargs. Each platform has its own (System V AMD64, Win64, AAPCS64, the WebAssembly Basic C ABI), and changing a public struct breaks binaries with no compile error. Object files carry a symbol table and relocations, and the linker resolves each undefined name to one definition (nm shows U for undefined). A plain inline definition needs an external definition somewhere; static inline does not. Other languages call a plain C API, so keep it simple and free memory with the library that allocated it. Freestanding builds have no libc but still need memcpy.',
    snippet: R`
#include <stddef.h>
#include <stdio.h>

struct Pair { char tag; long long value; };

int main(void) {
  printf("%zu %zu\n", offsetof(struct Pair, value), sizeof(struct Pair));
  return 0;
}`,
    gotcha: 'An ABI mismatch gives no compile error: a program built against an old header and a library built against a new one disagree about sizes and offsets, and read the wrong bytes. Keep public structs opaque, version your API, and rebuild everything that includes a changed header. The numbers in this lesson are the WebAssembly runner\'s; Linux, macOS and Windows differ.',
    sources: [
      cpp('language/inline', 'Inline functions: inline definitions and the external definition'),
      ref('WebAssembly Basic C ABI', BASIC_CABI),
      ref('GCC manual: standards and freestanding implementations', GCC_STANDARDS),
      ref('LLVM: llvm-nm, symbol type letters', LLVM_NM),
    ],
    steps: [
      reasoned(
        'A library adds a field z to the end of struct Point { int x, y; } in a new version, but a program built against the old header keeps using the new library. What happens?',
        ['It keeps working, because the old fields are still where they were', 'It may break silently: the size and layout of the struct changed', 'The linker refuses to link the program'],
        1,
        'The struct is part of the ABI. The old program allocates 8 bytes per Point, while the new library reads and writes 12, so it can overwrite its neighbours, and nothing complains because the compiler never saw both versions together. This is why public structs are often opaque.',
        'An ABI fixes struct size and layout; a changed public struct breaks binary compatibility (BasicCABI: structures assume the alignment of their most strictly aligned component and place members at the lowest suitable offset).',
      ),
      explain(
        'What an ABI fixes',
        'An API is what source code sees: names, types, headers. An ABI is what compiled code agrees on: the size and alignment of every type, the layout of structs, how arguments and results are passed, which registers a function may overwrite, stack alignment, and how variadic calls work. Each platform has one: System V AMD64 on Linux and macOS, Win64, AAPCS64 on ARM, and the WebAssembly Basic C ABI, which uses 32-bit int, long and pointers (ILP32). Change a struct in a public header and old binaries break without any error. On this target the program prints `4 4 4 8`.',
        R`
#include <stdio.h>

int main(void) {
  printf("%zu %zu %zu %zu\n", sizeof(int), sizeof(long), sizeof(void *), sizeof(long long));
  return 0;
}`,
        '4 4 4 8',
      ),
      explain(
        'Calling conventions',
        'A calling convention says where the caller puts the arguments and where the callee leaves the result: in registers, on the stack, or through a hidden pointer. Some registers belong to the caller (the callee may overwrite them) and some to the callee (it must restore them). In the WebAssembly Basic C ABI a struct holding just one scalar is passed like that scalar; any other struct is passed indirectly, as the address of a copy the caller makes. The stack stays aligned at calls, and a variadic call has its own rule for the extra arguments. If caller and callee disagree, for example through a wrong prototype, the failure is silent.',
      ),
      explain(
        'The linker model',
        'The compiler writes an object file: machine code, a symbol table (the names it defines and those it needs) and relocations (places to fix once addresses are known). The linker joins the objects, resolves each needed name to one definition, and patches the addresses. Two ordinary (strong) definitions of a name clash; a weak definition gives way to a strong one. A static library (.a) supplies only the objects that satisfy a name still undefined when the linker reaches it, so order matters. Dynamic libraries are resolved when the program loads. nm lists the symbols of an object file: U marks a name that is undefined there, T code, D data.',
      ),
      explain(
        'inline, static inline, noreturn and restrict',
        'In C99 and later, an inline definition in a file does not by itself make a function other files can link to: if a call is not inlined, the linker needs exactly one external definition, either an ordinary definition or an extern declaration of the same function in one file. static inline avoids the question, one private copy per file. _Noreturn (C23: [[noreturn]]) marks a function that never returns, and restrict promises that two pointers do not overlap (undefined if broken), which lets the compiler vectorise. Here the extern declaration supplies the external definition, and the program prints `42`.',
        R`
#include <stdio.h>

inline int twice(int x) { return 2 * x; }
extern int twice(int x);

int main(void) {
  printf("%d\n", twice(21));
  return 0;
}`,
        '42',
      ),
      explain(
        'Exposing a C API to other languages',
        'Other languages call C through a plain interface, so expose plain structs or opaque handles, error codes, and no exceptions or longjmp across the boundary. A header that C++ will read wraps its declarations in extern "C" { } (inside #ifdef __cplusplus) so the names are not mangled. Memory must be freed by the code that allocated it: offer a release function instead of asking the caller to use free. In clang for WebAssembly, __attribute__((export_name("add"))) names the export that a host can call; the program also runs as normal C and prints `42`.',
        R`
#include <stdio.h>

__attribute__((export_name("add")))
int add(int a, int b) { return a + b; }

int main(void) {
  printf("%d\n", add(40, 2));
  return 0;
}`,
        '42',
      ),
      explain(
        'Hosted, freestanding and WebAssembly',
        'A hosted implementation provides the whole C library and starts at main. A freestanding one (-ffreestanding), such as firmware or a kernel, guarantees only a few headers (stddef.h, stdint.h, stdarg.h and similar), no required main and no startup code unless you write it. The compiler can still emit calls to memcpy, memmove, memset and memcmp, so you provide them. Embedded code avoids the heap and uses static buffers. A WebAssembly program is a module with one linear memory, imports from the host for system calls, and exports; its entry point is outside the C ABI (commonly called _start).',
      ),
      watch('Run it. tag takes one byte, and the 8-byte long long must start at a multiple of 8, so value is at offset 8 and the whole struct is 16 bytes: this is layout the ABI fixes for this target. On another platform the numbers may differ, which is why you should never hard-code them in a file format.'),
      gotcha('An ABI mismatch gives no compile error: code built against an old header and a library built against a new one disagree about sizes and offsets, and read the wrong bytes. Keep public structs opaque, version the API, and rebuild everything that includes a changed header. The numbers here belong to the WebAssembly runner; other platforms differ. If you know Java or Python: there is no runtime to check types at a call, only the convention.'),
      recap(
        'An ABI fixes sizes, struct layout, argument passing and register use; changing a public struct silently breaks old binaries.',
        'The linker resolves undefined symbols to one definition each; a plain inline function needs one external definition, static inline does not; nm marks undefined names with U.',
        'Expose a plain C API (opaque handles, error codes, a release function). Freestanding code has no libc but still needs memcpy and friends.',
      ),
    ],
  },
  questions: [
    mcq('a', 1, 'Which of these belongs to a library\'s ABI, and not only to its API?', ['The size and field offsets of a public struct', 'The name of the header file', 'The comments in the header', 'The name of the author'], 0, ['It is something the compiled code of both sides must agree on.'], {
      reasoning: 'An ABI covers what compiled code must agree on: type sizes, struct layout, argument passing (WebAssembly Basic C ABI: aggregates are placed at the lowest suitable offset; a single-scalar struct is passed directly, any other struct indirectly). Names, comments and files matter to source code only.',
    }),
    mcq('b', 2, 'This one-file program defines a plain inline function and calls it. It is built without optimisation. What happens?\n```c\n#include <stdio.h>\n\ninline int twice(int x) { return 2 * x; }\n\nint main(void) {\n  printf("%d\\n", twice(21));\n  return 0;\n}\n```', ['It prints 42, because inline functions are always inlined', 'It fails to compile: inline needs static', 'It links, but the program crashes when it calls twice', 'It fails to link: nothing provides an external definition of twice'], 3, ['Without optimisation the call stays a call, and the linker must find a definition.'], {
      checks: [{ code: R`
#include <stdio.h>

inline int twice(int x) { return 2 * x; }

int main(void) {
  printf("%d\n", twice(21));
  return 0;
}`, error: { line: 0, contains: 'undefined symbol' } }],
    }),
    po('c', 2, 'A static inline function is used in a loop. What does this program print?', R`
#include <stdio.h>

static inline int clamp8(int v) { return v < 0 ? 0 : v > 255 ? 255 : v; }

int main(void) {
  int total = 0;
  for (int i = -1; i < 3; i++) total += clamp8(i * 200);
  printf("%d\n", total);
  return 0;
}`, ['Work out i * 200 for each i, then clamp it to the range 0 to 255.']),
    mcq('d', 3, 'The output of nm for main.o contains the line U twice. What does the U mean?', ['The symbol is undefined in this file and must be provided by another object or library', 'The symbol is defined here as unused code', 'The symbol is uppercase and therefore global', 'The symbol is a weak definition'], 0, ['The tool lists a letter for the kind of each symbol; one letter means "not here".'], {
      docs: LLVM_NM,
      claim: 'U: Named object is undefined in this file.',
    }),
    sa('e', 3, 'Which two-word construct, written in a header inside #ifdef __cplusplus, stops a C++ compiler from mangling the names of C declarations? Write it with its quotation marks.', ['extern "C"', "extern 'C'", 'extern C'], 'text', ['It is written before the C declarations, inside braces.'], {
      reasoning: 'extern "C" gives the enclosed declarations C language linkage, so a C++ compiler does not mangle the names (cppreference language linkage; the usual C header guard pattern). The lesson shows where it goes.',
    }),
    mcq('f', 4, 'A C library function returns a string it allocated with malloc to a program written in another language. Who should free it, and how?', ['The caller, with free from its own runtime', 'Nobody: the operating system reclaims it at once', 'The caller, by calling the library\'s own release function', 'The garbage collector of the other language'], 2, ['Two runtimes may use two different allocators.'], {
      reasoning: 'Memory must be released by the allocator that produced it: the library and the host may link different C runtimes (a different malloc, or a Windows CRT per DLL), so the library offers its own release function (lesson: exposing a C API; allocator interface in c-allocators).',
    }),
    sa('g', 4, 'Even when a program is built freestanding, with no C library, the compiler may generate calls to a handful of functions that the program must provide. Name the one it uses to copy a large struct.', ['memcpy'], 'text', ['The list is memmove, memset, memcmp and one more.'], {
      docs: GCC_STANDARDS,
      claim: 'GCC requires the freestanding environment provide memcpy, memmove, memset and memcmp.',
    }),
    mcq('h', 4, 'A function takes `struct A { int x; }` and another takes `struct B { int x, y; }`, both by value, in the WebAssembly Basic C ABI. How are they passed?', ['Both directly, like an int', 'A like an int; B indirectly, as a pointer to a copy the caller makes', 'Both indirectly', 'A indirectly; B directly as two ints'], 1, ['The ABI table has a row for a struct that holds a single scalar.'], {
      docs: BASIC_CABI,
      claim: 'In the WebAssembly Basic C ABI, a singleton struct or union (one that recursively contains just a single scalar) is passed directly, and any other struct or union is passed indirectly.',
    }),
  ],
});

// ------------------------------------------------------------ c23
// The one concept that pins -std=c23 (first line `// std=c23` in every example). Probed on this runner: nullptr, bool, constexpr, typeof,
// auto, _BitInt, attributes, {}, 0b and ', unreachable(), strdup and <stdckdint.h> work; <stdbit.h>, memset_explicit and printf %b do
// not; #embed compiles but finds no file.
const N3220 = 'https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf';
E.push({
  concept: 'c23',
  lesson: {
    mentalModel:
      'C23 (ISO/IEC 9899:2024) is selected here with a first line // std=c23. It adds nullptr and bool/true/false as keywords, constexpr objects, typeof and auto, binary literals and digit separators, an empty initialiser {}, f() meaning f(void), enums with a fixed underlying type, _BitInt(N) (exempt from integer promotion), attributes such as [[nodiscard]] and [[fallthrough]], unreachable(), #embed and <stdckdint.h>, and it fixes two\'s complement for signed integers. Library additions such as <stdbit.h>, memset_explicit and printf %b are standard but missing from this runner\'s libc.',
    snippet: R`
// std=c23
#include <stdio.h>

int main(void) {
  const char *name = nullptr;
  bool missing = name == nullptr;
  printf("%d\n", missing);
  return 0;
}`,
    gotcha: 'This course runs C17 by default because most code you will read is C99 to C17; use C23 features only when your compiler and your readers support them. You can test with __STDC_VERSION__ >= 202311L. The C23 library is only as new as your libc: here <stdbit.h>, memset_explicit and printf("%b") are missing even though the compiler is in C23 mode, so check each before relying on it.',
    sources: [
      ref('N3220 (C23 working draft): 6.2.6.2 two\'s complement, 6.3.1.1 promotions, 7.20 checked integer arithmetic', N3220),
      cpp('language/constexpr', 'constexpr objects (C23)'),
      cpp('preprocessor/embed', '#embed (C23)'),
      cpp('header/stdckdint', '<stdckdint.h> checked arithmetic (C23)'),
    ],
    steps: [
      guess(
        'In C23 the keyword auto can deduce the type of an object from its initialiser. What does this print?',
        R`
// std=c23
#include <stdio.h>

int main(void) {
  auto x = 3.5;
  auto y = 2;
  printf("%zu %zu\n", sizeof x, sizeof y);
  return 0;
}`,
        ['8 4', '4 4', '8 8'],
        0,
        'The literal 3.5 is a double, which is 8 bytes, and 2 is an int, which is 4 bytes on this runner. auto copies the type of the initialiser, exactly as typeof would. It works only for objects with an initialiser, not for function parameters or return types.',
        '8 4',
      ),
      explain(
        'nullptr, bool, {} and ()',
        'C23 makes nullptr a null pointer constant with its own type (it cannot be mistaken for the integer 0), and bool, true and false keywords (no <stdbool.h>). An empty initialiser {} zero-fills any object, where C17 needed {0}. A declaration f() now means f(void), a function with no parameters, as in C++; in C17 it meant unspecified arguments. With -std=c23 the program prints `1 1 0`.',
        R`
// std=c23
#include <stdio.h>

static int zero() { return 0; }

int main(void) {
  bool ok = true;
  int *p = nullptr;
  int zeros[4] = {};
  printf("%d %d %d\n", ok, p == nullptr, zeros[3] + zero());
  return 0;
}`,
        '1 1 0',
      ),
      explain(
        'constexpr, typeof, auto and literals',
        'A constexpr object is a true constant: its initialiser is checked at compile time and the name can be used where C needs a constant expression, such as an array size (a const int is not a constant expression in C). typeof(expr) names the type of an expression, auto copies it from an initialiser. 0b1010 is a binary literal and the apostrophe in 1\'000\'000 is a digit separator. The program prints `4 8 1000000 10`.',
        R`
// std=c23
#include <stdio.h>

constexpr int N = 4;

int main(void) {
  int grid[N];
  typeof(N) twice = N * 2;
  auto big = 1'000'000;
  int mask = 0b1010;
  printf("%zu %d %d %d\n", sizeof grid / sizeof grid[0], twice, big, mask);
  return 0;
}`,
        '4 8 1000000 10',
      ),
      explain(
        'Attributes and unreachable',
        'Attributes are written [[name]] and are portable hints. [[nodiscard]] makes the compiler warn when a result is ignored; [[maybe_unused]] silences an unused-name warning; [[deprecated("why")]] warns on use; [[fallthrough]] says a missing break is deliberate; [[noreturn]] replaces _Noreturn. unreachable() from <stddef.h> tells the optimiser a point can never be reached, and reaching it is undefined. The program prints `2 1`.',
        R`
// std=c23
#include <stdio.h>

[[nodiscard]] static int next(int x) { return x + 1; }

static int pick(int n) {
  switch (n) {
    case 0: [[fallthrough]];
    case 1: return 1;
    default: return 2;
  }
}

int main(void) {
  int a = next(1);
  printf("%d %d\n", a, pick(0));
  return 0;
}`,
        '2 1',
      ),
      explain(
        '_BitInt, fixed enum types and two\'s complement',
        '_BitInt(N) is an integer with exactly N bits, and unlike char or short it is not promoted to int, so arithmetic stays at its width: unsigned _BitInt(4) holds 0 to 15 and 15 + 1 wraps to 0, while two unsigned chars are added as ints (255 + 1 is 256). An enum may name its underlying type, enum Small : unsigned char, which fixes its size. C23 also requires signed integers to be two\'s complement. The program prints `0 256 1`.',
        R`
// std=c23
#include <stdio.h>

enum Small : unsigned char { A, B };

int main(void) {
  unsigned _BitInt(4) a = 15, b = 1;
  unsigned char c = 255, d = 1;
  printf("%d %d %zu\n", (int)(a + b), c + d, sizeof(enum Small));
  return 0;
}`,
        '0 256 1',
      ),
      explain(
        '<stdckdint.h> and the C23 library',
        '<stdckdint.h> gives ckd_add, ckd_sub and ckd_mul: each stores the result, wrapped to the width of the destination, in *result and returns true if the real result did not fit. That replaces the hand-written tests of Chapter 3. strdup is now standard too. Also in C23 but absent from this runner\'s libc: <stdbit.h>, memset_explicit and the printf conversion %b. The program prints `1 0 42`.',
        R`
// std=c23
#include <stdckdint.h>
#include <stdio.h>

int main(void) {
  int r;
  bool bad = ckd_add(&r, 2147483647, 1);
  bool ok = ckd_mul(&r, 6, 7);
  printf("%d %d %d\n", bad, ok, r);
  return 0;
}`,
        '1 0 42',
      ),
      explain(
        '#embed, feature tests and what to use',
        '#embed "file" expands to the bytes of a file as a list of integer constants, so a binary can be placed in an array at build time: unsigned char data[] = { #embed "logo.bin" };. It needs a real file in the build, so it cannot run in this runner. #elifdef and #elifndef shorten #if chains, and __STDC_VERSION__ >= 202311L tells C23 from earlier standards. Use C23 where your compiler supports it and your readers know it; in older code you will see {0}, NULL and stdbool.h. The program prints `c23`.',
        R`
// std=c23
#include <stdio.h>

#if __STDC_VERSION__ >= 202311L
#define STD "c23"
#elifdef __STDC_VERSION__
#define STD "older"
#else
#define STD "c89"
#endif

int main(void) {
  printf("%s\n", STD);
  return 0;
}`,
        'c23',
      ),
      watch('Run it. name is nullptr, so missing is true and it prints 1. The type of nullptr is its own type, nullptr_t, which converts to any pointer but never to an integer, so int n = nullptr; does not compile, where int n = NULL; could.'),
      gotcha('This course runs C17 by default because most code you will read is C99 to C17: use C23 features only when your compiler and your readers support them, and test with __STDC_VERSION__ >= 202311L. The C23 library is only as new as the libc: here <stdbit.h>, memset_explicit and printf("%b") are missing even in C23 mode, so check each before relying on it.'),
      recap(
        'C23 adds the keywords nullptr, bool, true and false, constexpr objects, typeof and auto, {} initialisers, f() meaning f(void), 0b literals and digit separators, and fixes two\'s complement.',
        '_BitInt(N) has exactly N bits and is not promoted; enums can name their underlying type; attributes such as [[nodiscard]] and [[fallthrough]] are portable; unreachable() promises a point is never reached.',
        '<stdckdint.h> replaces hand-written overflow tests; #embed needs a real file; library additions depend on your libc, so check each one.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'Four C23 features appear in a few lines. What does this program print?', R`
// std=c23
#include <stdio.h>

int main(void) {
  int *p = nullptr;
  bool flag = 5;
  int v[3] = {};
  printf("%d %d %d\n", p == nullptr, flag, v[2]);
  return 0;
}`, ['Converting any non-zero value to bool gives true, which prints as 1.']),
    po('b', 2, 'A constexpr constant sizes an array, and the other values are deduced. What does this program print?', R`
// std=c23
#include <stdio.h>

constexpr int W = 3;

int main(void) {
  int cells[W * 2];
  typeof(cells[0]) first = 7;
  auto n = sizeof cells / sizeof cells[0];
  printf("%zu %d\n", n, first);
  return 0;
}`, ['The array has W * 2 elements.']),
    po('c', 3, 'The same sum is computed in a bit-precise type and in an ordinary one. What does this program print?', R`
// std=c23
#include <stdio.h>

int main(void) {
  unsigned _BitInt(3) x = 7, y = 2;
  unsigned char p = 7, q = 2;
  printf("%d %d\n", (int)(x + y), p + q);
  return 0;
}`, ['A 3-bit unsigned type holds 0 to 7, and is not promoted to int before the addition.']),
    mcq('d', 3, 'Under -std=c23, what does the declaration int f(); mean?', ['A function with unspecified arguments, as in C17', 'A variadic function', 'A function that takes no parameters, the same as int f(void)', 'It is no longer allowed'], 2, ['In C23, calling it with an argument is an error.'], {
      checks: [{ code: R`
// std=c23
int f();

int main(void) {
  return f(1);
}`, error: { line: 5, contains: 'too many arguments' } }],
    }),
    fix('e', 3, 'The product 20 * 20 does not fit in an unsigned char, so the program should print overflow, but it prints fits. Which line has the bug? Repair it.', R`
// std=c23
#include <stdckdint.h>
#include <stdio.h>

int main(void) {
  unsigned char r;
  if (!ckd_mul(&r, 20, 20)) puts("overflow");
  else puts("fits");
  return 0;
}`, [8], { line: 8, text: '  if (ckd_mul(&r, 20, 20)) puts("overflow");' }, 'overflow', ['What does ckd_mul return when the result does not fit?']),
    mcq('f', 4, 'What does #embed "logo.bin" do in C23?', ['It includes the file as C source, like #include', 'It loads the file when the program starts', 'It links the file as a library', 'It expands to the bytes of the file as a list of integer constants, at translation time'], 3, ['The usual use is inside the braces of an array initialiser.'], {
      checks: [{ code: R`
// std=c23
#include <stdio.h>

int main(void) {
  static const unsigned char data[] = {
#embed "logo.bin"
  };
  printf("%zu\n", sizeof data);
  return 0;
}`, error: { line: 6, contains: 'file not found' } },
      { engine: 'docs', docs: 'https://en.cppreference.com/w/c/preprocessor/embed', claim: 'replaces the directive by a comma separated list of integers corresponding to the data of the resource.' }],
    }),
    sa('g', 4, 'When the real sum does not fit in *result, what value does ckd_add return: true or false?', ['true', '1'], 'text', ['The return value says whether the operation overflowed.'], {
      checks: [{ code: R`
// std=c23
#include <stdckdint.h>
#include <stdio.h>

int main(void) {
  unsigned char r;
  puts(ckd_add(&r, 200, 100) ? "true" : "false");
  return 0;
}`, output: 'true' }],
    }),
  ],
});
