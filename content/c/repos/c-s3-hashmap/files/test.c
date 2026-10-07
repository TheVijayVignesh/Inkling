#include <assert.h>
#include <stdio.h>
#include <string.h>

#include "map.h"

static void test_put_and_get(void) {
    Map *m = map_new();
    assert(map_put(m, "alpha", 1) == 1);
    int v = 0;
    assert(map_get(m, "alpha", &v) == 1 && v == 1);
    assert(map_get(m, "beta", &v) == 0);
    map_free(m);
}

static void test_replace_keeps_count(void) {
    Map *m = map_new();
    map_put(m, "k", 1);
    assert(map_put(m, "k", 2) == 0);
    int v = 0;
    map_get(m, "k", &v);
    assert(v == 2 && map_count(m) == 1);
    map_free(m);
}

static void test_key_is_copied(void) {
    Map *m = map_new();
    char buf[8];
    strcpy(buf, "one");
    map_put(m, buf, 1);
    strcpy(buf, "two");
    int v = 0;
    assert(map_get(m, "one", &v) == 1);
    assert(map_get(m, "two", &v) == 0);
    map_free(m);
}

static void test_delete(void) {
    Map *m = map_new();
    map_put(m, "a", 1);
    map_put(m, "b", 2);
    assert(map_del(m, "a") == 1);
    assert(map_del(m, "a") == 0);
    assert(map_count(m) == 1);
    map_free(m);
}

static void test_growth_keeps_every_key(void) {
    Map *m = map_new();
    char key[8];
    for (int i = 0; i < 40; i++) {
        snprintf(key, sizeof key, "k%d", i);
        map_put(m, key, i);
    }
    assert(map_count(m) == 40);
    for (int i = 0; i < 40; i++) {
        snprintf(key, sizeof key, "k%d", i);
        int v = -1;
        assert(map_get(m, key, &v) == 1 && v == i);
    }
    map_free(m);
}

int main(void) {
    test_put_and_get();
    puts("ok put_and_get");
    test_replace_keeps_count();
    puts("ok replace_keeps_count");
    test_key_is_copied();
    puts("ok key_is_copied");
    test_delete();
    puts("ok delete");
    test_growth_keeps_every_key();
    puts("ok growth_keeps_every_key");
    return 0;
}
