#include <ctype.h>
#include <stdlib.h>

#include "cursor.h"
#include "internal.h"

#define MAX_DEPTH 16

static JValue *parse_value(Cursor *c, int depth);

/* Records the first error and returns NULL, so callers can write `return fail(...)`. */
static void *fail(Cursor *c, const char *message) {
    if (c->message == NULL) {
        c->message = message;
        c->fail_at = (size_t)(c->p - c->start);
    }
    return NULL;
}

static char *parse_string(Cursor *c) {
    cur_next(c);
    size_t cap = 16;
    size_t len = 0;
    char *out = malloc(cap);
    if (out == NULL) {
        return fail(c, "out of memory");
    }
    for (;;) {
        int ch = cur_peek(c);
        if (ch == 0) {
            fail(c, "unterminated string");
            goto bad;
        }
        cur_next(c);
        if (ch == '"') {
            break;
        }
        if (ch == '\\') {
            int esc = cur_peek(c);
            cur_next(c);
            switch (esc) {
            case 'n':
                ch = '\n';
                break;
            case 't':
                ch = '\t';
                break;
            case '"':
            case '\\':
            case '/':
                ch = esc;
                break;
            default:
                fail(c, "bad escape");
                goto bad;
            }
        }
        if (len + 1 >= cap) {
            cap *= 2;
            char *bigger = realloc(out, cap);
            if (bigger == NULL) {
                fail(c, "out of memory");
                goto bad;
            }
            out = bigger;
        }
        out[len++] = (char)ch;
    }
    out[len] = '\0';
    return out;
bad:
    free(out);
    return NULL;
}

static JValue *parse_number(Cursor *c) {
    char *end = NULL;
    double d = strtod(c->p, &end);
    if (end == c->p) {
        return fail(c, "bad number");
    }
    JValue *v = jv_new(J_NUM);
    if (v == NULL) {
        return fail(c, "out of memory");
    }
    v->as.number = d;
    c->p = end;
    return v;
}

static JValue *parse_literal(Cursor *c) {
    JValue *v = NULL;
    if (cur_eat_word(c, "true")) {
        v = jv_new(J_BOOL);
        if (v != NULL) {
            v->as.boolean = 1;
        }
    } else if (cur_eat_word(c, "false")) {
        v = jv_new(J_BOOL);
    } else if (cur_eat_word(c, "null")) {
        v = jv_new(J_NULL);
    } else {
        return fail(c, "unknown word");
    }
    return v != NULL ? v : fail(c, "out of memory");
}

static JValue *parse_array(Cursor *c, int depth) {
    JValue *arr = jv_new(J_ARR);
    if (arr == NULL) {
        return fail(c, "out of memory");
    }
    cur_next(c);
    cur_skip_ws(c);
    if (cur_eat(c, ']')) {
        return arr;
    }
    for (;;) {
        JValue *item = parse_value(c, depth + 1);
        if (item == NULL) {
            return NULL;
        }
        if (jv_push(arr, item) != 0) {
            json_free(item);
            json_free(arr);
            return fail(c, "out of memory");
        }
        cur_skip_ws(c);
        if (cur_eat(c, ',')) {
            continue;
        }
        if (cur_eat(c, ']')) {
            return arr;
        }
        json_free(arr);
        return fail(c, "expected ',' or ']'");
    }
}

static JValue *parse_object(Cursor *c, int depth) {
    JValue *obj = jv_new(J_OBJ);
    char *key = NULL;
    JValue *val = NULL;
    if (obj == NULL) {
        return fail(c, "out of memory");
    }
    cur_next(c);
    cur_skip_ws(c);
    if (cur_eat(c, '}')) {
        return obj;
    }
    for (;;) {
        cur_skip_ws(c);
        if (cur_peek(c) != '"') {
            fail(c, "expected a key");
            goto bad;
        }
        key = parse_string(c);
        if (key == NULL) {
            goto bad;
        }
        cur_skip_ws(c);
        if (!cur_eat(c, ':')) {
            fail(c, "expected ':'");
            goto bad;
        }
        val = parse_value(c, depth + 1);
        if (val == NULL) {
            goto bad;
        }
        if (jv_set(obj, key, val) != 0) {
            fail(c, "out of memory");
            goto bad;
        }
        key = NULL;
        val = NULL;
        cur_skip_ws(c);
        if (cur_eat(c, ',')) {
            continue;
        }
        if (cur_eat(c, '}')) {
            return obj;
        }
        fail(c, "expected ',' or '}'");
        goto bad;
    }
bad:
    free(key);
    json_free(val);
    json_free(obj);
    return NULL;
}

static JValue *parse_value(Cursor *c, int depth) {
    if (depth > MAX_DEPTH) {
        return fail(c, "nesting too deep");
    }
    cur_skip_ws(c);
    int ch = cur_peek(c);
    switch (ch) {
    case '{':
        return parse_object(c, depth);
    case '[':
        return parse_array(c, depth);
    case '"': {
        char *s = parse_string(c);
        if (s == NULL) {
            return NULL;
        }
        JValue *v = jv_new(J_STR);
        if (v == NULL) {
            free(s);
            return fail(c, "out of memory");
        }
        v->as.string = s;
        return v;
    }
    case 't':
    case 'f':
    case 'n':
        return parse_literal(c);
    default:
        if (ch == '-' || isdigit(ch)) {
            return parse_number(c);
        }
        return fail(c, "unexpected character");
    }
}

JValue *json_parse(const char *text, JError *err) {
    Cursor c;
    cur_init(&c, text);
    JValue *v = parse_value(&c, 0);
    if (v != NULL) {
        cur_skip_ws(&c);
        if (cur_peek(&c) != 0) {
            json_free(v);
            v = fail(&c, "trailing characters");
        }
    }
    if (v == NULL && err != NULL) {
        err->offset = c.fail_at;
        err->message = c.message;
    }
    return v;
}
