#include <stdio.h>

#include "args.h"

void args_usage(const Option *opts, size_t nopts, const char *prog) {
    printf("usage: %s [options] [files]\n", prog);
    for (size_t i = 0; i < nopts; i++) {
        char flag[8] = "    ";
        if (opts[i].short_name != 0) {
            snprintf(flag, sizeof flag, "-%c, ", opts[i].short_name);
        }
        printf("  %s--%-8s %s\n", flag, opts[i].long_name, opts[i].help);
    }
}

int args_exit_code(ArgsStatus status) {
    return status == ARGS_OK ? 0 : 2;
}

const char *args_status_text(ArgsStatus status) {
    static const char *const text[] = {"ok", "unknown option", "missing value", "bad value"};
    return text[status];
}
