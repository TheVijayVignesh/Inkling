#ifndef REPORT_H
#define REPORT_H

#include <stddef.h>

#include "mem.h"

typedef struct {
    const char *label; /* lives in the report's arena */
    int value;
} Row;

typedef struct {
    char *title;
    Row *rows;
    size_t capacity;
    size_t filled;
    Arena arena;
} Report;

/* Returns a report with room for `capacity` rows, or NULL when memory runs out. Free with report_close. */
Report *report_open(const char *title, size_t capacity);
int report_add(Report *r, const char *label, int value);
void report_print(const Report *r);
void report_close(Report *r);

#endif
