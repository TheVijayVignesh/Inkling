// C Chapter 2 · Heap and ownership (WP-C-23). Lessons (steps and sources) live in each entry's `lesson`, so this chapter is one file.
// predict_output keys are filled by the build from a real WASM run (src/keys.json). No check prints an address; every undefined
// behaviour (double free, use after free, overflow) is named in prose and argued from the standard, never run. Leaks are shown
// with a counting wrapper written in the example, because the runner has no leak report.
import { po, mcq, sa, fix, guess, reasoned, explain, explainErr, watch, gotcha, recap, cpp, ref } from '../lib.mjs';

// R`...` keeps backslashes (C escapes such as \n) and drops the first and last newline: C source without JS escaping.
const R = (s, ...v) => String.raw(s, ...v).replace(/^\n|\n$/g, '');
const E = [];
export default E;

// ------------------------------------------------------------ c-malloc
E.push({
  concept: 'c-malloc',
  lesson: {
    mentalModel:
      'malloc(n) asks the C library for n bytes that stay yours until you pass the same pointer to free. It returns NULL on failure, so check it. Write p = malloc(n * sizeof *p) so the size follows the pointer type. calloc(n, size) zeroes the bytes and takes the two factors separately so it can refuse a product that wraps. realloc may move the block, so use only the pointer it returns, and keep the old one until it succeeds.',
    snippet: R`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
  const char *src = "heap";
  char *copy = malloc(strlen(src) + 1);
  if (copy == NULL) return 1;
  memcpy(copy, src, strlen(src) + 1);
  copy[0] = 'H';
  printf("%s %s\n", src, copy);
  free(copy);
  return 0;
}`,
    gotcha: 'Every allocation is a promise to free it exactly once. The three classic slips are p = realloc(p, n) (leaks on failure), malloc(n) without the element size, and using a pointer after free or realloc.',
    sources: [
      cpp('memory/malloc', 'malloc'),
      cpp('memory/realloc', 'realloc'),
      cpp('memory/aligned_alloc', 'aligned_alloc'),
      ref('SEI CERT MEM07-C: calloc arguments must not wrap', 'https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/recommendations/memory-management-mem/mem07-c'),
    ],
    steps: [
      guess(
        'The first line asks for room for three ints. What does this print?',
        R`
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  int *p = malloc(3 * sizeof *p);
  if (p == NULL) return 1;
  for (int i = 0; i < 3; i++) p[i] = i * i;
  printf("%d %d %d\n", p[0], p[1], p[2]);
  free(p);
  return 0;
}`,
        ['0 1 4', '0 1 2', 'Whatever bytes were in memory'],
        0,
        'malloc hands you bytes you can use like an array: p[i] works because p points at the first of three ints. The program wrote each element before reading it, so it prints the squares.',
        '0 1 4',
      ),
      explain(
        'Asking for memory with malloc',
        'Local variables vanish when their function returns. For memory that must outlive the function, ask the library: malloc(n) reserves n bytes and returns a `void *` to them (C converts it to any object pointer without a cast), or NULL if it cannot. Its lifetime, called allocated storage, lasts until you call free on that pointer. Write the size as n * sizeof *p: sizeof *p is the size of whatever p points at, so changing p’s type keeps the request right. Always test for NULL. The function below returns heap memory to its caller, which then owns it; the program prints `4 9`. If you know Python or Java: nothing frees this for you, there is no garbage collector.',
        R`
#include <stdio.h>
#include <stdlib.h>

int *squares(size_t n) {
  int *p = malloc(n * sizeof *p);
  if (p == NULL) return NULL;
  for (size_t i = 0; i < n; i++) p[i] = (int)(i * i);
  return p;
}

int main(void) {
  int *s = squares(4);
  if (s == NULL) return 1;
  printf("%d %d\n", s[2], s[3]);
  free(s);
  return 0;
}`,
        '4 9',
      ),
      explain(
        'calloc, free and free(NULL)',
        'malloc leaves the bytes as they were: reading them before writing is a bug. calloc(n, size) asks for n elements of size bytes and sets every byte to zero. Integers become 0 (pointers and doubles too on every common platform, though the standard does not promise it). free(p) gives the block back; p still holds the old address, and using it afterwards is undefined. free(NULL) does nothing, so setting p = NULL after free makes a second free harmless. Freeing a pointer that did not come from an allocation function is undefined. The program prints `sum 0` then `done`.',
        R`
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  int *z = calloc(4, sizeof *z);
  if (z == NULL) return 1;
  int sum = 0;
  for (int i = 0; i < 4; i++) sum += z[i];
  printf("sum %d\n", sum);
  free(z);
  z = NULL;
  free(z);
  printf("done\n");
  return 0;
}`,
        'sum 0\ndone',
      ),
      explain(
        'realloc and the temporary pointer',
        'realloc(p, size) resizes a block, keeping the old contents up to the smaller size. The library may extend it in place or allocate a new block, copy, and free the old one, so after success the old pointer is invalid even if the address did not change; use only the returned one. If realloc fails it returns NULL and leaves the old block untouched. So p = realloc(p, n) overwrites your only pointer with NULL and leaks the block. Assign to a temporary, test it, then copy it back. The program prints `1 3 60`.',
        R`
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  int *a = malloc(3 * sizeof *a);
  if (a == NULL) return 1;
  for (int i = 0; i < 3; i++) a[i] = i + 1;
  int *t = realloc(a, 6 * sizeof *a);
  if (t == NULL) {
    free(a);
    return 1;
  }
  a = t;
  for (int i = 3; i < 6; i++) a[i] = (i + 1) * 10;
  printf("%d %d %d\n", a[0], a[2], a[5]);
  free(a);
  return 0;
}`,
        '1 3 60',
      ),
      explain(
        'Sizes that wrap, and size zero',
        'Sizes are size_t, an unsigned type, and unsigned arithmetic wraps around. If n is huge, n * 4 wraps to a small number and malloc succeeds with a block far too small for n elements. calloc gets n and the size separately, so a decent library notices that the product does not fit and returns NULL; alternatively test n > SIZE_MAX / size (SIZE_MAX is the largest size_t) yourself. The program prints that the product wraps to 4, then that calloc says NULL. malloc(0) may return NULL or a unique pointer you must not dereference but should still free, and realloc(p, 0) is not portable (undefined since C23), so avoid both.',
        R`
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  size_t n = SIZE_MAX / 4 + 2;
  size_t bytes = n * 4;
  printf("n * 4 wraps to %zu\n", bytes);
  int *p = calloc(n, 4);
  printf("calloc says %s\n", p == NULL ? "NULL" : "ok");
  free(p);
  return 0;
}`,
        'n * 4 wraps to 4\ncalloc says NULL',
      ),
      explain(
        'Failure, and alignment on request',
        'malloc fails when memory runs out (this runner caps memory at 64 MiB). A function that allocates should not ignore that: free what it already holds and report failure to its caller, by returning NULL or an error code. Memory from malloc is aligned for any ordinary type. For stricter alignment, such as a 64-byte cache line, call aligned_alloc(alignment, size); the size must be a multiple of the alignment, and the standard lets a request that breaks the rule fail with NULL; this runner’s library accepts it, so never rely on either. The program prints `aligned`.',
        R`
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  void *p = aligned_alloc(64, 128);
  if (p == NULL) return 1;
  if ((uintptr_t)p % 64 == 0) printf("aligned\n");
  free(p);
  return 0;
}`,
        'aligned',
      ),
      watch('Run it. The string "heap" has four letters, so the copy needs five bytes: four letters and the terminating zero. Check that the original and the copy print differently, because the copy has its own bytes.'),
      gotcha('The size is the thing people get wrong: malloc(n) gives n bytes, not n elements, so write n * sizeof *p. If you know Python or Java, remember that assigning a pointer copies an address, not the memory it points at, and that no allocation cleans itself up.'),
      recap(
        'p = malloc(n * sizeof *p), test for NULL, and free exactly once; free(NULL) is harmless. calloc zeroes and checks the multiplication.',
        'realloc may move the block: use only its return value, via a temporary, and keep the old pointer until it succeeds.',
        'A size that wraps gives a block too small. malloc(0) and realloc(p, 0) are not portable; aligned_alloc needs a size that is a multiple of the alignment.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'calloc hands out zeroed memory. What does this program print?', R`
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  int *p = calloc(5, sizeof *p);
  if (p == NULL) return 1;
  p[1] = 7;
  p[3] = 2;
  int sum = 0;
  for (int i = 0; i < 5; i++) sum += p[i];
  printf("%d\n", sum);
  free(p);
  return 0;
}`, ['The three elements you did not write are zero.']),
    po('b', 2, 'An array of two is grown to four. What does this program print?', R`
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  int *v = malloc(2 * sizeof *v);
  if (v == NULL) return 1;
  v[0] = 5;
  v[1] = 6;
  int *t = realloc(v, 4 * sizeof *v);
  if (t == NULL) {
    free(v);
    return 1;
  }
  v = t;
  v[2] = 7;
  v[3] = 8;
  printf("%d %d %d\n", v[0], v[1], v[2] + v[3]);
  free(v);
  return 0;
}`, ['realloc keeps the old contents.']),
    mcq('c', 2, 'What does `free(NULL)` do?', ['It crashes the program', 'It does nothing', 'It frees every allocated block', 'It returns an error code'], 1, ['The standard singles out the null pointer as a harmless argument.'], {
      checks: [{ code: R`
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  free(NULL);
  printf("ok\n");
  return 0;
}`, output: 'ok' }],
    }),
    mcq('d', 3, 'The call `t = realloc(p, newsize)` returns NULL because memory ran out. What is true of the block p points to?', ['It has been freed', 'It has been shrunk to zero bytes', 'It is untouched and you still own it', 'It was freed and a new empty block was made'], 2, ['The failed call changes nothing it did not finish.'], {
      checks: [{ code: R`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
  char *p = malloc(4);
  if (p == NULL) return 1;
  strcpy(p, "abc");
  char *t = realloc(p, (size_t)-1);
  printf("%d %s\n", t == NULL, p);
  free(p);
  return 0;
}`, output: '1 abc' }],
      reasoning: 'cppreference realloc: on failure it returns a null pointer and the original pointer remains valid and may need to be freed.',
    }),
    fix('e', 3, 'This program should print 10, the sum of the copied array, but it prints 1. Which line has the bug? Repair it.', R`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
  int src[4] = {1, 2, 3, 4};
  int *dst = calloc(4, sizeof *dst);
  if (dst == NULL) return 1;
  memcpy(dst, src, 4);
  printf("%d\n", dst[0] + dst[1] + dst[2] + dst[3]);
  free(dst);
  return 0;
}`, [9], { line: 9, text: '  memcpy(dst, src, 4 * sizeof *dst);' }, '10', ['memcpy counts bytes, and each int is more than one byte.']),
    sa('f', 4, 'On a machine where size_t has 32 bits, `n` is 0x40000003 (1073741827). How many bytes does `malloc(n * 4)` actually request? Answer with a number.', ['12'], 'number', ['Unsigned arithmetic wraps modulo 2 to the 32nd power; 0x40000003 times 4 is 0x10000000C.'], {
      checks: [{ code: R`
