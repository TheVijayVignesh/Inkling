#ifndef ARGS_H
#define ARGS_H

#include <stddef.h>

/* A declarative command line parser: describe the options in a table, then call args_parse. */

typedef enum { OPT_FLAG, OPT_INT, OPT_STR, OPT_CALL } OptKind;

/* Called with the option's value and the table entry's `target`; returns 0 when the value is accepted. */
typedef int (*OptHook)(const char *value, void *user);

typedef struct {
    char short_name;       /* 'v' for -v, or 0 for none */
    const char *long_name; /* "verbose" for --verbose; matched exactly */
    OptKind kind;
    void *target;          /* int * (flag, int), const char ** (str), or the hook's user data (call) */
    OptHook hook;          /* used by OPT_CALL only */
    const char *help;
} Option;

#define OPT_FLAG_(S, L, VAR, HELP) {(S), (L), OPT_FLAG, &(VAR), NULL, (HELP)}
#define OPT_INT_(S, L, VAR, HELP) {(S), (L), OPT_INT, &(VAR), NULL, (HELP)}
#define OPT_STR_(S, L, VAR, HELP) {(S), (L), OPT_STR, &(VAR), NULL, (HELP)}
#define OPT_CALL_(S, L, FN, USER, HELP) {(S), (L), OPT_CALL, (USER), (FN), (HELP)}

#define ARRAY_LEN(a) (sizeof(a) / sizeof((a)[0]))

typedef enum { ARGS_OK, ARGS_UNKNOWN, ARGS_MISSING_VALUE, ARGS_BAD_VALUE } ArgsStatus;

typedef struct {
    ArgsStatus status;
    const char *arg;     /* the offending argument when status is not ARGS_OK */
    int first_positional; /* index in argv of the first non-option argument */
} ArgsResult;

/* argv[0] is the program name and is skipped; parsing stops at "--" or at the first non-option. */
ArgsResult args_parse(const Option *opts, size_t nopts, int argc, char **argv);

/* usage.c */
void args_usage(const Option *opts, size_t nopts, const char *prog);
int args_exit_code(ArgsStatus status);
const char *args_status_text(ArgsStatus status);

#endif
