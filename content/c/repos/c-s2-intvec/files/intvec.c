#include "intvec.h"

#include <stdlib.h>
#include <string.h>

void iv_init(IntVec *v) {
    v->data = NULL;
    v->len = 0;
    v->cap = 0;
}

void iv_free(IntVec *v) {
    free(v->data);
    iv_init(v);
}

static int grow(IntVec *v) {
    size_t new_cap = v->cap == 0 ? 2 : v->cap * 2;
    v->data = realloc(v->data, new_cap * sizeof v->data[0]);
    if (v->data == NULL) {
        return -1;
    }
    v->cap = new_cap;
    return 0;
}

int iv_push(IntVec *v, int value) {
    if (v->len == v->cap && grow(v) != 0) {
        return -1;
    }
    v->data[v->len++] = value;
    return 0;
}

int iv_insert(IntVec *v, size_t index, int value) {
    if (index > v->len) {
        return -1;
    }
    if (v->len == v->cap && grow(v) != 0) {
        return -1;
    }
    memmove(&v->data[index + 1], &v->data[index], (v->len - index) * sizeof v->data[0]);
    v->data[index] = value;
    v->len++;
    return 0;
}

int iv_remove(IntVec *v, size_t index) {
    if (index >= v->len) {
        return -1;
    }
    memmove(&v->data[index], &v->data[index + 1], (v->len - index - 1) * sizeof v->data[0]);
    v->len--;
    return 0;
}

int iv_get(const IntVec *v, size_t index) {
    return index < v->len ? v->data[index] : 0;
}
