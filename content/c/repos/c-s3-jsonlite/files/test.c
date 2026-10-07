#include <assert.h>
#include <stdio.h>
#include <string.h>

#include "json.h"

static void test_scalars(void) {
    JValue *v = json_parse("  -2.5 ", NULL);
    assert(v != NULL && v->type == J_NUM && v->as.number == -2.5);
    json_free(v);
    v = json_parse("\"a\\n\\\"b\"", NULL);
    assert(v != NULL && strcmp(v->as.string, "a\n\"b") == 0);
    json_free(v);
    v = json_parse("true", NULL);
    assert(v != NULL && v->as.boolean == 1);
    json_free(v);
}

static void test_nested_lookup(void) {
    JValue *v = json_parse("{\"a\": {\"b\": [1, 2, 3]}}", NULL);
    assert(v != NULL);
    const JValue *b = json_get(json_get(v, "a"), "b");
    assert(b != NULL && b->type == J_ARR && b->as.array.len == 3);
    assert(json_get(v, "zzz") == NULL);
    json_free(v);
    assert(json_live() == 0);
}

static void test_error_offsets(void) {
    JError err = {0, NULL};
    assert(json_parse("[1 2]", &err) == NULL);
    assert(err.offset == 3 && strcmp(err.message, "expected ',' or ']'") == 0);
    assert(json_parse("{\"a\" 1}", &err) == NULL);
    assert(err.offset == 5);
    assert(json_parse("[1] x", &err) == NULL);
    assert(strcmp(err.message, "trailing characters") == 0);
}

static void test_depth_limit(void) {
    char deep[64];
    memset(deep, '[', 40);
    deep[40] = '\0';
    JError err = {0, NULL};
    assert(json_parse(deep, &err) == NULL);
    assert(strcmp(err.message, "nesting too deep") == 0);
    assert(json_live() == 0);
}

static void test_failure_frees_everything(void) {
    assert(json_parse("{\"a\": [1, 2, oops]}", NULL) == NULL);
    assert(json_live() == 0);
}

int main(void) {
    test_scalars();
    puts("ok scalars");
    test_nested_lookup();
    puts("ok nested_lookup");
    test_error_offsets();
    puts("ok error_offsets");
    test_depth_limit();
    puts("ok depth_limit");
    test_failure_frees_everything();
    puts("ok failure_frees_everything");
    return 0;
}
