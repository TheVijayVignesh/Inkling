#include "cursor.h"

#include <string.h>

void cur_init(Cursor *c, const char *text) {
    c->start = text;
    c->p = text;
    c->message = NULL;
    c->fail_at = 0;
}

int cur_peek(const Cursor *c) {
    return (unsigned char)*c->p;
}

void cur_next(Cursor *c) {
    if (*c->p != '\0') {
        c->p++;
    }
}

void cur_skip_ws(Cursor *c) {
    while (*c->p == ' ' || *c->p == '\t' || *c->p == '\n' || *c->p == '\r') {
        c->p++;
    }
}

int cur_eat(Cursor *c, char ch) {
    if (*c->p == ch && ch != '\0') {
        c->p++;
        return 1;
    }
    return 0;
}

int cur_eat_word(Cursor *c, const char *w) {
    size_t n = strlen(w);
    if (strncmp(c->p, w, n) == 0) {
        c->p += n;
        return 1;
    }
    return 0;
}
