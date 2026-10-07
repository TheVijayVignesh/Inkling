#include "log.h"

#include <stdarg.h>
#include <stdio.h>
#include <string.h>

static const char *const NAMES[] = {"debug", "info", "warn", "error"};

void log_init(Logger *lg, Arena *arena) {
    lg->arena = arena;
    lg->count = 0;
    lg->dropped = 0;
}

void log_msg(Logger *lg, LogLevel level, const char *fmt, ...) {
    va_list ap;
    va_list again;
    va_start(ap, fmt);
    va_copy(again, ap);
    int body = vsnprintf(NULL, 0, fmt, ap);
    va_end(ap);
    size_t prefix = strlen(NAMES[level]) + 3;
    char *line = lg->count < LOG_KEEP && body >= 0 ? arena_alloc(lg->arena, prefix + (size_t)body + 1, 1) : NULL;
    if (line == NULL) {
        lg->dropped++;
    } else {
        int head = snprintf(line, prefix + 1, "[%s]", NAMES[level]);
        line[head] = ' ';
        vsnprintf(line + head + 1, (size_t)body + 1, fmt, again);
        lg->lines[lg->count++] = line;
    }
    va_end(again);
}

void log_flush(Logger *lg) {
    for (size_t i = 0; i < lg->count; i++) {
        puts(lg->lines[i]);
    }
    if (lg->dropped > 0) {
        printf("(%zu messages dropped)\n", lg->dropped);
    }
    lg->count = 0;
    lg->dropped = 0;
}
