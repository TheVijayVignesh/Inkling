#include <stdio.h>

#include "intvec.h"

static void dump(const char *label, const IntVec *v) {
    printf("%s: len=%zu cap=%zu [", label, v->len, v->cap);
    for (size_t i = 0; i < v->len; i++) {
        printf(i ? " %d" : "%d", iv_get(v, i));
    }
    printf("]\n");
}

int main(void) {
    IntVec v;
    iv_init(&v);
    for (int i = 1; i <= 5; i++) {
        iv_push(&v, i * i);
    }
    dump("squares", &v);
    iv_insert(&v, 2, 99);
    dump("insert", &v);
    iv_remove(&v, 0);
    iv_remove(&v, 0);
    dump("remove", &v);
    iv_free(&v);
    dump("freed", &v);
    return 0;
}
