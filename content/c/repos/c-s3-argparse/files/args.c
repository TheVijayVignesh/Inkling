#include "args.h"

#include <errno.h>
#include <limits.h>
#include <stdlib.h>
#include <string.h>

static const Option *find_short(const Option *opts, size_t n, char c) {
    for (size_t i = 0; i < n; i++) {
        if (opts[i].short_name != 0 && opts[i].short_name == c) {
            return &opts[i];
        }
    }
    return NULL;
}

static const Option *find_long(const Option *opts, size_t n, const char *name, size_t len) {
    for (size_t i = 0; i < n; i++) {
        if (opts[i].long_name != NULL && strncmp(opts[i].long_name, name, len) == 0) {
            return &opts[i];
        }
    }
    return NULL;
}

static ArgsResult stop(ArgsStatus status, const char *arg, int index) {
    ArgsResult r = {status, arg, index};
    return r;
}

static int apply(const Option *o, const char *value) {
    switch (o->kind) {
    case OPT_FLAG:
        *(int *)o->target = 1;
        return 0;
    case OPT_INT: {
        char *end = NULL;
        errno = 0;
        long n = strtol(value, &end, 10);
        if (end == value || *end != '\0' || errno == ERANGE || n > INT_MAX || n < INT_MIN) {
            return -1;
        }
        *(int *)o->target = (int)n;
        return 0;
    }
    case OPT_STR:
        *(const char **)o->target = value;
        return 0;
    case OPT_CALL:
        return o->hook(value, o->target);
    }
    return -1;
}

ArgsResult args_parse(const Option *opts, size_t nopts, int argc, char **argv) {
    int i = 1;
    for (; i < argc; i++) {
        const char *a = argv[i];
        if (strcmp(a, "--") == 0) {
            i++;
            break;
        }
        if (a[0] != '-' || a[1] == '\0') {
            break;
        }
        const Option *o = NULL;
        const char *value = NULL;
        if (a[1] == '-') {
            const char *name = a + 2;
            const char *eq = strchr(name, '=');
            size_t len = eq != NULL ? (size_t)(eq - name) : strlen(name);
            o = find_long(opts, nopts, name, len);
            value = eq != NULL ? eq + 1 : NULL;
        } else {
            o = find_short(opts, nopts, a[1]);
            value = a[2] != '\0' ? a + 2 : NULL;
        }
        if (o == NULL) {
            return stop(ARGS_UNKNOWN, a, i);
        }
        if (o->kind != OPT_FLAG && value == NULL) {
            if (i + 1 >= argc) {
                return stop(ARGS_MISSING_VALUE, a, i);
            }
            value = argv[++i];
        }
        if (apply(o, value) != 0) {
            return stop(ARGS_BAD_VALUE, a, i);
        }
    }
    return stop(ARGS_OK, NULL, i);
}
