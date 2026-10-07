#include <stdio.h>
#include <stdlib.h>

#include "strutil.h"

int main(void) {
    char *clean = str_trim("   a, b ,,c  ");
    printf("[%s]\n", clean);

    size_t n = 0;
    char **parts = str_split(clean, ',', &n);
    printf("%zu parts\n", n);
    for (size_t i = 0; i < n; i++) {
        char *t = str_trim(parts[i]);
        printf("%zu: [%s]\n", i, t);
        free(t);
    }

    char *joined = str_join(parts, n, "|");
    printf("%s\n", joined);
    char *rule = str_repeat("=-", 4);
    printf("%s\n", rule);

    free(rule);
    free(joined);
    str_free_list(parts, n);
    free(clean);
    return 0;
}
