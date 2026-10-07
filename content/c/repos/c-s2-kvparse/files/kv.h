#ifndef KV_H
#define KV_H

#include <stddef.h>

#define KV_NAME 16

typedef struct {
    char section[KV_NAME];
    char key[KV_NAME];
    long value;
} KvEntry;

/* Parses INI-style text: [section] headers and key = number lines; ';' and '#' start comments.
   Returns the number of entries stored, or -1 and sets *bad_line (1-based) at the first bad line. */
int kv_parse(const char *text, KvEntry *out, size_t max, int *bad_line);

/* Looks an entry up; returns 1 and stores the value, or 0 when absent. */
int kv_get(const KvEntry *entries, size_t n, const char *section, const char *key, long *value);

#endif
