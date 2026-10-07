#ifndef INTVEC_H
#define INTVEC_H

#include <stddef.h>

typedef struct {
    int *data;
    size_t len;
    size_t cap;
} IntVec;

void iv_init(IntVec *v);
void iv_free(IntVec *v);
int iv_push(IntVec *v, int value);
int iv_insert(IntVec *v, size_t index, int value);
int iv_remove(IntVec *v, size_t index);
int iv_get(const IntVec *v, size_t index);

#endif
