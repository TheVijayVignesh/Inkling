#include <stdio.h>

#include "log.h"
#include "report.h"

int main(void) {
    Arena log_arena;
    Logger lg;
    if (arena_init(&log_arena, 256) != 0) {
        puts("no memory for the logger");
        return 1;
    }
    log_init(&lg, &log_arena);

    Report *r = report_open("quarterly", 3);
    if (r == NULL) {
        LOG(&lg, LOG_ERROR, "cannot open report \"%s\"", "quarterly");
    } else {
        LOG(&lg, LOG_DEBUG, "opened %s with %zu rows", "quarterly", (size_t)3);
        const char *labels[] = {"north", "south", "east", "west"};
        for (int i = 0; i < 4; i++) {
            if (report_add(r, labels[i], (i + 1) * 100) != 0) {
                LOG(&lg, LOG_WARN, "row %d (%s) not added", i, labels[i]);
            } else {
                LOG(&lg, LOG_INFO, "added %s", labels[i]);
            }
        }
        report_print(r);
        report_close(r);
    }
    log_flush(&lg);
    arena_free(&log_arena);
    printf("live allocations: %zu\n", tracked_live());
    return 0;
}