#include <stdint.h>
#include <stdio.h>

int main(void) {
  uint32_t n = 0x40000003u;
  uint32_t bytes = n * 4u;
  printf("%u\n", (unsigned)bytes);
  return 0;
}`, output: '12' }],
    }),
    mcq('g', 4, 'n comes from a file and may be enormous. Which request notices a count whose total size does not fit in size_t?', ['malloc(n * sizeof *p)', 'malloc(sizeof *p * n)', 'realloc(NULL, n * sizeof *p)', 'calloc(n, sizeof *p)'], 3, ['Only one of these keeps n and the size apart until the library has multiplied them.'], {
      checks: [{ code: R`
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  size_t n = SIZE_MAX / 8 + 2;
  void *a = calloc(n, 8);
  printf("%d\n", a == NULL);
  free(a);
  return 0;
}`, output: '1' }],
      reasoning: 'The other three multiply before the library sees the sizes, so a wrapped product is requested silently (CERT MEM07-C). The calloc overflow check is expected of the library rather than mandated by the standard text, and the check run shows it on this runner.',
    }),
    mcq('h', 4, 'A program calls `malloc(0)`. Which statement is true under the C standard?', ['It always returns NULL', 'It may return NULL or a unique pointer; either way the result must not be dereferenced', 'It returns a pointer to one usable byte', 'It is undefined behaviour'], 1, ['The standard leaves the choice to the implementation.'], {
      reasoning: 'cppreference malloc: the behaviour of malloc(0) is implementation-defined; it may return a null pointer or a non-null pointer that should not be dereferenced but should be passed to free. So a NULL result alone does not prove failure when the size was zero.',
    }),
  ],
});

// ------------------------------------------------------------ c-ownership
E.push({
  concept: 'c-ownership',
  lesson: {
    mentalModel:
      'Every heap block has exactly one owner: the code responsible for freeing it. C does not track this, so it is a convention that the API states in its comments. Constructors and destructors come in pairs (x_new/x_free, x_init/x_destroy), a function that returns a pointer into someone else’s object returns a borrowed pointer that dies with its owner, and a container that keeps a string keeps its own copy. A pointer into a buffer dies when realloc moves it.',
    snippet: R`
#include <stdio.h>
#include <stdlib.h>

struct counter { int n; };

struct counter *counter_new(void) {
  return calloc(1, sizeof(struct counter));
}

void counter_free(struct counter *c) {
  free(c);
}

int main(void) {
  struct counter *c = counter_new();
  if (c == NULL) return 1;
  c->n += 3;
  printf("%d\n", c->n);
  counter_free(c);
  return 0;
}`,
    gotcha: 'The compiler cannot tell an owner from a borrower: both are plain pointers. If a pointer’s comment does not say who frees it, you have to read the code, so write the rule down where the function is declared.',
    sources: [
      cpp('memory/free', 'free'),
      cpp('memory/malloc', 'malloc'),
      ref('SEI CERT MEM00-C: allocate and free memory in the same module, at the same level of abstraction', 'https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/recommendations/memory-management-mem/mem00-c'),
    ],
    steps: [
      guess(
        'A struct is created by one function and released by another. What does this print?',
        R`
#include <stdio.h>
#include <stdlib.h>

struct tally { int hits; };

struct tally *tally_new(void) { return calloc(1, sizeof(struct tally)); }

void tally_free(struct tally *t) { free(t); }

int main(void) {
  struct tally *t = tally_new();
  if (t == NULL) return 1;
  t->hits += 2;
  t->hits *= 5;
  printf("%d\n", t->hits);
  tally_free(t);
  return 0;
}`,
        ['0', '10', '2'],
        1,
        'calloc zeroed the counter, so it starts at 0, becomes 2, then 10. Notice who does what: tally_new allocates, main uses it, tally_free releases it. That pairing is the whole idea of this lesson.',
        '10',
      ),
      explain(
        'The owner frees',
        'The owner of a heap block is the code responsible for freeing it. C does not track owners; it is a convention you keep in comments and function names. Java, Python and JavaScript have a garbage collector, C++ and Rust free at the end of a scope. In C you write the free yourself. A function that hands back new memory transfers ownership to its caller, so say so above it. Here join returns a new string and its comment says the caller owns it; main frees it. The program prints `owner`.',
        R`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Returns a new string. The caller owns it and must free it. */
char *join(const char *a, const char *b) {
  size_t la = strlen(a), lb = strlen(b);
  char *s = malloc(la + lb + 1);
  if (s == NULL) return NULL;
  memcpy(s, a, la);
  memcpy(s + la, b, lb + 1);
  return s;
}
int main(void) {
  char *s = join("own", "er");
  if (s == NULL) return 1;
  printf("%s\n", s);
  free(s);
  return 0;
}`,
        'owner',
      ),
      explain(
        'new and free, init and destroy',
        'Name the two ends of a lifetime as a pair. x_new allocates an object and x_free releases it, including everything the object owns, and x_free accepts NULL like free does. When the caller supplies the struct itself (perhaps on the stack), use x_init and x_destroy: the struct is the caller’s, but the memory it points to belongs to the struct, so destroy frees that. Both functions below are called once each by main, which prints `Ada`.',
        R`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct person { char *name; };
int person_init(struct person *p, const char *name) {
  p->name = malloc(strlen(name) + 1);
  if (p->name == NULL) return -1;
  strcpy(p->name, name);
  return 0;
}
void person_destroy(struct person *p) { free(p->name); }

int main(void) {
  struct person p;
  if (person_init(&p, "Ada") != 0) return 1;
  printf("%s\n", p.name);
  person_destroy(&p);
  return 0;
}`,
        'Ada',
      ),
      explain(
        'Owning a copy, borrowing a view',
        'A container that stores a string should store its own copy: if it kept the caller’s pointer, the caller could change or free the text underneath it. The names struct below copies in add and frees every copy at the end, so it owns them. The caller’s tmp stays the caller’s, which is why changing it later does not change the stored copy: the program prints `ada Xda`. The opposite is a borrowed pointer, such as a function that returns a pointer into an object. It is valid only while that object lives and is not changed, so copy it if you need it longer. A const parameter promises that the function only borrows.',
        R`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
struct names { char *item[4]; int n; };
int add(struct names *s, const char *text) {
  char *copy = malloc(strlen(text) + 1);
  if (copy == NULL) return -1;
  strcpy(copy, text);
  s->item[s->n++] = copy;
  return 0;
}
int main(void) {
  struct names s = {0};
  char tmp[] = "ada";
  add(&s, tmp);
  tmp[0] = 'X';
  printf("%s %s\n", s.item[0], tmp);
  for (int i = 0; i < s.n; i++) free(s.item[i]);
  return 0;
}`,
        'ada Xda',
      ),
      explain(
        'Pointers die when a block moves',
        'A pointer into a buffer is a borrowed view of it. If the owner calls realloc, the block may move, and every pointer into the old block is then invalid, even when the library happened to keep the address. Use an index, which stays meaningful, and form the pointer again when you need it. The program keeps `pos`, grows the array, and then reads through the new pointer; it prints `2`. In the same way a pointer into a freed object is dangling; nothing tells you, so the discipline has to be yours.',
        R`
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  int *a = malloc(2 * sizeof *a);
  if (a == NULL) return 1;
  a[0] = 1;
  a[1] = 2;
  size_t pos = 1;
  int *t = realloc(a, 1000 * sizeof *a);
  if (t == NULL) {
    free(a);
    return 1;
  }
  a = t;
  printf("%d\n", a[pos]);
  free(a);
  return 0;
}`,
        '2',
      ),
      explain(
        'Opaque types and caller-supplied buffers',
        'A header can declare `struct stack;` without its members. Callers then hold only `struct stack *` and must go through stack_new and stack_free: nobody reaches inside, and there is one allocation policy. Another contract is for the caller to supply the memory. fmt_range writes into the caller’s buffer and returns how many characters it needed, like snprintf, so it never allocates and leaves nothing to free. Document who owns what in the comment above each function in the header. The program prints `3..9`.',
        R`
#include <stdio.h>

/* Writes "lo..hi" into out (at most cap bytes, with a terminator).
   Returns the length it needed. The caller owns out. */
int fmt_range(char *out, size_t cap, int lo, int hi) {
  return snprintf(out, cap, "%d..%d", lo, hi);
}

int main(void) {
  char buf[16];
  int need = fmt_range(buf, sizeof buf, 3, 9);
  if (need >= (int)sizeof buf) return 1;
  printf("%s\n", buf);
  return 0;
}`,
        '3..9',
      ),
      watch('Run it and follow the pair: counter_new allocates, main uses the counter, counter_free releases it. Every allocating call you write should have a matching release that you can point to.'),
      gotcha('In C ownership is not enforced, so the comment above the function is the contract. If you know Java, a pointer parameter is not a reference that the runtime keeps alive; if you know Python, nothing counts references for you.'),
      recap(
        'Each heap block has one owner who frees it once. Write the rule above the function: returns new memory the caller frees, borrows, or takes ownership.',
        'Pair x_new with x_free and x_init with x_destroy; a container stores its own copies and frees them.',
        'Borrowed pointers die with their owner, and every pointer into a block dies when realloc moves it. Prefer indexes, and let callers supply buffers.',
      ),
    ],
  },
  questions: [
    mcq('a', 1, 'A function’s comment says: "Returns a new string; the caller must free it." After the call returns, who owns the string?', ['The function that returned it', 'The caller', 'Nobody, it is freed automatically', 'The C library'], 1, ['The comment names who must free it.'], {
      reasoning: 'Ownership in C is a convention stated by the API, not enforced by the language (lesson example join); the comment hands the block to the caller, who must call free once.',
    }),
    po('b', 2, 'A copy is stored, then the original text is changed. What does this program print?', R`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
  char word[] = "tea";
  char *own = malloc(strlen(word) + 1);
  if (own == NULL) return 1;
  strcpy(own, word);
  word[0] = 'S';
  printf("%s %s\n", own, word);
  free(own);
  return 0;
}`, ['own is a separate block with its own bytes.']),
    mcq('c', 2, 'A function `const char *person_name(const struct person *p)` returns p->name. For how long is the returned pointer valid?', ['Forever, it is a copy', 'Until the end of the statement that called it', 'Only while the person exists and its name is not changed', 'Until the next call to malloc'], 2, ['The result points into the person’s own memory.'], {
      reasoning: 'A pointer returned from inside an object is borrowed: the object owns the bytes, so the pointer stops being valid when the object is freed or its name is replaced (lesson, borrowed views).',
    }),
    fix('d', 3, 'The counters get and put track live blocks, so the program should print 0, but it prints 1. Which line has the bug? Repair it.', R`
