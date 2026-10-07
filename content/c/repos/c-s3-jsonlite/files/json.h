#ifndef JSON_H
#define JSON_H

#include <stddef.h>

/* A small JSON reader. A parsed document is a tree of JValue nodes owned by the caller. */

typedef enum { J_NULL, J_BOOL, J_NUM, J_STR, J_ARR, J_OBJ } JType;

typedef struct JValue JValue;
struct JValue {
    JType type;
    union {
        int boolean;
        double number;
        char *string;
        struct {
            JValue **items;
            size_t len;
            size_t cap;
        } array;
        struct {
            char **keys;
            JValue **values;
            size_t len;
            size_t cap;
        } object;
    } as;
};

typedef struct {
    size_t offset;       /* byte offset of the problem */
    const char *message; /* static text, never freed */
} JError;

/* Returns the root of a new tree, or NULL and fills *err (when err is not NULL). Free with json_free. */
JValue *json_parse(const char *text, JError *err);
/* Frees a whole tree. Accepts NULL. */
void json_free(JValue *v);
/* Looks a key up in an object; NULL when v is not an object or the key is absent. */
const JValue *json_get(const JValue *obj, const char *key);
/* Prints the tree as compact JSON on stdout. */
void json_dump(const JValue *v);
const char *json_type_name(JType t);
/* How many nodes are alive right now (created and not yet freed). */
size_t json_live(void);

#endif
