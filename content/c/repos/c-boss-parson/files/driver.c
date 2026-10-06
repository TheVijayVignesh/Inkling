/* Inkling driver (not part of parson): parses several small documents with
   counting allocators installed and reports how many allocations are still
   alive after each one has been dealt with. */
#include <stdio.h>
#include <stdlib.h>
#include "parson.h"

static int live = 0;

static void *counted_malloc(size_t size) {
    void *p = malloc(size);
    if (p)
        live++;
    return p;
}

static void counted_free(void *p) {
    if (p)
        live--;
    free(p);
}

int main(void) {
    const char *docs[] = {
        "{\"name\": \"widget\", \"tags\": [1, 2, 3]}",
        "{\"name\": ",
        "{\"\\u0000\": 1}",
        "[1, 2",
        "{\"id\": 7}",
    };
    json_set_allocation_functions(counted_malloc, counted_free);
    for (size_t i = 0; i < sizeof docs / sizeof docs[0]; i++) {
        JSON_Value *v = json_parse_string(docs[i]);
        printf("doc %zu: %-8s", i + 1, v ? "parsed" : "rejected");
        json_value_free(v);
        printf(" live allocations: %d\n", live);
    }
    return 0;
}
