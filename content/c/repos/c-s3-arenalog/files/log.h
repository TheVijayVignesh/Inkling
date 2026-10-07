#ifndef LOG_H
#define LOG_H

#include <stddef.h>

#include "mem.h"

typedef enum { LOG_DEBUG, LOG_INFO, LOG_WARN, LOG_ERROR } LogLevel;

/* Messages below LOG_LEVEL are not even formatted. Build with -DLOG_LEVEL=0 to see debug output. */
#ifndef LOG_LEVEL
#define LOG_LEVEL LOG_INFO
#endif

#define LOG_KEEP 8

typedef struct {
    Arena *arena;                /* where formatted lines live */
    const char *lines[LOG_KEEP]; /* kept until log_flush */
    size_t count;
    size_t dropped;
} Logger;

void log_init(Logger *lg, Arena *arena);
void log_msg(Logger *lg, LogLevel level, const char *fmt, ...);
/* Prints every kept line, then forgets them. */
void log_flush(Logger *lg);

#define LOG(lg, level, ...)                      \
    do {                                         \
        if ((level) >= LOG_LEVEL) {              \
            log_msg((lg), (level), __VA_ARGS__); \
        }                                        \
    } while (0)

#endif
