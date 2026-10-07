// Shared helpers for the C track's Stage 2 and Stage 3 sources (src/stage2|stage3/*.mjs). Not a source itself: it lives
// outside the stage folders so the stage build does not load it.
/** A driver `main.c`: stdio plus `includes` (such as '"ring.h"'), `body` inside `int main(void)`. */
export const prog = (includes, body, pre = '') =>
  `#include <stdio.h>\n${includes.map((i) => `#include ${i}\n`).join('')}${pre ? `\n${pre}\n` : ''}\nint main(void) {\n${body}\n  return 0;\n}\n`;
/** A check spec that replaces the repo's main.c by a driver and expects `output` (plus any other spec fields). */
export const drv = (includes, body, output, extra = {}, pre = '') => ({ ...extra, files: { 'main.c': prog(includes, body, pre), ...(extra.files ?? {}) }, output });
/** A trace probe: after the text `from` (a function's opening line, ending in `{`), print `@@trace name`. */
export const probe = (file, from, name) => ({ file, from, to: `${from}\n    puts("@@trace ${name}");` });
/** A trace probe that adds `#include <stdio.h>` before the text `from` (a line that occurs once). */
export const stdio = (file, from) => ({ file, from, to: `#include <stdio.h>\n${from}` });
/** Allocation hooks for a driver that is built with defines ['malloc=probe_malloc', 'realloc=probe_realloc']. */
export const COUNT_ALLOC = `static int realloc_calls = 0;
void *probe_malloc(size_t n) {
    printf("malloc %zu\\n", n);
    return __builtin_malloc(n);
}
void *probe_realloc(void *p, size_t n) {
    realloc_calls++;
    return __builtin_realloc(p, n);
}`;