#include <stdio.h>
#include <stdlib.h>

static int live = 0;
static void *get(size_t n) { live++; return malloc(n); }
static void put(void *p) { live--; free(p); }
struct box { int *data; };

struct box *box_new(void) {
  struct box *b = get(sizeof *b);
  b->data = get(sizeof *b->data);
  return b;
}

void box_free(struct box *b) { put(b); }

int main(void) {
  box_free(box_new());
  printf("%d\n", live);
  return 0;
}`, [15], { line: 15, text: 'void box_free(struct box *b) { put(b->data); put(b); }' }, '0', ['box_free must release what the box owns before the box.']),
    fix('e', 3, 'A user is renamed twice. The counters should end at 0 live blocks after the last put, but it prints 1. Which line has the bug? Repair it.', R`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static int live = 0;
static void *get(size_t n) { live++; return malloc(n); }
static void put(void *p) { if (p) { live--; free(p); } }
struct user { char *name; };
void rename_to(struct user *u, const char *nm) {
  char *copy = get(strlen(nm) + 1);
  strcpy(copy, nm);
  u->name = copy;
}
int main(void) {
  struct user u = {0};
  rename_to(&u, "ann");
  rename_to(&u, "bo");
  put(u.name);
  printf("%d\n", live);
  return 0;
}`, [11], { line: 11, text: '  put(u->name);\n  u->name = copy;' }, '0', ['The old name is replaced; who releases it?']),
    sa('f', 4, 'A function’s documentation says: "Takes ownership of buf." After calling it, may the caller call free(buf)? Answer yes or no.', ['no', 'No', 'NO', 'no.'], 'text', ['Two owners would free the same block twice.'], {
      reasoning: 'Taking ownership transfers the duty to free; freeing it again in the caller would be a double free, which is undefined (cppreference free: the behaviour is undefined if the memory area has already been deallocated).',
    }),
    mcq('g', 4, 'A library says `config_get` "returns a pointer into the config; do not free it; invalid after config_free". How do you keep the value after calling config_free?', ['Call free on the pointer first', 'Keep the pointer, it stays valid', 'Copy the text into your own allocation before config_free', 'Cast the pointer to non-const'], 2, ['The text belongs to the config, which is about to go away.'], {
      reasoning: 'A borrowed pointer dies with its owner; the only way to keep the contents is to copy them into memory you own (lesson: owning a copy, borrowing a view).',
    }),
  ],
});

// ------------------------------------------------------------ c-dynamic-array
E.push({
  concept: 'c-dynamic-array',
  lesson: {
    mentalModel:
      'A growable array is a struct with a pointer to the items, a length (items in use) and a capacity (slots allocated). When length reaches capacity, push doubles the capacity with realloc through a temporary pointer, so the cost per push averages out to a constant. Deleting from the middle slides the tail down with memmove, counted in bytes. Any pointer into the items becomes stale when a push reallocates, so remember indexes.',
    snippet: R`
#include <stdio.h>
#include <stdlib.h>

struct vec { int *items; size_t len, cap; };

int main(void) {
  struct vec v = {0};
  for (int i = 1; i <= 3; i++) {
    if (v.len == v.cap) {
      v.cap = v.cap ? v.cap * 2 : 2;
      v.items = realloc(v.items, v.cap * sizeof *v.items);
      if (v.items == NULL) return 1;
    }
    v.items[v.len++] = i * 10;
  }
  printf("len %zu cap %zu last %d\n", v.len, v.cap, v.items[v.len - 1]);
  free(v.items);
  return 0;
}`,
    gotcha: 'A pointer taken into the items before a push may be stale after it, even though it still looks fine. Keep indexes between pushes, and take the address again when you need it.',
    sources: [
      cpp('memory/realloc', 'realloc'),
      cpp('string/byte/memmove', 'memmove'),
      cpp('string/byte/memcpy', 'memcpy (regions must not overlap)'),
    ],
    steps: [
      guess(
        'Three values are stored with a length counter and a capacity. What does this print?',
        R`
#include <stdio.h>

int main(void) {
  int items[8];
  size_t len = 0;
  for (int i = 1; i <= 3; i++) items[len++] = i * i;
  items[len++] = 100;
  printf("%zu %d %d\n", len, items[0], items[3]);
  return 0;
}`,
        ['3 1 100', '4 1 100', '4 1 9'],
        1,
        'len counts the items in use and is also the index of the next free slot, so `items[len++] = x` stores and then grows the count. Three squares and then 100 make four items, and items[3] is the 100.',
        '4 1 100',
      ),
      explain(
        'Pointer, length and capacity',
        'A growable array is a struct of three fields: items (a pointer to the heap block), len (how many items are in use) and cap (how many slots the block has). The invariant is len <= cap. To push, check len == cap; if so, grow, then store at items[len] and add one to len. Growing doubles cap, using the temporary-pointer idiom from realloc. This sketch exits if memory runs out; a library would return an error. The program pushes squares and prints `5 8 16`.',
        R`
#include <stdio.h>
#include <stdlib.h>
struct vec { int *items; size_t len, cap; };
void push(struct vec *v, int x) {
  if (v->len == v->cap) {
    size_t cap = v->cap ? v->cap * 2 : 1;
    int *t = realloc(v->items, cap * sizeof *t);
    if (t == NULL) exit(1);
    v->items = t;
    v->cap = cap;
  }
  v->items[v->len++] = x;
}
int main(void) {
  struct vec v = {0};
  for (int i = 0; i < 5; i++) push(&v, i * i);
  printf("%zu %zu %d\n", v.len, v.cap, v.items[4]);
  free(v.items);
  return 0;
}`,
        '5 8 16',
      ),
      explain(
        'Why doubling is cheap',
        'Growing by one slot copies the whole array on every push, so n pushes copy about n squared / 2 items. Doubling copies rarely: the copies add up to less than 2n items in total, so each push costs a constant amount on average. That is called amortised constant time: an occasional expensive push paid for by many cheap ones. The program counts the growth steps for 100 pushes without allocating anything and prints `7 grows, cap 128`.',
        R`
#include <stdio.h>

int main(void) {
  size_t cap = 1, grows = 0;
  for (size_t len = 1; len <= 100; len++) {
    if (len > cap) {
      cap *= 2;
      grows++;
    }
  }
  printf("%zu grows, cap %zu\n", grows, cap);
  return 0;
}`,
        '7 grows, cap 128',
      ),
      explain(
        'Deleting with memmove',
        'To remove the item at index i, slide everything after it one slot down, then reduce len. memmove copies bytes and is safe when the source and destination overlap, as they do here. memcpy is not: overlapping memcpy is undefined. The size is in bytes, so multiply the item count by sizeof an item; forgetting it moves too few bytes. The program removes index 1 from 10, 20, 30, 40 and prints `3: 10 30 40`. Order is kept; swapping in the last item is faster if order does not matter.',
        R`
#include <stdio.h>
#include <string.h>

int main(void) {
  int a[4] = {10, 20, 30, 40};
  size_t len = 4, i = 1;
  memmove(&a[i], &a[i + 1], (len - i - 1) * sizeof a[0]);
  len--;
  printf("%zu:", len);
  for (size_t k = 0; k < len; k++) printf(" %d", a[k]);
  printf("\n");
  return 0;
}`,
        '3: 10 30 40',
      ),
      explain(
        'A string builder',
        'A string builder is the same idea for char: buf, len (without the terminator) and cap. Appending text s needs len + strlen(s) + 1 bytes, the extra one for the terminating zero. Grow to twice what is needed, copy the text with its terminator, and add strlen(s) to len. The caller can print buf at any moment because it is always a valid string. Here exit stands in for real error handling, and since it exits, losing the old pointer on failure does not matter. The program prints `abcdef 6`.',
        R`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
struct sb { char *buf; size_t len, cap; };
void sb_add(struct sb *b, const char *s) {
  if (b->len + strlen(s) + 1 > b->cap) {
    b->cap = (b->len + strlen(s) + 1) * 2;
    if ((b->buf = realloc(b->buf, b->cap)) == NULL) exit(1);
  }
  strcpy(b->buf + b->len, s);
  b->len += strlen(s);
}
int main(void) {
  struct sb b = {0};
  sb_add(&b, "ab");
  sb_add(&b, "cdef");
  printf("%s %zu\n", b.buf, b.len);
  free(b.buf);
  return 0;
}`,
        'abcdef 6',
      ),
      explain(
        'Pointers go stale, indexes do not',
        'push may call realloc, and realloc may move the block. A pointer such as `int *last = &v.items[v.len - 1]` taken before a push can then point into freed memory: using it is undefined, and it may even appear to work. Keep the index and rebuild the pointer after the push. Python lists and Java ArrayLists hide this problem, because their elements are reached through the list each time. The program stores the index, pushes 50 more items, and prints `7` from the item the index names.',
        R`
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  int *a = malloc(2 * sizeof *a);
  if (a == NULL) return 1;
  a[0] = 5;
  a[1] = 7;
  size_t mark = 1;
  int *t = realloc(a, 52 * sizeof *a);
  if (t == NULL) {
    free(a);
    return 1;
  }
  a = t;
  printf("%d\n", a[mark]);
  free(a);
  return 0;
}`,
        '7',
      ),
      watch('Run it. The snippet assigns realloc’s result straight to v.items, which is acceptable only because it returns on failure. Three pushes into a vector that starts at capacity 2 means one growth: the capacity goes 2 to 4, and the length is 3. Check that len never exceeds cap.'),
      gotcha('Do not keep pointers into the items across a push. Also, doubling needs cap * 2 not to overflow; for huge arrays check it first.'),
      recap(
        'A growable array is items, len and cap with len <= cap. Push grows by doubling through a temporary pointer, which averages to constant time per push.',
        'Delete with memmove and count bytes: (len - i - 1) * sizeof item. memcpy must not be used on overlapping ranges.',
        'A pointer into the items goes stale on a push. Keep an index, and take the address after the push.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'A vector starts with room for two and doubles when full. What does this program print?', R`
#include <stdio.h>
#include <stdlib.h>
struct vec { int *items; size_t len, cap; };
void push(struct vec *v, int x) {
  if (v->len == v->cap) {
    size_t cap = v->cap ? v->cap * 2 : 2;
    int *t = realloc(v->items, cap * sizeof *t);
    if (t == NULL) exit(1);
    v->items = t;
    v->cap = cap;
  }
  v->items[v->len++] = x;
}
int main(void) {
  struct vec v = {0};
  for (int i = 0; i < 5; i++) push(&v, 3);
  printf("%zu %zu\n", v.len, v.cap);
  free(v.items);
  return 0;
}`, ['Capacity goes 2, 4, 8 as the third and fifth items arrive.']),
    po('b', 2, 'The first item of five is removed. What does this program print?', R`
