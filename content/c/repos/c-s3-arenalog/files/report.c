#include "report.h"

#include <stdio.h>
#include <string.h>

Report *report_open(const char *title, size_t capacity) {
    Report *r = tracked_malloc(sizeof *r);
    if (r == NULL) {
        return NULL;
    }
    r->title = tracked_malloc(strlen(title) + 1);
    if (r->title == NULL) {
        goto fail_report;
    }
    strcpy(r->title, title);
    r->rows = tracked_malloc(capacity * sizeof r->rows[0]);
    if (r->rows == NULL) {
        goto fail_title;
    }
    if (arena_init(&r->arena, 128) != 0) {
        goto fail_rows;
    }
    r->capacity = capacity;
    r->filled = 0;
    return r;

fail_rows:
    tracked_free(r->rows);
fail_title:
    tracked_free(r->title);
fail_report:
    return NULL;
}

int report_add(Report *r, const char *label, int value) {
    if (r->filled == r->capacity) {
        return -1;
    }
    char *copy = arena_strdup(&r->arena, label);
    if (copy == NULL) {
        return -1;
    }
    r->rows[r->filled].label = copy;
    r->rows[r->filled].value = value;
    r->filled++;
    return 0;
}

void report_print(const Report *r) {
    printf("%s (%zu of %zu rows, arena %zu of %zu bytes)\n", r->title, r->filled, r->capacity, arena_used(&r->arena), r->arena.cap);
    for (size_t i = 0; i < r->filled; i++) {
        printf("  %-8s %4d\n", r->rows[i].label, r->rows[i].value);
    }
}

void report_close(Report *r) {
    if (r == NULL) {
        return;
    }
    arena_free(&r->arena);
    tracked_free(r->rows);
    tracked_free(r->title);
    tracked_free(r);
}
