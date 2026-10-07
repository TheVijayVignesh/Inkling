#include "ring.h"

#define MASK (RING_CAP - 1)

void ring_init(Ring *r) {
    r->head = 0;
    r->tail = 0;
}

size_t ring_len(const Ring *r) {
    return r->head - r->tail;
}

int ring_push(Ring *r, int value) {
    if (ring_len(r) > RING_CAP) {
        return -1;
    }
    r->data[r->head & MASK] = value;
    r->head++;
    return 0;
}

int ring_pop(Ring *r, int *out) {
    if (ring_len(r) == 0) {
        return -1;
    }
    *out = r->data[r->tail & MASK];
    r->tail++;
    return 0;
}

int ring_at(const Ring *r, size_t i, int *out) {
    if (i >= ring_len(r)) {
        return -1;
    }
    *out = r->data[(r->tail + i) & MASK];
    return 0;
}