#include <stdio.h>
#include <string.h>

int main(void) {
  int a[5] = {2, 4, 6, 8, 10};
  size_t len = 5, at = 0;
  memmove(&a[at], &a[at + 1], (len - at - 1) * sizeof a[0]);
  len--;
  int sum = 0;
  for (size_t k = 0; k < len; k++) sum += a[k];
  printf("%zu %d\n", len, sum);
  return 0;
}`, ['After the move the four remaining items are 4, 6, 8, 10.']),
    mcq('c', 3, 'Why does a vector that doubles its capacity beat one that adds a single slot on each push?', ['It copies items far less often, so the average cost per push stays constant', 'It uses less memory at every moment', 'realloc cannot add exactly one slot', 'It never needs a NULL check'], 0, ['Count how many times each policy copies the whole array.'], {
      checks: [{ code: R`
#include <stdio.h>

int main(void) {
  size_t cap = 1, dbl = 0, one = 0, c1 = 1;
  for (size_t len = 1; len <= 1000; len++) {
    if (len > cap) { cap *= 2; dbl++; }
    if (len > c1) { c1++; one++; }
  }
  printf("%zu %zu\n", dbl, one);
  return 0;
}`, output: '10 999' }],
    }),
    fix('d', 3, 'The item at index 1 is removed, so the program should print `3`, but it prints `4`. Which line is missing a following statement? Repair it.', R`
#include <stdio.h>
#include <string.h>

int main(void) {
  int a[4] = {7, 8, 9, 6};
  size_t len = 4, i = 1;
  memmove(&a[i], &a[i + 1], (len - i - 1) * sizeof a[0]);
  printf("%zu\n", len);
  return 0;
}`, [7, 8], { line: 7, text: '  memmove(&a[i], &a[i + 1], (len - i - 1) * sizeof a[0]);\n  len--;' }, '3', ['Moving the items does not change the count by itself.']),
    fix('e', 4, 'The item at index 1 is removed. The program should print `1 3 4 5`, but it prints `1 3 3 4`. Which line has the bug? Repair it.', R`
#include <stdio.h>
#include <string.h>

int main(void) {
  int a[5] = {1, 2, 3, 4, 5};
  size_t len = 5, i = 1;
  memmove(&a[i], &a[i + 1], len - i - 1);
  len--;
  for (size_t k = 0; k < len; k++) printf("%d ", a[k]);
  printf("\n");
  return 0;
}`, [7], { line: 7, text: '  memmove(&a[i], &a[i + 1], (len - i - 1) * sizeof a[0]);' }, '1 3 4 5 \n', ['memmove counts bytes, not items.']),
    sa('f', 4, 'A vector starts at capacity 1 and doubles whenever it is full. What is its capacity just after the 9th item is pushed? Answer with a number.', ['16'], 'number', ['The capacity grows at the 2nd, 3rd, 5th and 9th pushes.'], {
      checks: [{ code: R`
#include <stdio.h>

int main(void) {
  size_t cap = 1;
  for (size_t len = 1; len <= 9; len++)
    if (len > cap) cap *= 2;
  printf("%zu\n", cap);
  return 0;
}`, output: '16' }],
    }),
    mcq('g', 4, 'Here a pointer is taken before a push. What is wrong with the last line?\n```c\nint *last = &v.items[v.len - 1];\npush(&v, 9);\nprintf("%d\\n", *last);\n```', ['Nothing: last still names the old final item', 'push may have moved the block with realloc, so last may dangle; keep an index instead', 'last is set to NULL by push', 'push always frees the old items'], 1, ['What can realloc do to the block?'], {
      reasoning: 'C17 7.22.3.5: realloc may move the block, and the old pointer then becomes indeterminate; a pointer into the items is therefore invalid after a push that grows (lesson part: pointers go stale, indexes do not).',
    }),
  ],
});

// ------------------------------------------------------------ c-linked-structures
E.push({
  concept: 'c-linked-structures',
  lesson: {
    mentalModel:
      'A linked list is nodes that each hold a value and a pointer to the next node; the last next is NULL, which ends every loop. A pointer to the pointer that links a node (struct node **pp) lets one loop append, insert and unlink without special-casing the head. A tree node has two links and is handled by recursion whose base case is NULL. To free, save the next link before freeing a node; for a tree, free the children before the parent.',
    snippet: R`
#include <stdio.h>
#include <stdlib.h>
struct node { int v; struct node *next; };
struct node *mk(int v, struct node *next) {
  struct node *n = malloc(sizeof *n);
  if (n != NULL) *n = (struct node){v, next};
  return n;
}
int main(void) {
  struct node *head = mk(7, mk(8, mk(9, NULL)));
  struct node *next;
  for (struct node *p = head; p != NULL; p = next) {
    next = p->next;
    printf("%d ", p->v);
    free(p);
  }
  printf("\n");
  return 0;
}`,
    gotcha: 'The classic bug is for (p = head; p; p = p->next) free(p): the increment reads p->next after p was freed. Save the next pointer first.',
    sources: [
      cpp('language/struct', 'Structs'),
      cpp('memory/free', 'free'),
      ref('SEI CERT MEM30-C: do not access freed memory', 'https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/rules/memory-management-mem/mem30-c'),
    ],
    steps: [
      guess(
        'Three nodes are chained by their next pointers. What does this print?',
        R`
#include <stdio.h>

struct node { int v; struct node *next; };

int main(void) {
  struct node c = {30, NULL};
  struct node b = {20, &c};
  struct node a = {10, &b};
  printf("%d %d\n", a.next->v, a.next->next->v);
  return 0;
}`,
        ['10 20', '20 30', '30 NULL'],
        1,
        'a.next points at b and b.next points at c, so a.next->v is b’s 20 and a.next->next->v is c’s 30. Following next links one node at a time is how every list loop works, and c.next being NULL is where it stops.',
        '20 30',
      ),
      explain(
        'Nodes on the heap, and walking them',
        'Real lists are made of heap nodes, so they can grow while the program runs. A node holds a value and a next pointer; the last next is NULL, which ends the loop `p != NULL`. The helper mk allocates a node and fills it with a compound literal, `(struct node){v, next}`, a temporary struct value that is copied in. The program builds 7, 8, 9, walks the list printing each value, and frees each node: it prints `7 8 9`. It saves p->next in next before calling free(p).',
        R`
#include <stdio.h>
#include <stdlib.h>
struct node { int v; struct node *next; };
struct node *mk(int v, struct node *next) {
  struct node *n = malloc(sizeof *n);
  if (n != NULL) *n = (struct node){v, next};
  return n;
}
int main(void) {
  struct node *head = mk(7, mk(8, mk(9, NULL)));
  struct node *next;
  for (struct node *p = head; p != NULL; p = next) {
    next = p->next;
    printf("%d ", p->v);
    free(p);
  }
  printf("\n");
  return 0;
}`,
        '7 8 9 \n',
      ),
      explain(
        'Freeing in the right order',
        'After free(p), the node is gone: reading p->next is undefined. So a free loop must read the next link first, as above. The same function can be recursive: free_all saves next, frees the node, and calls itself on what is left, stopping at NULL. This version returns how many nodes it freed, so the program prints `freed 2`. Freeing only head leaks every other node, because nothing else points at them.',
        R`
#include <stdio.h>
#include <stdlib.h>
struct node { int v; struct node *next; };
struct node *mk(int v, struct node *next) {
  struct node *n = malloc(sizeof *n);
  if (n != NULL) *n = (struct node){v, next};
  return n;
}
size_t free_all(struct node *n) {
  if (n == NULL) return 0;
  struct node *next = n->next;
  free(n);
  return 1 + free_all(next);
}
int main(void) {
  printf("freed %zu\n", free_all(mk(1, mk(2, NULL))));
  return 0;
}`,
        'freed 2',
      ),
      explain(
        'Node ** and the link that points at a node',
        'Inserting or removing at the head is a special case if you track only a node pointer. Track the link instead: pp is a pointer to the pointer that leads to the current node, starting at &head. Advancing is pp = &(*pp)->next. Then `*pp = n` changes whichever link you stand on: append when *pp is NULL, unlink by setting *pp to (*pp)->next, and no case for the head. Nodes here are on the stack, so unlink only detaches them. With heap nodes, free the node you unlinked. The program prints `1 3`.',
        R`
#include <stdio.h>
struct node { int v; struct node *next; };
void append(struct node **pp, struct node *n) {
  while (*pp != NULL) pp = &(*pp)->next;
  *pp = n;
}
void unlink_first(struct node **pp, int v) {
  while (*pp != NULL && (*pp)->v != v) pp = &(*pp)->next;
  if (*pp != NULL) *pp = (*pp)->next;
}
int main(void) {
  struct node a = {1, NULL}, b = {2, NULL}, c = {3, NULL}, *head = NULL;
  append(&head, &a);
  append(&head, &b);
  append(&head, &c);
  unlink_first(&head, 2);
  for (struct node *p = head; p != NULL; p = p->next) printf("%d ", p->v);
  printf("\n");
  return 0;
}`,
        '1 3 \n',
      ),
      explain(
        'Trees: two links and recursion',
        'A binary search tree node has a key and two links, left for smaller keys and right for larger. The recursion has two parts: if the node is NULL, stop; otherwise handle the node and recurse into its links. Insert returns the root of the subtree, which lets the caller store it in a link. Reading left, node, right (in-order) visits keys in sorted order. This program links stack nodes and prints `1 2 5 8`. Deep, unbalanced trees recurse deeply, and the stack is small.',
        R`
#include <stdio.h>
struct tree { int k; struct tree *l, *r; };
struct tree *ins(struct tree *t, struct tree *n) {
  if (t == NULL) return n;
  if (n->k < t->k) t->l = ins(t->l, n);
  else t->r = ins(t->r, n);
  return t;
}
void inorder(const struct tree *t) {
  if (t == NULL) return;
  inorder(t->l);
  printf("%d ", t->k);
  inorder(t->r);
}
int main(void) {
  struct tree n[4] = {{5, NULL, NULL}, {2, NULL, NULL}, {8, NULL, NULL}, {1, NULL, NULL}}, *root = NULL;
  for (int i = 0; i < 4; i++) root = ins(root, &n[i]);
  inorder(root);
  return 0;
}`,
        '1 2 5 8 ',
      ),
      explain(
        'Freeing a tree: children first',
        'A tree is freed from the bottom up. If you free the parent first, its left and right links are gone with it, and the subtrees leak or are read after free. So destroy recurses into both children, then frees the node (post-order), and a NULL link ends the recursion. The program makes a three-node tree on the heap, frees it, and prints `freed 3`. Each branch reports the count it freed, so the numbers add up.',
        R`
