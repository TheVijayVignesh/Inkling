#include "strutil.h"

#include <ctype.h>
#include <stdlib.h>
#include <string.h>

const char *str_skip_space(const char *s) {
    while (isspace((unsigned char)*s)) {
        s++;
    }
    return s;
}

static char *copy_n(const char *s, size_t n) {
    char *out = malloc(n + 1);
    if (out == NULL) {
        return NULL;
    }
    memcpy(out, s, n);
    out[n] = '\0';
    return out;
}

char *str_trim(const char *s) {
    s = str_skip_space(s);
    size_t len = strlen(s);
    while (len > 0 && isspace((unsigned char)s[len - 1])) {
        len--;
    }
    return copy_n(s, len);
}

char *str_repeat(const char *s, size_t times) {
    size_t len = strlen(s);
    char *out = malloc(len * times);
    if (out == NULL) {
        return NULL;
    }
    for (size_t i = 0; i < times; i++) {
        memcpy(out + i * len, s, len);
    }
    out[len * times] = '\0';
    return out;
}

char *str_join(char **parts, size_t n, const char *sep) {
    size_t sep_len = strlen(sep);
    size_t total = 0;
    for (size_t i = 0; i < n; i++) {
        total += strlen(parts[i]) + (i + 1 < n ? sep_len : 0);
    }
    char *out = malloc(total + 1);
    if (out == NULL) {
        return NULL;
    }
    char *p = out;
    for (size_t i = 0; i < n; i++) {
        size_t len = strlen(parts[i]);
        memcpy(p, parts[i], len);
        p += len;
        if (i + 1 < n) {
            memcpy(p, sep, sep_len);
            p += sep_len;
        }
    }
    *p = '\0';
    return out;
}

char **str_split(const char *s, char sep, size_t *n) {
    size_t count = 1;
    for (const char *p = s; *p != '\0'; p++) {
        if (*p == sep) {
            count++;
        }
    }
    char **list = malloc(count * sizeof *list);
    if (list == NULL) {
        return NULL;
    }
    size_t k = 0;
    const char *start = s;
    for (const char *p = s;; p++) {
        if (*p == sep || *p == '\0') {
            list[k++] = copy_n(start, (size_t)(p - start));
            start = p + 1;
            if (*p == '\0') {
                break;
            }
        }
    }
    *n = count;
    return list;
}

void str_free_list(char **parts, size_t n) {
    for (size_t i = 0; i < n; i++) {
        free(parts[i]);
    }
    free(parts);
}
