#include <stdio.h>

#include "ring.h"

int main(void) {
    Ring r;
    ring_init(&r);
    for (int i = 1; i <= 6; i++) {
        ring_push(&r, i * 10);
    }
    int v = 0;
    for (int i = 0; i < 4; i++) {
        ring_pop(&r, &v);
        printf("pop %d\n", v);
    }
    for (int i = 7; i <= 13; i++) {
        if (ring_push(&r, i * 10) != 0) {
            printf("full at %d\n", i * 10);
        }
    }
    printf("len=%zu head=%zu tail=%zu\n", ring_len(&r), r.head, r.tail);
    if (ring_at(&r, 0, &v) == 0) {
        printf("oldest=%d\n", v);
    }
    return 0;
}
