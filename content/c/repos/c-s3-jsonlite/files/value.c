#include <stdlib.h>
#include <string.h>

#include "internal.h"

static size_t live = 0;

size_t json_live(void) {
    return live;
}

JValue *jv_new(JType type) {
    JValue *v = calloc(1, sizeof *v);
    if (v == NULL) {
        return NULL;
    }
    v->type = type;
    live++;
    return v;
}

int jv_push(JValue *arr, JValue *item) {
    if (arr->as.array.len == arr->as.array.cap) {
        size_t cap = arr->as.array.cap ? arr->as.array.cap * 2 : 4;
        JValue **bigger = realloc(arr->as.array.items, cap * sizeof *bigger);
        if (bigger == NULL) {
            return -1;
        }
        arr->as.array.items = bigger;
        arr->as.array.cap = cap;
    }
    arr->as.array.items[arr->as.array.len++] = item;
    return 0;
}

int jv_set(JValue *obj, char *key, JValue *value) {
    if (obj->as.object.len == obj->as.object.cap) {
        size_t cap = obj->as.object.cap ? obj->as.object.cap * 2 : 4;
        char **keys = realloc(obj->as.object.keys, cap * sizeof *keys);
        if (keys != NULL) {
            obj->as.object.keys = keys;
        }
        JValue **values = realloc(obj->as.object.values, cap * sizeof *values);
        if (values != NULL) {
            obj->as.object.values = values;
        }
        if (keys == NULL || values == NULL) {
            return -1;
        }
        obj->as.object.cap = cap;
    }
    obj->as.object.keys[obj->as.object.len] = key;
    obj->as.object.values[obj->as.object.len] = value;
    obj->as.object.len++;
    return 0;
}

void json_free(JValue *v) {
    if (v == NULL) {
        return;
    }
    switch (v->type) {
    case J_STR:
        free(v->as.string);
        break;
    case J_ARR:
        for (size_t i = 0; i < v->as.array.len; i++) {
            json_free(v->as.array.items[i]);
        }
        free(v->as.array.items);
        break;
    case J_OBJ:
        for (size_t i = 0; i < v->as.object.len; i++) {
            free(v->as.object.keys[i]);
            json_free(v->as.object.values[i]);
        }
        free(v->as.object.keys);
        free(v->as.object.values);
        break;
    case J_NULL:
    case J_BOOL:
    case J_NUM:
        break;
    }
    free(v);
    live--;
}

const JValue *json_get(const JValue *obj, const char *key) {
    if (obj == NULL || obj->type != J_OBJ) {
        return NULL;
    }
    for (size_t i = 0; i < obj->as.object.len; i++) {
        if (strcmp(obj->as.object.keys[i], key) == 0) {
            return obj->as.object.values[i];
        }
    }
    return NULL;
}

const char *json_type_name(JType t) {
    static const char *const names[] = {"null", "bool", "number", "string", "array", "object"};
    return names[t];
}