#include <stdio.h>
#include <stdlib.h>
struct tree { int k; struct tree *l, *r; };
struct tree *node(int k, struct tree *l, struct tree *r) {
  struct tree *t = malloc(sizeof *t);
  if (t != NULL) *t = (struct tree){k, l, r};
  return t;
}
size_t destroy(struct tree *t) {
  if (t == NULL) return 0;
  size_t n = destroy(t->l) + destroy(t->r);
  free(t);
  return n + 1;
}
int main(void) {
  struct tree *root = node(2, node(1, NULL, NULL), node(3, NULL, NULL));
  printf("freed %zu\n", destroy(root));
  return 0;
}`,
        'freed 3',
      ),
      watch('Run it. The loop prints 7, 8, 9 in order because mk(7, ...) is the head. Notice that the list ends where next is NULL, and that each node is freed after its next pointer was saved.'),
      gotcha(
        'Freeing then reading is undefined: `for (p = head; p; p = p->next) free(p);` reads p->next after free(p). It may seem to work, which is the danger. If you know Java or Python, an unreachable node is collected for you; here, losing the only pointer to a node is a leak.',
      ),
      recap(
        'A list node holds a value and a next pointer; NULL ends the list. Save next before freeing a node.',
        'A struct node ** (the link pointing at the current node) appends, inserts and unlinks with no special case for the head.',
        'Tree functions recurse on left and right with NULL as the base case. Free the children before the parent.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'A list of three heap nodes is summed and freed as it is walked. What does this program print?', R`
#include <stdio.h>
#include <stdlib.h>
struct node { int v; struct node *next; };
struct node *mk(int v, struct node *next) {
  struct node *n = malloc(sizeof *n);
  if (n != NULL) *n = (struct node){v, next};
  return n;
}
int main(void) {
  struct node *head = mk(4, mk(5, mk(6, NULL)));
  int sum = 0, len = 0;
  struct node *next;
  for (struct node *p = head; p != NULL; p = next) {
    next = p->next;
    sum += p->v;
    len++;
    free(p);
  }
  printf("%d %d\n", sum, len);
  return 0;
}`, ['The loop runs once per node and stops when next is NULL.']),
    po('b', 2, 'Four nodes are inserted into a sorted list through a pointer to a link. What does this program print?', R`
#include <stdio.h>
struct node { int v; struct node *next; };
void insert_sorted(struct node **pp, struct node *n) {
  while (*pp != NULL && (*pp)->v < n->v) pp = &(*pp)->next;
  n->next = *pp;
  *pp = n;
}
int main(void) {
  struct node x[4] = {{5, NULL}, {2, NULL}, {9, NULL}, {4, NULL}}, *head = NULL;
  for (int i = 0; i < 4; i++) insert_sorted(&head, &x[i]);
  for (struct node *p = head; p != NULL; p = p->next) printf("%d ", p->v);
  printf("\n");
  return 0;
}`, ['Each insertion walks past the smaller values and splices in front of the first bigger one.']),
    po('c', 3, 'A function recurses over a small tree whose missing children are NULL. What does this program print?', R`
#include <stdio.h>
struct t { int k; struct t *l, *r; };
int total(const struct t *n) {
  return n ? n->k + total(n->l) + total(n->r) : 0;
}
int main(void) {
  struct t c = {1, NULL, NULL}, d = {4, NULL, NULL};
  struct t b = {3, &c, &d};
  struct t a = {10, &b, NULL};
  printf("%d\n", total(&a));
  return 0;
}`, ['c and d are written with NULL children, so total stops there.']),
    mcq('d', 3, 'Why does a loop that frees a list save p->next in a variable before calling free(p)?', ['free(p) sets p->next to NULL', 'It makes the loop faster', 'Reading p->next after free(p) is undefined', 'free needs the next pointer as an argument'], 2, ['What state is the node’s memory in after free?'], {
      reasoning: 'cppreference free: after free(p) any access through p is undefined behaviour; SEI CERT MEM30-C shows the free_list loop that reads p->next after free(p) as the non-compliant example and saves the link first as the fix.',
    }),
    fix('e', 3, 'Nodes a, b and c are appended in turn, so the program should print `1 2 3`, but it prints only `3`. Which line has the bug? Repair it.', R`
#include <stdio.h>
struct node { int v; struct node *next; };
void append(struct node **head, struct node *n) {
  struct node **pp = head;
  while (*pp != NULL) pp = &(*pp)->next;
  *head = n;
}
int main(void) {
  struct node a = {1, NULL}, b = {2, NULL}, c = {3, NULL}, *list = NULL;
  append(&list, &a);
  append(&list, &b);
  append(&list, &c);
  for (struct node *p = list; p != NULL; p = p->next) printf("%d ", p->v);
  printf("\n");
  return 0;
}`, [6], { line: 6, text: '  *pp = n;' }, '1 2 3 \n', ['After the loop pp points at the NULL link at the end, not at the head.']),
    sa('f', 4, 'This loop walks a list through a pointer to a link: `for (struct node **pp = &head; *pp != NULL; pp = &(*pp)->next) {}`. When the loop ends, what does `*pp` equal? Answer with the value.', ['NULL', 'null', 'Null', 'NULL.'], 'text', ['That is the condition that stopped the loop.'], {
      checks: [{ code: R`
#include <stdio.h>
struct node { int v; struct node *next; };

int main(void) {
  struct node b = {2, NULL};
  struct node a = {1, &b};
  struct node *head = &a;
  struct node **pp;
  for (pp = &head; *pp != NULL; pp = &(*pp)->next) {}
  printf("%s\n", *pp == NULL ? "NULL" : "not NULL");
  return 0;
}`, output: 'NULL' }],
    }),
    mcq('g', 4, 'A function must free a whole binary tree. Which order is correct?', ['Free the root first, then recurse into its children', 'Free only the root; the rest is freed automatically', 'Free the left subtree, the right subtree never', 'Free each node’s children first, then the node itself'], 3, ['After a node is freed, can you still read its left and right links?'], {
      reasoning: 'Freeing a node first makes its left and right links inaccessible (reading them is undefined, cppreference free), so the children must be released before the parent; free(root) alone leaks every descendant. The lesson destroy function shows the post-order and counts the nodes.',
    }),
  ],
});

// ------------------------------------------------------------ c-hash-tables
const HASH = `uint32_t hash(const char *s) {
  uint32_t h = 5381;
  while (*s) h = h * 33 + (unsigned char)*s++;
  return h;
}`;
E.push({
  concept: 'c-hash-tables',
  lesson: {
    mentalModel:
      'A hash table turns a key into a number with a hash function (a loop over its bytes using unsigned arithmetic, which wraps by definition), and uses index = hash % capacity to pick a bucket. Collisions are handled by chaining (a list per bucket) or by probing to the next free slot. The load factor, entries divided by buckets, rises as the table fills, so the table grows and rehashes every entry, because the index depends on the capacity. The table owns copies of its keys, and equal keys must have equal hashes.',
    snippet: R`
#include <stdint.h>
#include <stdio.h>

${HASH}

int main(void) {
  const char *key = "key";
  uint32_t h = hash(key);
  printf("%u %u\n", (unsigned)h, (unsigned)(h % 16));
  return 0;
}`,
    gotcha: 'Compare keys with strcmp, never ==. Two equal strings usually sit at different addresses, so == on char pointers answers a different question and the lookup misses.',
    sources: [
      cpp('language/operator_arithmetic', 'Arithmetic operators: unsigned overflow wraps'),
      cpp('string/byte/strcmp', 'strcmp'),
      cpp('types/integer', 'Fixed-width integer types (uint32_t)'),
      ref('FNV hash (Fowler, Noll, Vo)', 'https://www.isthe.com/chongo/tech/comp/fnv/'),
    ],
    steps: [
      guess(
        'A hash is built from the bytes of a string, and the table index is the remainder. What does this print?',
        R`
#include <stdio.h>

