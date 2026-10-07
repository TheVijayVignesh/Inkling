#ifndef UTIL_H
#define UTIL_H

#include <stddef.h>

/* Allocation helpers that stop the program instead of returning NULL. */
void *xmalloc(size_t n);
char *xstrdup(const char *s);

#endif
