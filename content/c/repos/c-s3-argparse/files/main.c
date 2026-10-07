#include <stdio.h>

#include "args.h"
#include "config.h"

static void run(char **argv, int argc) {
    Config cfg;
    config_init(&cfg);
    const Option opts[] = {
        OPT_FLAG_('v', "verbose", cfg.verbose, "print more"),
        OPT_FLAG_('h', "help", cfg.help, "show this text"),
        OPT_INT_('n', "count", cfg.count, "how many times"),
        OPT_STR_('o', "output", cfg.output, "output file"),
        OPT_CALL_('D', "define", config_add_define, &cfg, "add KEY=VALUE"),
    };
    ArgsResult r = args_parse(opts, ARRAY_LEN(opts), argc, argv);
    int code = args_exit_code(r.status);
    printf("%s:", argv[0]);
    if (r.status != ARGS_OK) {
        printf(" %s (%s), exit %d\n", args_status_text(r.status), r.arg, code);
        return;
    }
    printf(" ok, exit %d\n", code);
    config_print(&cfg);
    for (int i = r.first_positional; i < argc; i++) {
        printf("  file: %s\n", argv[i]);
    }
    if (cfg.help) {
        args_usage(opts, ARRAY_LEN(opts), argv[0]);
    }
}

int main(void) {
    char *a1[] = {"tool1", "-v", "-n", "3", "--output=out.txt", "-DA=1", "-D", "B=2", "a.txt", "b.txt"};
    char *a2[] = {"tool2", "--count", "x"};
    char *a3[] = {"tool3", "--ver", "x.txt"};
    char *a4[] = {"tool4", "-n"};
    char *a5[] = {"tool5", "-h", "--", "-v"};
    run(a1, (int)ARRAY_LEN(a1));
    run(a2, (int)ARRAY_LEN(a2));
    run(a3, (int)ARRAY_LEN(a3));
    run(a4, (int)ARRAY_LEN(a4));
    run(a5, (int)ARRAY_LEN(a5));
    return 0;
}