int main(void) {
  unsigned h = 5381;
  for (const char *s = "ab"; *s; s++)
    h = h * 33 + (unsigned char)*s;
  printf("%u %u\n", h, h % 8);
  return 0;
}`,
        ['5863208 0', '195 3', '177670 6'],
        0,
        'The loop starts from 5381 and for each byte multiplies by 33 and adds the byte: ‘a’ (97) gives 177670, then ‘b’ (98) gives 5863208. That number is divisible by 8, so the remainder, which is the bucket index, is 0.',
        '5863208 0',
      ),
      explain(
        'A hash: bytes to a number',
        `A hash function maps a key to a number, the same number every time, so equal keys get equal hashes. This one, called djb2, starts at 5381 and for each byte does h = h * 33 + byte. The arithmetic is on an unsigned type, which wraps around by definition when it overflows (a signed int would be undefined), and uint32_t fixes the width at 32 bits. FNV-1a is similar: start at 2166136261, xor in each byte, multiply by 16777619. The table index is hash % capacity. The program prints \`ant 0\`, \`bee 1\` and \`cat 5\`.`,
        R`
#include <stdint.h>
#include <stdio.h>

${HASH}

int main(void) {
  const char *keys[] = {"ant", "bee", "cat"};
  for (int i = 0; i < 3; i++)
    printf("%s %u\n", keys[i], (unsigned)(hash(keys[i]) % 8));
  return 0;
}`,
        'ant 0\nbee 1\ncat 5',
      ),
      explain(
        'Chaining: one list per bucket',
        'Two keys can land in the same bucket; that is a collision. Chaining keeps a linked list in each bucket: put pushes a node at the front, and get walks the one chain with strcmp. A missing key walks to NULL and reports -1. To show collisions in few lines, this toy hash uses the first letter; real tables use a byte hash. "bee" and "bat" share bucket 1 and are told apart by the key comparison. The program prints `2 3 -1`.',
        R`
#include <stdio.h>
#include <string.h>
struct e { const char *k; int v; struct e *next; };
struct e *tab[4];
unsigned idx(const char *k) { return (unsigned)(k[0] - 'a') % 4; }
void put(struct e *n) { n->next = tab[idx(n->k)]; tab[idx(n->k)] = n; }
int get(const char *k) {
  for (struct e *n = tab[idx(k)]; n != NULL; n = n->next)
    if (strcmp(n->k, k) == 0) return n->v;
  return -1;
}
int main(void) {
  struct e n[3] = {{"ant", 1, NULL}, {"bee", 2, NULL}, {"bat", 3, NULL}};
  for (int i = 0; i < 3; i++) put(&n[i]);
  printf("%d %d %d\n", get("bee"), get("bat"), get("cow"));
  return 0;
}`,
        '2 3 -1',
      ),
      explain(
        'Open addressing: probe to the next slot',
        `Open addressing keeps everything in one array. If the slot is taken, try the next one, wrapping at the end (linear probing). A lookup follows the same path and stops at an empty slot, which means the key is absent. So the table must never become full, or the probe loops forever, and deleting an entry needs a marker, not an empty slot, or later keys become unreachable. Here "cat" wants slot 1, finds it taken, and lands in 2; "emu" wants 0 and ends in 3. The program prints \`0 1 2 3\`.`,
        R`
#include <stdint.h>
#include <stdio.h>
${HASH}
const char *slot[4];
int put(const char *k) {
  unsigned i = hash(k) % 4;
  while (slot[i] != NULL) i = (i + 1) % 4;
  slot[i] = k;
  return (int)i;
}
int main(void) {
  int a = put("ant"), b = put("bee"), c = put("cat"), d = put("emu");
  printf("%d %d %d %d\n", a, b, c, d);
  return 0;
}`,
        '0 1 2 3',
      ),
      explain(
        'Load factor and rehashing',
        'The load factor is entries divided by buckets. Chains get longer, or probes more frequent, as it rises, so tables grow at a limit such as 0.75. Growing is not a copy: the index is hash % capacity, so most entries move when capacity changes. Rehash by allocating the larger array, re-inserting every entry with the new capacity, then freeing the old array. Here "cat" is in bucket 1 of 4 and bucket 5 of 8, and six entries in eight buckets is a load of 0.75. The program prints `cat: 1 5, load 0.75`.',
        R`
#include <stdint.h>
#include <stdio.h>
${HASH}
int main(void) {
  uint32_t h = hash("cat");
  double load = 6.0 / 8;
  printf("cat: %u %u, load %.2f\n", (unsigned)(h % 4), (unsigned)(h % 8), load);
  return 0;
}`,
        'cat: 1 5, load 0.75',
      ),
      explain(
        'Owning keys, and equality that matches the hash',
        'A table that stores a char * key from the caller breaks the moment the caller changes or frees that text. So the table keeps its own copy and frees it when the entry goes, the ownership rule from earlier. And the table needs two functions that agree: if two keys are equal, their hashes must be equal. If equality ignores case but the hash does not, "Bee" and "bee" go to different buckets and a lookup misses. Here the caller changes probe afterwards, and the entry keeps its copy. The program prints `bee Xee 1`.',
        R`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
struct entry { char *key; int val; };
int entry_init(struct entry *e, const char *key, int val) {
  e->key = malloc(strlen(key) + 1);
  if (e->key == NULL) return -1;
  strcpy(e->key, key);
  e->val = val;
  return 0;
}
int main(void) {
  char probe[] = "bee";
  struct entry e;
  if (entry_init(&e, probe, 2) != 0) return 1;
  probe[0] = 'X';
  printf("%s %s %d\n", e.key, probe, strcmp(e.key, "bee") == 0);
  free(e.key);
  return 0;
}`,
        'bee Xee 1',
      ),
      watch('Run it. h is 32 bits wide, and "key" is short, so nothing wraps yet; the second number is the bucket for a table of 16. Longer keys would wrap, which is fine for unsigned arithmetic.'),
      gotcha('A hash table lookup answers "is there an entry whose key equals this?", so the comparison must be string equality. If you know Python or Java: there, == on strings and dict keys is built in; in C, == on char pointers compares addresses and strcmp compares the text.'),
      recap(
        'A hash function loops over the key bytes with unsigned arithmetic (it wraps by definition); the bucket is hash % capacity.',
        'Chaining keeps a list per bucket; open addressing probes to the next slot and needs a free slot to stop. Compare keys with strcmp.',
        'Load factor is entries / buckets. Growing rehashes every entry because the index depends on capacity. The table owns copies of its keys, and equal keys must hash equal.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'Two short keys are hashed with the same loop and reduced for a table of sixteen. What does this program print?', R`
#include <stdint.h>
#include <stdio.h>

${HASH}

int main(void) {
  printf("%u %u\n", (unsigned)(hash("ab") % 16), (unsigned)(hash("ok") % 16));
  return 0;
}`, ['Start from 5381 and use h = h * 33 + byte; 5381 * 33 is 177573.']),
    po('b', 2, 'Four keys go into four buckets by their first letter. What does this program print?', R`
#include <stdio.h>
struct e { const char *k; struct e *next; };
int idx(const char *k) { return (k[0] - 'a') % 4; }
int main(void) {
  struct e a = {"ant", NULL}, b = {"axe", NULL}, c = {"bee", NULL}, d = {"eel", NULL};
  struct e *tab[4] = {NULL};
  struct e *all[4] = {&a, &b, &c, &d};
  for (int i = 0; i < 4; i++) {
    int j = idx(all[i]->k);
    all[i]->next = tab[j];
    tab[j] = all[i];
  }
  for (int j = 0; j < 4; j++) {
    int len = 0;
    for (struct e *p = tab[j]; p != NULL; p = p->next) len++;
    printf("%d ", len);
  }
  return 0;
}`, ['a is 0, b is 1, e is 4 and 4 % 4 is 0.']),
    mcq('c', 2, 'Why must a growing hash table re-insert every entry instead of just copying the old bucket array into a bigger one?', ['The index is hash % capacity, so an entry’s bucket changes when the capacity changes', 'realloc cannot copy arrays of pointers', 'Copying would make the load factor negative', 'Entries must be sorted again after growth'], 0, ['Look at what the index is computed from.'], {
      checks: [{ code: R`
#include <stdint.h>
#include <stdio.h>
${HASH}
int main(void) {
  uint32_t h = hash("cat");
  printf("%u %u\n", (unsigned)(h % 4), (unsigned)(h % 8));
  return 0;
}`, output: '1 5' }],
    }),
    mcq('d', 3, 'What does the load factor of a hash table measure, and what is the trouble when it gets high?', ['Bytes of memory used; the table may not fit', 'Bucket count divided by entries; some buckets are empty', 'The number of collisions ever seen; the hash must be replaced', 'Entries divided by buckets; chains or probe sequences get long, so lookups slow down'], 3, ['It is a ratio of two counts the table already keeps.'], {
      reasoning: 'Load factor is entries / buckets by definition; with chaining the average chain length equals it, and with open addressing probes grow quickly as it approaches 1 (the lesson shows a probe loop that would never end in a full table).',
    }),
    fix('e', 3, 'The lookup should print 2, the value stored under "bee", but it prints -1. Which line has the bug? Repair it.', R`
#include <stdio.h>
#include <string.h>
struct entry { const char *key; int val; };
int find(const struct entry *t, int n, const char *key) {
  for (int i = 0; i < n; i++)
    if (t[i].key == key) return t[i].val;
  return -1;
}
int main(void) {
  struct entry t[2] = {{"ant", 1}, {"bee", 2}};
  char probe[] = "bee";
  printf("%d\n", find(t, 2, probe));
  return 0;
}`, [6], { line: 6, text: '    if (strcmp(t[i].key, key) == 0) return t[i].val;' }, '2', ['One of the two things compared lives in a local array.']),
    sa('f', 4, 'A uint32_t h is 0xFFFFFFFF, and the hash step h = h * 33 + 1 runs once. What is h afterwards, in decimal?', ['4294967264'], 'number', ['Unsigned arithmetic wraps modulo 2 to the 32nd power; 0xFFFFFFFF is minus one in that arithmetic.'], {
      checks: [{ code: R`
#include <stdint.h>
#include <stdio.h>

int main(void) {
  uint32_t h = 0xFFFFFFFFu;
  h = h * 33 + 1;
  printf("%u\n", (unsigned)h);
  return 0;
}`, output: '4294967264' }],
    }),
    mcq('g', 4, 'A table compares keys ignoring case, so "Bee" equals "bee", but its hash function uses the raw bytes. What goes wrong?', ['Nothing, collisions are allowed', 'A lookup for "Bee" can look in a different bucket than the one holding "bee" and miss it', 'The table runs out of memory', 'strcmp stops working'], 1, ['Equal keys must hash equal. Which bucket does each spelling pick?'], {
      reasoning: 'The table finds an entry by first computing the bucket from the hash; keys that compare equal but hash differently are looked up in different buckets, so equality never gets the chance to match. Equal keys must give equal hashes (lesson, last explain).',
    }),
    po('h', 4, 'Open addressing with wrap-around: five keys go into five slots by their first letter. What does this program print?', R`
#include <stdio.h>

const char *slot[5];
int put(const char *k) {
  unsigned i = (unsigned)(k[0] - 'a') % 5;
  while (slot[i] != NULL) i = (i + 1) % 5;
  slot[i] = k;
  return (int)i;
}
int main(void) {
  int a = put("date"), b = put("fig"), c = put("kiwi"), d = put("yam"), e = put("oak");
  printf("%d %d %d %d %d\n", a, b, c, d, e);
  return 0;
}`, ['Letters count from a = 0; a taken slot sends the key to the next one, wrapping after slot 4.']),
  ],
});

// ------------------------------------------------------------ c-memory-bugs
const GETPUT = `static int live = 0;
static void *get(size_t n) { live++; return malloc(n); }
static void put(void *p) { if (p) { live--; free(p); } }`;
E.push({
  concept: 'c-memory-bugs',
  lesson: {
    mentalModel:
      'Memory bugs have names. A leak is a block never freed. Use after free, double free and free of a pointer that malloc did not return break the lifetime rules. A buffer overflow or off-by-one touches bytes outside an object, and an uninitialised read uses bytes nobody wrote. All of these are undefined behaviour: they may crash, print garbage, or seem to work, and the runner here does not trap them. Sanitizer and valgrind reports name the bug in their first line and show where the block was allocated and freed.',
    snippet: R`
#include <stdio.h>
#include <stdlib.h>
${GETPUT}
int main(void) {
  char *a = get(8);
  char *b = get(8);
  put(a);
  printf("live %d\n", live);
  put(b);
  return 0;
}`,
    gotcha: 'A memory bug often does not fail where it happens. The overflow or the use after free may only corrupt something that is printed a hundred lines later, or nothing at all until the compiler or the data changes. Name the bug from the code, do not wait for a crash.',
    sources: [
      cpp('memory/free', 'free (what is undefined)'),
      ref('AddressSanitizer (clang documentation)', 'https://clang.llvm.org/docs/AddressSanitizer.html'),
      ref('Valgrind Memcheck manual', 'https://valgrind.org/docs/manual/mc-manual.html'),
      ref('SEI CERT FIO30-C: exclude user input from format strings', 'https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/rules/input-output-fio/fio30-c'),
    ],
    steps: [
      guess(
        'Two blocks are counted, one is released. What does this print?',
        R`
#include <stdio.h>
#include <stdlib.h>
${GETPUT}
int main(void) {
  char *a = get(4);
  char *b = get(4);
  put(a);
  printf("%d\n", live);
  (void)b;
  return 0;
}`,
        ['0', '1', '2'],
        1,
        'get adds one to live for each block and put takes one off. Two blocks minus one release leaves 1. The block b is never freed: that is a leak, and a counter like this is how you can see one. This runner has no leak report of its own.',
        '1',
      ),
      explain(
        'Leaks: a block nobody frees',
        'A leak is a heap block that is never freed. The usual causes are an early return that skips the free, and overwriting the only pointer. The counter makes it visible: after p = get(16), the first block has no pointer left, so nothing can free it. A leak is not undefined behaviour; the program works until the memory runs out, which is why long-running servers care. The program prints `live 1`. Ask of every allocation: which line frees it, on every path?',
        R`
#include <stdio.h>
#include <stdlib.h>
${GETPUT}
int main(void) {
  char *p = get(8);
  p = get(16);
  put(p);
  printf("live %d\n", live);
  return 0;
}`,
        'live 1',
      ),
      explain(
        'Lifetime bugs: after free, twice, never allocated',
        'Use after free: reading or writing a block after free. Double free: freeing a block that was already freed. Invalid free: passing free a pointer that malloc did not return, such as the address of a local or p + 1. All three are undefined behaviour. The functions below are never called (main prints `not called`); calling any of them is the bug (puts prints a line). Setting a pointer to NULL after free turns a second free into a harmless free(NULL), but not every alias of the block. If you know Python or Java: nothing stops you here; the block is gone and the pointer remains.',
        R`
#include <stdio.h>
#include <stdlib.h>
void use_after_free(void) {
  int *p = malloc(sizeof *p);
  if (p == NULL) return;
  free(p);
  *p = 1;
}
void double_free(void) {
  int *p = malloc(sizeof *p);
  free(p);
  free(p);
}
void invalid_free(void) {
  int x = 0;
  int *q = &x;
  free(q);
}
int main(void) { puts("not called"); return 0; }`,
        { output: 'not called', exit: 0, allowWarnings: true },
      ),
      explain(
        'Bounds bugs: overflow and off-by-one',
        'A buffer overflow writes (or reads) outside an object. An off-by-one is the common form: a loop with i <= n over n elements, or malloc(strlen(s)) for a copy, which leaves no room for the terminating zero. Heap and stack overflows both corrupt neighbouring data silently here; no check stops them. The functions below are never called (main prints `not called`). A related bug is the uninitialised read: a local or a malloc block holds whatever bytes were there, so reading it before writing is undefined. Prefer calloc, or initialise at the declaration.',
        R`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
void short_copy(const char *s) {
  char *p = malloc(strlen(s));
  if (p == NULL) return;
  strcpy(p, s);
  free(p);
}
void too_far(void) {
  int a[4] = {1, 2, 3, 4};
  for (int i = 0; i <= 4; i++) a[i] = 0;
}
int main(void) { puts("not called"); return 0; }`,
        { output: 'not called', exit: 0, allowWarnings: true },
      ),
      explain(
        'Reading a report',
        'Tools turn these bugs into messages. AddressSanitizer (clang -fsanitize=address) prints a first line such as `ERROR: AddressSanitizer: heap-use-after-free`, then the stack of the bad access, a section `freed by thread T0 here:` and one `previously allocated by thread T0 here:`. Valgrind Memcheck says `Invalid read of size 4`, `Invalid free()`, `Conditional jump or move depends on uninitialised value(s)`, and at exit `definitely lost` for a leak. This runner has neither, so you rely on reading code. Read a report from the top: the name, then where it was freed or allocated.',
      ),
      explain(
        'The secure-coding view',
        'Attackers use these bugs, so the CERT C rules group them. Typical ones: a buffer overflow, an integer overflow that shrinks an allocation size, use after free, an ignored return value (a failed malloc), a leaked uninitialised buffer, and the format-string bug: printf(text) treats user text as a format, so a %s or %n in it is acted on. Pass it as an argument instead: printf("%s", text). Reject sizes before multiplying. The program prints `count rejected` and then `100%s`.',
        R`
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  size_t n = SIZE_MAX / 2;
  const char *user = "100%s";
  if (n > SIZE_MAX / sizeof(int)) printf("count rejected\n");
  else free(malloc(n * sizeof(int)));
  printf("%s\n", user);
  return 0;
}`,
        'count rejected\n100%s',
      ),
      watch('Run it. The counter reads 1 while b is still allocated, and the later put(b) brings it back to zero. A counter wrapper like get and put is a quick way to see leaks in a small program.'),
      gotcha('Nothing here crashes on purpose. Undefined behaviour means the standard promises nothing: a double free may corrupt the allocator today and print the right answer tomorrow. If you know Java or Python, remember there is no exception to catch.'),
      recap(
        'Name the bug: leak, use after free, double free, invalid free, buffer overflow, off-by-one, uninitialised read, returning the address of a local.',
        'All but the leak are undefined behaviour; the runner does not trap them. Make leaks visible with a counter, and set pointers to NULL after free.',
        'A sanitizer or Valgrind report names the bug first, then shows where the block was freed and allocated. Keep user text out of format strings and reject sizes before multiplying.',
      ),
    ],
  },
  questions: [
    mcq('a', 1, 'Which bug is this? `char *p = malloc(8); p = malloc(16);` and p is later freed once.', ['Use after free', 'A memory leak', 'Double free', 'A stack overflow'], 1, ['What happens to the address of the first block?'], {
      checks: [{ code: R`
