/* Inkling driver (not part of inih): parses a small config held in a string and
   prints what the handler receives. Build with -DINI_ALLOW_NO_VALUE=1. */
#include <stdio.h>
#include "ini.h"

static const char *config =
    "; feature switches for the demo service\n"
    "[server]\n"
    "port = 8080\n"
    "verbose\n"
    "[limits\n"
    "\n"
    "debug\n"
    "retries = 3\n"
    "trace\n";

static int handler(void *user, const char *section, const char *name,
                   const char *value) {
    int *calls = (int *)user;
    (*calls)++;
    if (value)
        printf("  [%s] %s = %s\n", section, name, value);
    else
        printf("  [%s] %s (flag)\n", section, name);
    return 1;
}

int main(void) {
    int calls = 0;
    int error_line = ini_parse_string(config, handler, &calls);
    printf("first error line: %d\n", error_line);
    printf("handler calls: %d\n", calls);
    return 0;
}
