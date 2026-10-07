#include "mem.h"

#include <stdlib.h>
#include <string.h>

static size_t calls = 0;
static size_t live = 0;

void *tracked_malloc(size_t n) {
    calls++;
#ifdef ALLOC_FAIL_AT
    if (calls == ALLOC_FAIL_AT) {
        return NULL;
    }
#endif
    void *p = malloc(n);
    if (p != NULL) {
        live++;
    }
    return p;
}

void tracked_free(void *p) {
    if (p != NULL) {
        live--;
        free(p);
    }
}

size_t tracked_live(void) {
    return live;
}

static size_t align_up(size_t x, size_t align) {
    return (x + align - 1) & ~(align - 1);
}

int arena_init(Arena *a, size_t cap) {
    a->base = tracked_malloc(cap);
    a->cap = a->base != NULL ? cap : 0;
    a->used = 0;
    return a->base != NULL ? 0 : -1;
}

void *arena_alloc(Arena *a, size_t n, size_t align) {
    size_t start = align_up(a->used, align);
    if (start > a->cap || n > a->cap - start) {
        return NULL;
    }
    a->used = start + n;
    return a->base + start;
}

char *arena_strdup(Arena *a, const char *s) {
    size_t len = strlen(s) + 1;
    char *copy = arena_alloc(a, len, 1);
    return copy != NULL ? memcpy(copy, s, len) : NULL;
}

size_t arena_used(const Arena *a) {
    return a->used;
}

void arena_reset(Arena *a) {
    a->used = 0;
}

void arena_free(Arena *a) {
    tracked_free(a->base);
    a->base = NULL;
    a->cap = 0;
    a->used = 0;
}
