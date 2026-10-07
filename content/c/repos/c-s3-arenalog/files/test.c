#include <assert.h>
#include <stdio.h>
#include <string.h>

#include "log.h"
#include "mem.h"
#include "report.h"

#ifndef ALLOC_FAIL_AT
static void test_arena_alignment(void) {
    Arena a;
    assert(arena_init(&a, 64) == 0);
    assert(arena_alloc(&a, 1, 1) != NULL);
    void *p = arena_alloc(&a, 8, 8);
    assert(p != NULL && ((size_t)(unsigned char *)p - (size_t)a.base) % 8 == 0);
    assert(arena_used(&a) == 16);
    arena_free(&a);
}

static void test_arena_full(void) {
    Arena a;
    assert(arena_init(&a, 16) == 0);
    assert(arena_alloc(&a, 16, 1) != NULL);
    assert(arena_alloc(&a, 1, 1) == NULL);
    arena_reset(&a);
    assert(arena_alloc(&a, 16, 1) != NULL);
    arena_free(&a);
}

static void test_logger_formats(void) {
    Arena a;
    Logger lg;
    assert(arena_init(&a, 128) == 0);
    log_init(&lg, &a);
    log_msg(&lg, LOG_WARN, "disk %d%% full (%s)", 93, "sda");
    assert(lg.count == 1 && strcmp(lg.lines[0], "[warn] disk 93% full (sda)") == 0);
    for (int i = 0; i < 20; i++) {
        log_msg(&lg, LOG_INFO, "n=%d", i);
    }
    assert(lg.count == LOG_KEEP && lg.dropped > 0);
    arena_free(&a);
}

static void test_report_rows(void) {
    Report *r = report_open("t", 2);
    assert(r != NULL);
    assert(report_add(r, "a", 1) == 0 && report_add(r, "b", 2) == 0);
    assert(report_add(r, "c", 3) == -1);
    report_close(r);
    assert(tracked_live() == 0);
}
#else
static void test_open_failure_releases_everything(void) {
    assert(report_open("t", 2) == NULL);
    assert(tracked_live() == 0);
}
#endif

int main(void) {
#ifdef ALLOC_FAIL_AT
    /* Failure mode: the Nth allocation fails, so only the test written for that runs. */
    test_open_failure_releases_everything();
    puts("ok open_failure_releases_everything");
#else
    test_arena_alignment();
    puts("ok arena_alignment");
    test_arena_full();
    puts("ok arena_full");
    test_logger_formats();
    puts("ok logger_formats");
    test_report_rows();
    puts("ok report_rows");
#endif
    return 0;
}
