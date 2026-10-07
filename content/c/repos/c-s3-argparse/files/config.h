#ifndef CONFIG_H
#define CONFIG_H

#define MAX_DEFINES 4

typedef struct {
    int verbose;
    int help;
    int count;
    const char *output;
    const char *defines[MAX_DEFINES];
    int ndefines;
} Config;

void config_init(Config *cfg);
/* An OptHook: `user` is the Config. Refuses a fifth definition. */
int config_add_define(const char *kv, void *user);
void config_print(const Config *cfg);

#endif