#include <stdio.h>
#include <stdlib.h>
${GETPUT}
int main(void) {
  char *p = get(8);
  p = get(16);
  put(p);
  printf("%d\n", live);
  return 0;
}`, output: '1' }],
    }),
    po('b', 2, 'A pointer is overwritten in a loop and freed once. The counters get and put track live blocks. What does this program print?', R`
#include <stdio.h>
#include <stdlib.h>
${GETPUT}
int main(void) {
  char *p = NULL;
  for (int i = 0; i < 3; i++) {
    p = get(4);
  }
  put(p);
  printf("%d\n", live);
  return 0;
}`, ['Count how many blocks still have a pointer when the loop ends, then how many are freed.']),
    mcq('c', 2, 'What does a compiler do with `int *f(void) { int n = 5; return &n; }` that is never called?', ['It refuses to compile it', 'It compiles it silently, with no way to notice', 'It makes n static automatically', 'It compiles it, and clang warns that the address of a local variable is returned'], 3, ['Think of -Wall: it is the first line of defence for this bug.'], {
      checks: [{ code: R`
#include <stdio.h>
int *f(void) {
  int n = 5;
  return &n;
}
int main(void) {
  puts("f is never called");
  return 0;
}`, allowWarnings: true, output: 'f is never called' }],
      reasoning: 'clang reports -Wreturn-stack-address for this pattern (c-memory-model lesson example); the code compiles because returning a pointer is legal, only using it after the return is undefined.',
    }),
    mcq('d', 3, 'A report begins `ERROR: AddressSanitizer: heap-use-after-free` and has sections "freed by thread T0 here" and "previously allocated by thread T0 here". What happened?', ['A heap block was accessed after it had been freed', 'A heap block was never freed', 'The stack ran out', 'A block was freed that malloc never returned'], 0, ['The name of the bug is in the first line.'], {
      docs: 'https://clang.llvm.org/docs/AddressSanitizer.html',
      claim: 'The AddressSanitizer documentation shows a report whose first line is ERROR: AddressSanitizer heap-use-after-free and which has the sections "freed by thread T0 here:" and "previously allocated by thread T0 here:".',
    }),
    fix('e', 3, 'The counters should end at 0, but the program prints 1: one path leaks. Which line has the bug? Repair it.', R`
#include <stdio.h>
#include <stdlib.h>
${GETPUT}
int parse(const char *s) {
  char *buf = get(8);
  if (s == NULL) return -1;
  put(buf);
  return 0;
}
int main(void) {
  parse("ok");
  parse(NULL);
  printf("%d\n", live);
  return 0;
}`, [8], { line: 8, text: '  if (s == NULL) { put(buf); return -1; }' }, '0', ['Which exit from parse does not reach put?']),
    fix('f', 3, 'A bounds test should accept indexes 0 to 3 of a four-element array only, so it should print `1 0`, but it prints `1 1`. Which line has the bug? Repair it.', R`
#include <stdio.h>
int in_bounds(size_t i, size_t len) {
  return i <= len;
}
int main(void) {
  printf("%d %d\n", in_bounds(2, 4), in_bounds(4, 4));
  return 0;
}`, [3], { line: 3, text: '  return i < len;' }, '1 0', ['An array of 4 elements has no element number 4.']),
    sa('g', 4, 'A program copies the 5-letter word "hello" with `char *p = malloc(strlen(w)); strcpy(p, w);`. How many bytes does strcpy write beyond the end of the block? Answer with a number.', ['1'], 'number', ['strcpy also writes the terminating zero.'], {
      checks: [{ code: R`
#include <stdio.h>
#include <string.h>

int main(void) {
  const char *w = "hello";
  printf("%zu\n", strlen(w) + 1 - strlen(w));
  return 0;
}`, output: '1' }],
    }),
    mcq('h', 4, 'A program contains `printf(user_text);`, where user_text comes from the network. Which problem is this?', ['A leak', 'A double free', 'A format-string vulnerability, since conversions such as %s or %n in the text are acted on', 'An off-by-one error'], 2, ['The first argument of printf is the format.'], {
      reasoning: 'SEI CERT FIO30-C: never pass tainted data as a format string; an attacker controlling it can crash the process or read and write memory. The fix is printf("%s", user_text) or fputs.',
    }),
  ],
});

// ------------------------------------------------------------ c-errors
E.push({
  concept: 'c-errors',
  lesson: {
    mentalModel:
      'C has no exceptions: a function reports failure through its return value (0 or -1, NULL, a bool, an error enum) or an out-parameter plus status, and the caller must check every call. The library also sets errno, which you reset before a call and read only after the call reports failure. assert checks for bugs and disappears under NDEBUG; bad input needs a real check. One cleanup label at the end, reached with goto, releases resources in reverse order on every path. exit runs atexit handlers; abort does not.',
    snippet: R`
#include <errno.h>
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  char *end;
  errno = 0;
  const char *s = "17 apples";
  long v = strtol(s, &end, 10);
  if (errno != 0 || end == s) return 1;
  printf("%ld rest:%s\n", v, end);
  return 0;
}`,
    gotcha: 'An unchecked return value is an error that pretends not to have happened. And errno is only meaningful right after a call that failed; a successful call may leave an old value in place, so reset it to 0 before the call you care about.',
    sources: [
      cpp('error/errno', 'errno'),
      cpp('string/byte/strtol', 'strtol'),
      cpp('error/assert', 'assert'),
      cpp('program/exit', 'exit'),
    ],
    steps: [
      guess(
        'A function reports failure by its return value and hands the result back through a pointer. What does this print?',
        R`
