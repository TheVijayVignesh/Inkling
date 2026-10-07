#ifndef MEM_H
#define MEM_H

#include <stddef.h>

/* Tracked heap: tracked_malloc/tracked_free count live blocks. Building with -DALLOC_FAIL_AT=N
   makes the Nth call to tracked_malloc return NULL, to exercise error paths. */
void *tracked_malloc(size_t n);
void tracked_free(void *p);
size_t tracked_live(void);

/* A bump allocator over one block. Everything in it is released together. */
typedef struct {
    unsigned char *base;
    size_t cap;
    size_t used;
} Arena;

int arena_init(Arena *a, size_t cap);   /* 0 on success; the block comes from tracked_malloc */
void *arena_alloc(Arena *a, size_t n, size_t align); /* align is a power of two, at most 16 */
char *arena_strdup(Arena *a, const char *s);
size_t arena_used(const Arena *a);
void arena_reset(Arena *a);
void arena_free(Arena *a);

#endif
