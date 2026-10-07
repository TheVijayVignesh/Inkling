#include "kv.h"

#include <ctype.h>
#include <errno.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define LINE_MAX_LEN 128

static char *trim_end(char *s) {
    size_t len = strlen(s);
    while (len > 0 && isspace((unsigned char)s[len - 1])) {
        s[--len] = '\0';
    }
    return s;
}

static char *trim_start(char *s) {
    while (isspace((unsigned char)*s)) {
        s++;
    }
    return s;
}

static int parse_number(const char *text, long *out) {
    char *end = NULL;
    errno = 0;
    long v = strtol(text, &end, 10);
    if (end == text || *end != '\0' || errno == ERANGE) {
        return -1;
    }
    *out = v;
    return 0;
}

int kv_parse(const char *text, KvEntry *out, size_t max, int *bad_line) {
    char section[KV_NAME] = "";
    size_t count = 0;
    int lineno = 0;
    const char *p = text;
    while (*p != '\0') {
        char line[LINE_MAX_LEN];
        size_t len = strcspn(p, "\n");
        if (len >= sizeof line) {
            len = sizeof line - 1;
        }
        memcpy(line, p, len);
        line[len] = '\0';
        p += strcspn(p, "\n");
        if (*p == '\n') {
            p++;
        }
        lineno++;

        char *s = trim_end(trim_start(line));
        if (*s == '\0' || *s == ';' || *s == '#') {
            continue;
        }
        if (*s == '[') {
            char *close = strchr(s, ']');
            if (close == NULL || close == s + 1 || (size_t)(close - s) > KV_NAME) {
                goto bad;
            }
            *close = '\0';
            snprintf(section, sizeof section, "%s", s + 1);
            continue;
        }
        char *eq = strchr(s, '=');
        long value = 0;
        if (eq == NULL || eq == s || parse_number(trim_start(eq + 1), &value) != 0 || count == max) {
            goto bad;
        }
        *eq = '\0';
        snprintf(out[count].section, KV_NAME, "%s", section);
        snprintf(out[count].key, KV_NAME, "%s", s);
        out[count].value = value;
        count++;
    }
    return (int)count;
bad:
    *bad_line = lineno;
    return -1;
}

int kv_get(const KvEntry *entries, size_t n, const char *section, const char *key, long *value) {
    for (size_t i = 0; i < n; i++) {
        if (strcmp(entries[i].section, section) == 0 && strcmp(entries[i].key, key) == 0) {
            *value = entries[i].value;
            return 1;
        }
    }
    return 0;
}