#include <stdio.h>

int safe_div(int a, int b, int *out) {
  if (b == 0) return -1;
  *out = a / b;
  return 0;
}

int main(void) {
  int q = 99;
  int r1 = safe_div(7, 2, &q);
  printf("%d %d\n", r1, q);
  int r2 = safe_div(7, 0, &q);
  printf("%d %d\n", r2, q);
  return 0;
}`,
        ['0 3 then -1 99', '0 3 then -1 0', '0 3 then -1 3'],
        2,
        'The first call succeeds and q becomes 7 / 2 = 3. The second call returns -1 before it touches *out, so q keeps its earlier value, 3. The return value is the status; the out-parameter holds the result only when the status says it is valid.',
        '0 3\n-1 3',
      ),
      explain(
        'Return codes: four common styles',
        'C has no exceptions, so failure travels in values. Common styles: return 0 for success and -1 for failure; return NULL for a pointer that could not be made; return a bool; or return an enum with a name per error. When the function also produces a value, use an out-parameter and let the return be the status. The caller must check each call. The program prints `0 7`, then `1`, then `2`. If you know Java or Python: there is no try/catch, and ignoring the result compiles without complaint.',
        R`
#include <stdio.h>
enum status { OK, ERR_EMPTY, ERR_DIGIT };
enum status digit(const char *s, int *out) {
  if (s[0] == '\0') return ERR_EMPTY;
  if (s[0] < '0' || s[0] > '9') return ERR_DIGIT;
  *out = s[0] - '0';
  return OK;
}
int main(void) {
  int v = -1;
  enum status a = digit("7", &v);
  printf("%d %d\n", a, v);
  printf("%d\n", digit("", &v));
  printf("%d\n", digit("x", &v));
  return 0;
}`,
        '0 7\n1\n2',
      ),
      explain(
        'errno, ERANGE and strtol',
        'Library functions that fail often also store a code in errno (from errno.h). Rules: set errno = 0 just before the call, because a successful call may leave an old value; look at errno only after the call reports failure; read it before anything else can change it. strtol is the model: it returns LONG_MAX with errno ERANGE when the number does not fit, and sets end to the first unread character, so "42x" parses to 42 with end at "x". perror("open") writes the label open, a colon and the message for errno to stderr; strerror returns that message. The text differs between systems. The program prints `1 1` and then `42 0 x`.',
        R`
#include <errno.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  char *end;
  errno = 0;
  long v = strtol("99999999999999999999", &end, 10);
  printf("%d %d\n", errno == ERANGE, v == LONG_MAX);
  errno = 0;
  v = strtol("42x", &end, 10);
  printf("%ld %d %s\n", v, errno, end);
  return 0;
}`,
        '1 1\n42 0 x',
      ),
      explain(
        'assert is for bugs, checks are for input',
        'assert(cond) says "this must be true if my code is right". When it fails it prints the expression, file and line to stderr and calls abort. Compile with NDEBUG defined and every assert vanishes, even its side effects, so never put needed work inside one. Bad input (a typed number, a missing file) is not a bug: it is an expected event that needs a real check and an error return. In this program NDEBUG is defined, the assert disappears, and n stays at 0: it prints `0`.',
        R`
#define NDEBUG
#include <assert.h>
#include <stdio.h>

int main(void) {
  int n = 0;
  assert(++n > 0);
  printf("%d\n", n);
  return 0;
}`,
        '0',
      ),
      explain(
        'One cleanup label: the goto ladder',
        'A function that acquires several resources and can fail at each step needs to release exactly what it holds. Start every pointer at NULL, jump to one label at the end on any failure, and release in reverse order of acquisition: free(NULL) is harmless, so unacquired ones need no test. Or use one label per resource, falling through in reverse: jump to the label that releases what you hold. The same label serves the success path. Here fail_at makes step 1 or step 2 fail on purpose. The program prints `0 -1 -1`; run(1) and run(2) still free what they allocated.',
        R`
#include <stdio.h>
#include <stdlib.h>

int run(int fail_at) {
  int rc = -1;
  char *a = malloc(4), *b = NULL;
  if (a == NULL || fail_at == 1) goto done;
  b = malloc(4);
  if (b == NULL || fail_at == 2) goto done;
  rc = 0;
done:
  free(b);
  free(a);
  return rc;
}

int main(void) {
  printf("%d %d %d\n", run(0), run(1), run(2));
  return 0;
}`,
        '0 -1 -1',
      ),
      explain(
        'exit, abort, atexit and ignored results',
        'exit(n) ends the program normally: it calls the functions registered with atexit in reverse order, flushes and closes the streams, then returns n to the system. Returning from main does the same. abort ends it abnormally, skipping the handlers and with no promise that output is flushed; longjmp likewise jumps over cleanup. To catch ignored results, clang and gcc accept the attribute `warn_unused_result` on a function, as ready has below, so callers that drop its result get a warning (C23 spells it [[nodiscard]]). The program prints `working`, then `bye`.',
        R`
#include <stdio.h>
#include <stdlib.h>

__attribute__((warn_unused_result)) int ready(void) { return 1; }
void bye(void) { puts("bye"); }

int main(void) {
  atexit(bye);
  puts("working");
  if (!ready()) return 1;
  exit(0);
}`,
        'working\nbye',
      ),
      watch('Run it. strtol reads "17" and stops at the space: v is 17 and end points at the rest of the text. Look at how the return value, errno and end each give a different piece of the answer.', { exit: 0 }),
      gotcha('Check what a call can report, not only what you hope for: malloc can return NULL, strtol can saturate, scanf can return fewer items than you asked. If you know Python: there is no exception to stop the program for you; an ignored error simply continues with bad data.'),
      recap(
        'Failure is a value: 0/-1, NULL, bool, an error enum, or an out-parameter plus status. Check every call.',
        'Reset errno to 0 before a call and read it only after a failure; strtol also reports through endptr. assert is for bugs and vanishes under NDEBUG; user input needs a real check.',
        'Use one cleanup label, reverse order, pointers initialised to NULL. exit runs atexit handlers and flushes; abort does not.',
      ),
    ],
  },
  questions: [
    po('a', 1, 'A search reports a missing value with -1. What does this program print?', R`
#include <stdio.h>

int find(const int *a, int n, int x) {
  for (int i = 0; i < n; i++)
    if (a[i] == x) return i;
  return -1;
}

int main(void) {
  int v[4] = {8, 6, 4, 2};
  int hit = find(v, 4, 4);
  int miss = find(v, 4, 5);
  printf("%d %d\n", hit, miss);
  return 0;
}`, ['The index of 4 counts from zero.']),
    po('b', 2, 'Two strings are parsed with strtol. What does this program print?', R`
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  char *end;
  const char *s = "abc";
  long a = strtol("12abc", &end, 10);
  printf("%ld %s\n", a, end);
  long b = strtol(s, &end, 10);
  printf("%ld %d\n", b, end == s);
  return 0;
}`, ['When nothing can be converted, endptr is the start of the string.']),
    mcq('c', 2, 'Which of these should be handled with a real run-time check and an error return, not with assert?', ['A function that is documented to take a non-NULL pointer receives NULL from your own code', 'A number typed by the user is out of the allowed range', 'An internal index that must be below the array length', 'A loop counter that must never be negative'], 1, ['assert is for situations that can only happen if the program has a bug.'], {
      reasoning: 'assert documents conditions that are bugs when false and is removed by NDEBUG (cppreference assert; lesson example prints 0). Input from outside the program is expected to be wrong sometimes, so it must be checked in release builds too.',
    }),
    fix('d', 3, 'The second parse succeeds, so the program should print 12, but it prints `bad`. Which line has the bug? Repair it.', R`
#include <errno.h>
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  char *end;
  strtol("99999999999999999999", &end, 10);
  long v = strtol("12", &end, 10);
  if (errno == ERANGE) printf("bad\n");
  else printf("%ld\n", v);
  return 0;
}`, [8], { line: 8, text: '  errno = 0;\n  long v = strtol("12", &end, 10);' }, '12', ['errno keeps the value of the earlier failure until you reset it.']),
    fix('e', 3, 'The counters get and put track live blocks. After make(0) and make(1) all blocks should be released, so the program should print 0, but it prints 2. Which line has the bug? Repair it.', R`
#include <stdio.h>
#include <stdlib.h>
${GETPUT}
int make(int fail) {
  int rc = -1;
  char *a = get(4);
  char *b = get(4);
  if (fail) goto done;
  rc = 0;
done:
  put(a);
  return rc;
}
int main(void) {
  make(0);
  make(1);
  printf("%d\n", live);
  return 0;
}`, [13], { line: 13, text: '  put(b);\n  put(a);' }, '0', ['The cleanup label must release everything the function acquired, newest first.']),
    sa('f', 4, 'In a program that defines NDEBUG, this runs: `int n = 0; assert(++n > 0); printf("%d", n);`. What does it print? Answer with a number.', ['0'], 'number', ['With NDEBUG the assert expands to nothing, including the ++n inside it.'], {
      checks: [{ code: R`
#define NDEBUG
#include <assert.h>
#include <stdio.h>

int main(void) {
  int n = 0;
  assert(++n > 0);
  printf("%d\n", n);
  return 0;
}`, output: '0' }],
    }),
    mcq('g', 4, 'A function acquires a, then b, then c, and may fail at any step. At its single cleanup label, in which order should it release them?', ['a, b, c: the order they were acquired', 'Any order, because free accepts anything', 'b, a, c, so the middle one goes first', 'c, b, a: the reverse of acquisition'], 3, ['A later resource may depend on an earlier one still being there.'], {
      reasoning: 'Releasing in the reverse order of acquisition is the standard convention: a resource acquired later may use or sit inside an earlier one, so it must be released first. Pointers initialised to NULL make the unacquired ones harmless, since free(NULL) does nothing (cppreference free).',
    }),
    po('h', 4, 'A function reports its result as an enum status. What does this program print?', R`
#include <stdio.h>

enum status { OK, EMPTY, TOO_BIG };

enum status check(int n) {
  if (n == 0) return EMPTY;
  if (n > 100) return TOO_BIG;
  return OK;
}

int main(void) {
  int code = 0;
  for (int n = 0; n <= 300; n += 150) code = code * 10 + check(n);
  printf("%d\n", code);
  return 0;
}`, ['OK is 0, EMPTY is 1, TOO_BIG is 2; the loop calls check with 0, 150 and 300.']),
  ],
});
