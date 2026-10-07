#include <ctype.h>
#include <stdio.h>
#include <string.h>

#include "map.h"

typedef struct {
    int words;
    int shown;
} Totals;

static void show(const char *key, int value, void *user) {
    Totals *t = user;
    t->shown += value;
    printf("  %-6s %d\n", key, value);
}

/* Copies the next word of *text into buf (lower case) and moves *text past it; returns 0 at the end. */
static int next_word(const char **text, char *buf, size_t size) {
    const char *p = *text;
    while (*p != '\0' && !isalpha((unsigned char)*p)) {
        p++;
    }
    if (*p == '\0') {
        *text = p;
        return 0;
    }
    size_t n = 0;
    while (isalpha((unsigned char)*p)) {
        if (n + 1 < size) {
            buf[n++] = (char)tolower((unsigned char)*p);
        }
        p++;
    }
    buf[n] = '\0';
    *text = p;
    return 1;
}

int main(void) {
    const char *text = "the cat saw the dog and the dog saw the bird, so the cat ran";
    Map *m = map_new();
    char word[16];
    Totals t = {0, 0};
    for (const char *p = text; next_word(&p, word, sizeof word);) {
        int n = 0;
        map_get(m, word, &n);
        map_put(m, word, n + 1);
        t.words++;
    }
    size_t distinct = map_count(m);
    size_t buckets = map_buckets(m);
    printf("distinct=%zu buckets=%zu\n", distinct, buckets);
    map_each(m, show, &t);
    printf("words=%d counted=%d\n", t.words, t.shown);
    int n = 0;
    printf("the: %s\n", map_get(m, "the", &n) ? "found" : "missing");
    map_free(m);
    return 0;
}
