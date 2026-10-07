#ifndef STRUTIL_H
#define STRUTIL_H

#include <stddef.h>

/* Functions marked "new" return memory from malloc: the caller frees it. */
char *str_trim(const char *s);                          /* new */
char *str_repeat(const char *s, size_t times);          /* new */
char *str_join(char **parts, size_t n, const char *sep); /* new */
char **str_split(const char *s, char sep, size_t *n);   /* new array of new strings */
void str_free_list(char **parts, size_t n);
const char *str_skip_space(const char *s);              /* points into s */

#endif
