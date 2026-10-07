#include <stdio.h>

#include "kv.h"

static const char *CONFIG =
    "; sample settings\n"
    "[net]\n"
    "port = 8080\n"
    "retries=3\n"
    "\n"
    "[ui]\n"
    "width   = 120\n"
    "# height = 40\n";

int main(void) {
    KvEntry entries[8];
    int bad = 0;
    int n = kv_parse(CONFIG, entries, 8, &bad);
    if (n < 0) {
        printf("bad line %d\n", bad);
        return 1;
    }
    for (int i = 0; i < n; i++) {
        printf("%s.%s=%ld\n", entries[i].section, entries[i].key, entries[i].value);
    }
    long v = 0;
    printf("net.port: %s\n", kv_get(entries, (size_t)n, "net", "port", &v) ? "found" : "missing");
    printf("ui.width: %s\n", kv_get(entries, (size_t)n, "ui", "width", &v) ? "found" : "missing");
    return 0;
}
