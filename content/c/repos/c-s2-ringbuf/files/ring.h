#ifndef RING_H
#define RING_H

#include <stddef.h>

/* Capacity must be a power of two: indexes are wrapped with a mask. */
#define RING_CAP 8

_Static_assert((RING_CAP & (RING_CAP - 1)) == 0, "RING_CAP must be a power of two");

typedef struct {
    int data[RING_CAP];
    size_t head; /* total number of pushes */
    size_t tail; /* total number of pops */
} Ring;

void ring_init(Ring *r);
size_t ring_len(const Ring *r);
int ring_push(Ring *r, int value);
int ring_pop(Ring *r, int *out);
int ring_at(const Ring *r, size_t i, int *out);

#endif
