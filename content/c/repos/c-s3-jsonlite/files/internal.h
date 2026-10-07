#ifndef INTERNAL_H
#define INTERNAL_H

#include "json.h"

/* Builders used by the parser (value.c). jv_push and jv_set take ownership of what they are given
   only when they return 0. */
JValue *jv_new(JType type);
int jv_push(JValue *arr, JValue *item);
int jv_set(JValue *obj, char *key, JValue *value);

#endif
