#include <stdio.h>

#include "json.h"

static const char *DOCS[] = {
    "{\"name\": \"inkling\", \"tags\": [\"c\", \"json\"], \"n\": 12.5}",
    "[1, [2, 3], {\"ok\": true}, null]",
    "[1, 2, ?]",
    "{\"a\": [10, 20, oops]}",
    "{\"a\": 1,}",
};

int main(void) {
    for (size_t i = 0; i < sizeof DOCS / sizeof DOCS[0]; i++) {
        JError err = {0, NULL};
        JValue *v = json_parse(DOCS[i], &err);
        if (v == NULL) {
            printf("doc %zu: error at %zu: %s\n", i, err.offset, err.message);
        } else {
            printf("doc %zu: %s ", i, json_type_name(v->type));
            json_dump(v);
            printf("\n");
        }
        json_free(v);
        printf("  live nodes: %zu\n", json_live());
    }
    return 0;
}
