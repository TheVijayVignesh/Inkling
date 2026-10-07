#ifndef CURSOR_H
#define CURSOR_H

#include <stddef.h>

/* A position in the text being parsed, plus the first error found. */
typedef struct {
    const char *start;
    const char *p;
    const char *message;
    size_t fail_at;
} Cursor;

void cur_init(Cursor *c, const char *text);
int cur_peek(const Cursor *c);              /* current byte (0 at the end) */
void cur_next(Cursor *c);
void cur_skip_ws(Cursor *c);
int cur_eat(Cursor *c, char ch);            /* consumes ch if it is next; returns 1 if it did */
int cur_eat_word(Cursor *c, const char *w); /* the same for a whole word */

#endif
