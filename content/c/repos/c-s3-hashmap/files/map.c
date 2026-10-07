#include "map.h"

#include <stdlib.h>
#include <string.h>

#include "util.h"

#define INITIAL_BUCKETS 4
#define MAX_LOAD_NUM 3
#define MAX_LOAD_DEN 4

typedef struct Entry {
    char *key;
    int value;
    struct Entry *next;
} Entry;

struct Map {
    Entry **buckets;
    size_t nbuckets;
    size_t count;
};

/* FNV-1a over the bytes of the key. */
static size_t hash_key(const char *s) {
    unsigned h = 2166136261u;
    while (*s != '\0') {
        h ^= (unsigned char)*s++;
        h *= 16777619u;
    }
    return h;
}

/* Returns the address of the link that points at key's entry, or at the NULL that ends its chain. */
static Entry **slot_for(const Map *m, const char *key) {
    Entry **link = &m->buckets[hash_key(key) % m->nbuckets];
    while (*link != NULL && strcmp((*link)->key, key) != 0) {
        link = &(*link)->next;
    }
    return link;
}

Map *map_new(void) {
    Map *m = xmalloc(sizeof *m);
    m->nbuckets = INITIAL_BUCKETS;
    m->count = 0;
    m->buckets = calloc(m->nbuckets, sizeof m->buckets[0]);
    if (m->buckets == NULL) {
        free(m);
        return NULL;
    }
    return m;
}

void map_free(Map *m) {
    if (m == NULL) {
        return;
    }
    for (size_t i = 0; i < m->nbuckets; i++) {
        Entry *e = m->buckets[i];
        while (e != NULL) {
            Entry *next = e->next;
            free(e->key);
            free(e);
            e = next;
        }
    }
    free(m->buckets);
    free(m);
}

static int rehash(Map *m, size_t new_n) {
    Entry **fresh = calloc(new_n, sizeof fresh[0]);
    if (fresh == NULL) {
        return -1;
    }
    for (size_t i = 0; i + 1 < m->nbuckets; i++) {
        Entry *e = m->buckets[i];
        while (e != NULL) {
            Entry *next = e->next;
            size_t j = hash_key(e->key) % new_n;
            e->next = fresh[j];
            fresh[j] = e;
            e = next;
        }
    }
    free(m->buckets);
    m->buckets = fresh;
    m->nbuckets = new_n;
    return 0;
}

int map_put(Map *m, const char *key, int value) {
    Entry **link = slot_for(m, key);
    if (*link != NULL) {
        (*link)->value = value;
        return 0;
    }
    Entry *e = xmalloc(sizeof *e);
    e->key = xstrdup(key);
    e->value = value;
    e->next = NULL;
    *link = e;
    m->count++;
    if (m->count * MAX_LOAD_DEN > m->nbuckets * MAX_LOAD_NUM) {
        rehash(m, m->nbuckets * 2);
    }
    return 1;
}

int map_get(const Map *m, const char *key, int *value) {
    Entry *e = *slot_for(m, key);
    if (e == NULL) {
        return 0;
    }
    *value = e->value;
    return 1;
}

int map_del(Map *m, const char *key) {
    Entry **link = slot_for(m, key);
    Entry *e = *link;
    if (e == NULL) {
        return 0;
    }
    *link = e->next;
    free(e->key);
    free(e);
    m->count--;
    return 1;
}

size_t map_count(const Map *m) {
    return m->count;
}

size_t map_buckets(const Map *m) {
    return m->nbuckets;
}

void map_each(const Map *m, MapVisit visit, void *user) {
    for (size_t i = 0; i < m->nbuckets; i++) {
        for (Entry *e = m->buckets[i]; e != NULL; e = e->next) {
            visit(e->key, e->value, user);
        }
    }
}
