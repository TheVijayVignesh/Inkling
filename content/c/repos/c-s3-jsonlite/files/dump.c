#include <stdio.h>

#include "internal.h"

static void dump_string(const char *s) {
    putchar('"');
    for (; *s != '\0'; s++) {
        if (*s == '"' || *s == '\\') {
            putchar('\\');
        }
        putchar(*s);
    }
    putchar('"');
}

void json_dump(const JValue *v) {
    switch (v->type) {
    case J_NULL:
        fputs("null", stdout);
        break;
    case J_BOOL:
        fputs(v->as.boolean ? "true" : "false", stdout);
        break;
    case J_NUM:
        printf("%g", v->as.number);
        break;
    case J_STR:
        dump_string(v->as.string);
        break;
    case J_ARR:
        putchar('[');
        for (size_t i = 0; i < v->as.array.len; i++) {
            if (i > 0) {
                putchar(',');
            }
            json_dump(v->as.array.items[i]);
        }
        putchar(']');
        break;
    case J_OBJ:
        putchar('{');
        for (size_t i = 0; i < v->as.object.len; i++) {
            if (i > 0) {
                putchar(',');
            }
            dump_string(v->as.object.keys[i]);
            putchar(':');
            json_dump(v->as.object.values[i]);
        }
        putchar('}');
        break;
    }
}
