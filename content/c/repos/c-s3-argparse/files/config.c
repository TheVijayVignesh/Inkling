#include "config.h"

#include <stdio.h>

void config_init(Config *cfg) {
    cfg->verbose = 0;
    cfg->help = 0;
    cfg->count = 1;
    cfg->output = "-";
    cfg->ndefines = 0;
    for (int i = 0; i < MAX_DEFINES; i++) {
        cfg->defines[i] = NULL;
    }
}

int config_add_define(const char *kv, void *user) {
    Config *cfg = user;
    if (cfg->ndefines == MAX_DEFINES) {
        return -1;
    }
    cfg->defines[cfg->ndefines++] = kv;
    return 0;
}

void config_print(const Config *cfg) {
    printf("  verbose=%d help=%d count=%d output=%s defines=%d", cfg->verbose, cfg->help, cfg->count, cfg->output, cfg->ndefines);
    for (int i = 0; i < cfg->ndefines; i++) {
        printf(" [%s]", cfg->defines[i]);
    }
    printf("\n");
}
