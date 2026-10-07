#ifndef MAP_H
#define MAP_H

#include <stddef.h>

/* A map from text keys to int values. The layout is private to map.c. */
typedef struct Map Map;

typedef void (*MapVisit)(const char *key, int value, void *user);

Map *map_new(void);
void map_free(Map *m);

/* Stores a copy of key. Returns 1 for a new key, 0 when an existing value was replaced. */
int map_put(Map *m, const char *key, int value);
/* Returns 1 and sets *value when key is present, otherwise 0. */
int map_get(const Map *m, const char *key, int *value);
/* Returns 1 when the key was removed, 0 when it was absent. */
int map_del(Map *m, const char *key);

size_t map_count(const Map *m);
size_t map_buckets(const Map *m);
/* Calls visit once per entry, in bucket order. The key is valid only during the call. */
void map_each(const Map *m, MapVisit visit, void *user);

#endif
